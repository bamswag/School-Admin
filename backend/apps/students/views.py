from django.db import DatabaseError, transaction
from django.db.models import Prefetch, Q
from django.http import Http404
from django.utils import timezone
from django.utils.cache import add_never_cache_headers
from rest_framework import exceptions, status, viewsets
from rest_framework.decorators import action
from rest_framework.generics import get_object_or_404
from rest_framework.response import Response

from apps.accounts.models import Membership
from apps.organisations.models import Organisation

from .audit import AuditUnavailable, protected_values
from .errors import HistoryUnavailable, public_student_error
from .field_settings import (
    CustomFieldSettingsSerializer,
    DeleteFieldSerializer,
    StandardSettingsSerializer,
    delete_custom_field,
    update_custom_field,
    update_standard_settings,
)
from .models import AuditHistoryRead, CustomStudentField, EmergencyContact, StudentFieldConfiguration, StudentRecord
from .pagination import AuditHistoryPagination, StudentListPagination
from .serializers import (
    AuditEventSerializer,
    ContactRecoverySerializer,
    DeletedStudentSerializer,
    EmergencyContactSerializer,
    EmergencyContactUpdateSerializer,
    StudentArchiveSerializer,
    StudentCreateSerializer,
    StudentListSerializer,
    StudentRecordSerializer,
    StudentRestoreArchiveSerializer,
    StudentUpdateSerializer,
)
from .services import (
    DELETION_WINDOW,
    archive_student,
    create_contact,
    create_student,
    delete_student,
    remove_contact,
    require_contact_writer,
    restore_archived_student,
    restore_contact,
    restore_deleted_student,
    update_contact,
    update_student,
)

WRITE_ROLES = {Membership.Role.INSTITUTION_ADMIN, Membership.Role.ADMIN_STAFF}
INSTITUTION_ROLES = WRITE_ROLES | {Membership.Role.READ_ONLY}


def get_scoped_object(queryset, **filters):
    try:
        return get_object_or_404(queryset, **filters)
    except Http404:
        raise exceptions.NotFound() from None


