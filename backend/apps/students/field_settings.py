from uuid import UUID

from django.db import transaction
from rest_framework import exceptions, serializers

from apps.accounts.models import Membership
from apps.organisations.models import Organisation

from .audit import encrypt_event, encrypt_settings_event
from .field_snapshots import retain_configuration
from .models import (
    AuditEvent,
    CustomStudentAnswer,
    CustomStudentField,
    StudentFieldConfiguration,
    StudentFieldSettingsAudit,
    StudentRecord,
)
from .serializers import RejectUnsupportedFields
from .services import StudentConflict

OPTIONAL_STANDARD_FIELDS = frozenset({
    "legal_middle_names", "gender", "nationality", "email", "phone", "address_line_1", "address_line_2",
    "city", "region", "postcode", "country",
})


class StandardSettingsSerializer(RejectUnsupportedFields, serializers.Serializer):
    version = serializers.IntegerField(min_value=1)
    required_standard_fields = serializers.ListField(child=serializers.CharField(), allow_empty=True)

    def validate_required_standard_fields(self, value):
        if len(set(value)) != len(value) or set(value) - OPTIONAL_STANDARD_FIELDS:
            raise serializers.ValidationError("Choose valid optional standard fields.")
        return sorted(value)


class DeleteFieldSerializer(RejectUnsupportedFields, serializers.Serializer):
    version = serializers.IntegerField(min_value=1)


class CustomFieldSettingsSerializer(RejectUnsupportedFields, serializers.Serializer):
    version = serializers.IntegerField(min_value=1)
    name = serializers.CharField(required=False)
    type = serializers.ChoiceField(choices=CustomStudentField.Type.choices, required=False)
    required = serializers.BooleanField(required=False)
    active = serializers.BooleanField(required=False)
    options = serializers.ListField(child=serializers.CharField(max_length=100), required=False)

    def validate_name(self, value):
        value = " ".join(value.split())
        if not 1 <= len(value) <= 100:
            raise serializers.ValidationError("Enter a name between 1 and 100 characters.")
        return value


def _field_snapshot(field):
    return {"id": str(field.id), "name": field.name, "type": field.field_type, "required": field.required,
            "active": field.active, "options": field.options, "version": field.version}


@transaction.atomic
def delete_custom_field(organisation, actor, version, field_id):
    Organisation.objects.select_for_update().get(pk=organisation.pk)
    if not Membership.objects.select_for_update().filter(
        user=actor, organisation=organisation, active=True, organisation__is_active=True,
        role__in=[Membership.Role.INSTITUTION_ADMIN, Membership.Role.ADMIN_STAFF],
    ).exists():
        raise exceptions.PermissionDenied("An active institution membership is required.")
    config = StudentFieldConfiguration.objects.filter(organisation=organisation).first()
    current_version = config.version if config else 1
    if version != current_version:
        raise StudentConflict("Student field settings changed. Refresh and try again.")
    try:
        field_id = UUID(field_id)
    except (TypeError, ValueError):
        raise exceptions.NotFound() from None
    field = CustomStudentField.objects.select_for_update().filter(organisation=organisation, pk=field_id).first()
    if field is None:
        raise exceptions.NotFound()
    retain_configuration(organisation, actor)
    before = _field_snapshot(field)
    answers = CustomStudentAnswer.objects.filter(organisation=organisation, field=field).order_by("student_id")
    for answer in answers:
        student = StudentRecord.objects.select_for_update().get(pk=answer.student_id, organisation=organisation)
        student.version += 1
        student.updated_by = actor
        student.save()
        key = f"custom:{field.id}"
        event = AuditEvent(actor=actor, organisation=organisation, student_record=student,
                           event_type="student.updated", changed_fields=[key])
        encrypt_event(event, student, student, {key: answer.value}, {key: None})
        event.save(force_insert=True)
    answers.delete()
    field.delete()
    if config is None:
        config = StudentFieldConfiguration(organisation=organisation)
    config.version = current_version + 1
    config.save()
    retain_configuration(organisation, actor)
    event = StudentFieldSettingsAudit(organisation=organisation, actor=actor, configuration_version=config.version)
    encrypt_settings_event(event, {"field": before}, {"field": None})
    event.save(force_insert=True)


@transaction.atomic
def update_custom_field(organisation, actor, data, field_id=None):
    Organisation.objects.select_for_update().get(pk=organisation.pk)
    if not Membership.objects.select_for_update().filter(
        user=actor, organisation=organisation, active=True, organisation__is_active=True,
        role__in=[Membership.Role.INSTITUTION_ADMIN, Membership.Role.ADMIN_STAFF],
    ).exists():
        raise exceptions.PermissionDenied("An active institution membership is required.")
    config = StudentFieldConfiguration.objects.filter(organisation=organisation).first()
    version = config.version if config else 1
    if data["version"] != version:
        raise StudentConflict("Student field settings changed. Refresh and try again.")
    field = None
    if field_id:
        try:
            field_id = UUID(field_id)
        except (TypeError, ValueError):
            raise exceptions.NotFound() from None
        field = CustomStudentField.objects.select_for_update().filter(organisation=organisation, pk=field_id).first()
    if field_id and field is None:
        raise exceptions.NotFound()
    if field is None and ("name" not in data or "type" not in data):
        raise serializers.ValidationError({"detail": "Name and type are required."})
    before = _field_snapshot(field) if field else None
    if field is None:
        field = CustomStudentField(organisation=organisation, name=data["name"], field_type=data["type"])
    for key in ("name", "required", "active", "options"):
        if key in data:
            setattr(field, key, data[key])
    if "type" in data:
        field.field_type = data["type"]
    if field.field_type != "dropdown" and field.options:
        raise serializers.ValidationError({"options": "Options are only available for dropdown fields."})
    if len(field.options) != len(set(field.options)):
        raise serializers.ValidationError({"options": "Options must be unique."})
    if before and all(_field_snapshot(field)[key] == before[key] for key in before if key != "version"):
        return field
    retain_configuration(organisation, actor)
    if before:
        field.version += 1
    field.save()
    if config is None:
        config = StudentFieldConfiguration(organisation=organisation)
    config.version = version + 1
    config.save()
    retain_configuration(organisation, actor)
    event = StudentFieldSettingsAudit(organisation=organisation, actor=actor, configuration_version=config.version)
    encrypt_settings_event(event, {"field": before}, {"field": _field_snapshot(field)})
    event.save(force_insert=True)
    return field


@transaction.atomic
def update_standard_settings(organisation, actor, version, required_standard_fields):
    Organisation.objects.select_for_update().get(pk=organisation.pk)
    membership = Membership.objects.select_for_update().filter(
        user=actor, organisation=organisation, active=True, organisation__is_active=True,
        role__in=[Membership.Role.INSTITUTION_ADMIN, Membership.Role.ADMIN_STAFF],
    ).first()
    if membership is None:
        raise exceptions.PermissionDenied("An active institution membership is required.")
    config = StudentFieldConfiguration.objects.filter(organisation=organisation).first()
    current_version = config.version if config else 1
    if current_version != version:
        raise StudentConflict("Student field settings changed. Refresh and try again.")
    previous = config.required_standard_fields if config else []
    if previous == required_standard_fields:
        return config
    retain_configuration(organisation, actor)
    if config is None:
        config = StudentFieldConfiguration(organisation=organisation)
    config.required_standard_fields = required_standard_fields
    config.version = current_version + 1
    config.save()
    retain_configuration(organisation, actor)
    event = StudentFieldSettingsAudit(organisation=organisation, actor=actor, configuration_version=config.version)
    encrypt_settings_event(event, {"required_standard_fields": previous},
                           {"required_standard_fields": required_standard_fields})
    event.save(force_insert=True)
    return config