class StudentRecordViewSet(viewsets.GenericViewSet):
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    serializer_class = StudentRecordSerializer
    pagination_class = StudentListPagination

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        self.get_membership()

    def handle_exception(self, exc):
        return super().handle_exception(public_student_error(exc))

    def finalize_response(self, request, response, *args, **kwargs):
        response = super().finalize_response(request, response, *args, **kwargs)
        if self.action == "history":
            add_never_cache_headers(response)
        return response

    def get_membership(self):
        if not hasattr(self, "_membership"):
            self._membership = (
                Membership.objects.filter(
                    user=self.request.user,
                    organisation__code=self.request.headers.get("X-Organisation-Code"),
                    organisation__organisation_type=Organisation.Type.INSTITUTION,
                    organisation__is_active=True,
                    active=True,
                    role__in=INSTITUTION_ROLES,
                )
                .select_related("organisation")
                .first()
            )
        if self._membership is None:
            raise exceptions.PermissionDenied("An active institution membership is required.")
        return self._membership

    def require_writer(self):
        if self.get_membership().role not in WRITE_ROLES:
            raise exceptions.PermissionDenied("This role cannot change student records.")

    @action(detail=False, methods=["get", "patch"], url_path="field-configuration")
    def field_configuration(self, request):
        membership = self.get_membership()
        if request.method == "PATCH":
            self.require_writer()
            serializer = StandardSettingsSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            update_standard_settings(membership.organisation, request.user, **serializer.validated_data)
        config = StudentFieldConfiguration.objects.filter(organisation=membership.organisation).first()
        fields = CustomStudentField.objects.filter(organisation=membership.organisation)
        if membership.role not in WRITE_ROLES:
            fields = fields.filter(active=True)
        response = Response({
            "version": config.version if config else 1,
            "required_standard_fields": config.required_standard_fields if config else [],
            "fields": [{"id": str(field.id), "name": field.name, "type": field.field_type,
                        "required": field.required, "active": field.active, "options": field.options,
                        "version": field.version} for field in fields],
        })
        add_never_cache_headers(response)
        return response

    @action(detail=False, methods=["post"], url_path="custom-fields")
    def custom_fields(self, request):
        self.require_writer()
        serializer = CustomFieldSettingsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        field = update_custom_field(self.get_membership().organisation, request.user, serializer.validated_data)
        return Response({"id": str(field.id), "name": field.name, "active": field.active},
                        status=status.HTTP_201_CREATED)

    @action(detail=False, methods=["patch", "delete"], url_path=r"custom-fields/(?P<field_id>[^/.]+)")
    def custom_field(self, request, field_id=None):
        self.require_writer()
        if request.method == "DELETE":
            serializer = DeleteFieldSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            delete_custom_field(
                self.get_membership().organisation, request.user, serializer.validated_data["version"], field_id
            )
            return Response({"deleted": True})
        serializer = CustomFieldSettingsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        field = update_custom_field(
            self.get_membership().organisation, request.user, serializer.validated_data, field_id
        )
        return Response({"id": str(field.id), "name": field.name, "active": field.active})

    def get_queryset(self):
        queryset = StudentRecord.objects.filter(
            organisation=self.get_membership().organisation, deleted_at__isnull=True
        ).prefetch_related(
            Prefetch(
                "emergency_contacts", queryset=EmergencyContact.objects.active(), to_attr="active_emergency_contacts"
            )
        )
        if self.action == "list" and self.request.query_params.get("include_archived") != "true":
            queryset = queryset.filter(archived_at__isnull=True)
        raw_query = self.request.query_params.get("q", "")
        if len(raw_query) > 512 or len(raw_query.split()) > 32:
            raise exceptions.ValidationError({"q": "Search is too long."})
        query = raw_query.strip()
        if query:
            name_words = Q()
            for word in query.split():
                name_words &= (
                    Q(legal_first_name__icontains=word)
                    | Q(legal_middle_names__icontains=word)
                    | Q(legal_last_name__icontains=word)
                )
            queryset = queryset.filter(name_words | (
                Q(student_number__icontains=query)
                | Q(legal_first_name__icontains=query)
                | Q(legal_middle_names__icontains=query)
                | Q(legal_last_name__icontains=query)
                | Q(email__icontains=query)
                | Q(phone__icontains=query)
            ))
        student_status = self.request.query_params.get("status")
        if student_status:
            if student_status not in StudentRecord.Status.values:
                raise exceptions.ValidationError({"status": "Invalid student status."})
            queryset = queryset.filter(status=student_status)
        return queryset

    def list(self, request):
        queryset = self.get_queryset()
        page = self.paginate_queryset(queryset.prefetch_related(None).only(*StudentListSerializer.Meta.fields))
        return self.get_paginated_response(StudentListSerializer(page, many=True).data)

    def retrieve(self, request, pk=None):
        return Response(StudentRecordSerializer(get_scoped_object(self.get_queryset(), pk=pk)).data)

    def create(self, request):
        self.require_writer()
        serializer = StudentCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        contacts = serializer.validated_data.pop("emergency_contacts", [])
        custom_values = serializer.validated_data.pop("custom_values", {})
        student = create_student(request.user, self.get_membership().organisation, serializer.validated_data, contacts,
                                 custom_values=custom_values)
        return Response(StudentRecordSerializer(student).data, status=status.HTTP_201_CREATED)

    def partial_update(self, request, pk=None):
        self.require_writer()
        student = get_scoped_object(self.get_queryset(), pk=pk)
        serializer = StudentUpdateSerializer(student, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        expected_version = serializer.validated_data.pop("version", None)
        if expected_version is None:
            raise exceptions.ValidationError({"version": "This field is required."})
        reason = serializer.validated_data.pop("reactivation_reason", None)
        custom_values = serializer.validated_data.pop("custom_values", {})
        student = update_student(
            request.user, student, expected_version, serializer.validated_data, reactivation_reason=reason,
            custom_values=custom_values,
        )
        return Response(StudentRecordSerializer(student).data)

    @action(detail=True, methods=["post"])
    def archive(self, request, pk=None):
        self.require_writer()
        student = get_scoped_object(self.get_queryset(), pk=pk)
        serializer = StudentArchiveSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        student = archive_student(request.user, student, serializer.validated_data["version"])
        return Response(StudentRecordSerializer(student).data)

    @action(detail=True, methods=["post"], url_path="restore-archive")
    def restore_archive(self, request, pk=None):
        self.require_writer()
        student = get_scoped_object(self.get_queryset(), pk=pk)
        serializer = StudentRestoreArchiveSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        student = restore_archived_student(
            request.user, student, serializer.validated_data["version"], serializer.validated_data["status"]
        )
        return Response(StudentRecordSerializer(student).data)

    @action(detail=False, methods=["get"], url_path="deleted")
    def deleted(self, request):
        self.require_writer()
        students = StudentRecord.objects.filter(
            organisation=self.get_membership().organisation,
            deleted_at__gt=timezone.now() - DELETION_WINDOW,
        ).order_by("-deleted_at", "id")
        paginator = AuditHistoryPagination()
        page = paginator.paginate_queryset(students, request)
        return paginator.get_paginated_response(DeletedStudentSerializer(page, many=True).data)

    @action(detail=True, methods=["post"], url_path="delete")
    def delete_record(self, request, pk=None):
        self.require_writer()
        student = get_scoped_object(self.get_queryset(), pk=pk)
        serializer = StudentArchiveSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        student = delete_student(request.user, student, serializer.validated_data["version"])
        data = DeletedStudentSerializer(student).data
        return Response({field: data[field] for field in ("id", "deleted_at", "restore_until", "version")})

    @action(detail=True, methods=["post"], url_path="restore-deleted")
    def restore_deleted(self, request, pk=None):
        self.require_writer()
        student = get_scoped_object(
            StudentRecord.objects.filter(
                organisation=self.get_membership().organisation,
                deleted_at__gt=timezone.now() - DELETION_WINDOW,
            ),
            pk=pk,
        )
        serializer = StudentArchiveSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        student = restore_deleted_student(request.user, student, serializer.validated_data["version"])
        return Response(StudentRecordSerializer(student).data)

    @action(detail=True, methods=["get"])
    def history(self, request, pk=None):
        self.require_writer()
        student = get_scoped_object(self.get_queryset().prefetch_related(None), pk=pk)
        events = student.audit_events.filter(organisation_id=student.organisation_id).select_related("actor")
        include_values = request.query_params.get("include_values") == "true"
        try:
            if include_values:
                paginator = AuditHistoryPagination()
                page = paginator.paginate_queryset(events, request)
                results = [dict(AuditEventSerializer(event).data, **protected_values(event)) for event in page]
                response = paginator.get_paginated_response(results)
            else:
                metadata = events.defer(
                    "payload_version", "payload_key_id", "payload_ciphertext", "reactivation_reason"
                )
                response = Response(AuditEventSerializer(metadata, many=True).data)
            # Start with the receipt write to avoid upgrading a SQLite read lock.
            with transaction.atomic(durable=True):
                AuditHistoryRead.objects.create(
                    actor=request.user,
                    organisation_id=student.organisation_id,
                    student_record=student,
                    include_values=include_values,
                    page=paginator.page.number if include_values else None,
                )
        except (AuditUnavailable, DatabaseError):
            raise HistoryUnavailable from None
        return response

    @action(detail=True, methods=["get", "post"], url_path="emergency-contacts")
    def emergency_contacts(self, request, pk=None):
        if request.method == "POST":
            self.require_writer()
        student = get_scoped_object(self.get_queryset(), pk=pk)
        if request.method in {"GET", "HEAD"}:
            return Response(EmergencyContactSerializer(student.active_emergency_contacts, many=True).data)
        serializer = EmergencyContactSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        contact = create_contact(request.user, student, serializer.validated_data)
        return Response(EmergencyContactSerializer(contact).data, status=status.HTTP_201_CREATED)

    @action(
        detail=True,
        methods=["patch"],
        url_path=r"emergency-contacts/(?P<contact_id>(?!removed/)[^/.]+)",
        url_name="emergency-contact-detail",
    )
    def emergency_contact_detail(self, request, pk=None, contact_id=None):
        self.require_writer()
        student = get_scoped_object(self.get_queryset(), pk=pk)
        contact = get_scoped_object(student.emergency_contacts.active(), pk=contact_id)
        serializer = EmergencyContactUpdateSerializer(contact, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        expected_version = serializer.validated_data.pop("version", None)
        if expected_version is None:
            raise exceptions.ValidationError({"version": "This field is required."})
        contact = update_contact(request.user, student, contact, expected_version, serializer.validated_data)
        return Response(EmergencyContactSerializer(contact).data)

    @action(detail=True, methods=["get"], url_path="emergency-contacts/removed")
    def removed_emergency_contacts(self, request, pk=None):
        self.require_writer()
        student = get_scoped_object(self.get_queryset(), pk=pk)
        require_contact_writer(student)
        contacts = student.emergency_contacts.recoverable(timezone.now()).order_by("-removed_at", "id")
        return Response(ContactRecoverySerializer(contacts, many=True).data)

    @action(detail=True, methods=["post"], url_path=r"emergency-contacts/(?P<contact_id>[^/.]+)/remove")
    def remove_emergency_contact(self, request, pk=None, contact_id=None):
        self.require_writer()
        student = get_scoped_object(self.get_queryset(), pk=pk)
        contact = get_scoped_object(student.emergency_contacts.active(), pk=contact_id)
        contact = remove_contact(request.user, student, contact)
        data = ContactRecoverySerializer(contact).data
        return Response({field: data[field] for field in ("id", "removed_at", "restore_until")})

    @action(detail=True, methods=["post"], url_path=r"emergency-contacts/(?P<contact_id>[^/.]+)/restore")
    def restore_emergency_contact(self, request, pk=None, contact_id=None):
        self.require_writer()
        student = get_scoped_object(self.get_queryset(), pk=pk)
        contact = get_scoped_object(student.emergency_contacts.recoverable(timezone.now()), pk=contact_id)
        contact = restore_contact(request.user, student, contact)
        return Response(EmergencyContactSerializer(contact).data)
