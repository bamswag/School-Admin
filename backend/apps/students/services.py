from django.core.exceptions import ValidationError
from django.db import transaction
from django.db.models import F
from django.http import Http404
from django.shortcuts import get_object_or_404
from django.utils import timezone

from apps.accounts.models import Membership
from apps.identity.models import Person
from apps.organisations.models import Organisation

from .audit import encrypt_event, snapshot
from .models import CONTACT_CAP_MESSAGE, MAX_EMERGENCY_CONTACTS, AuditEvent, EmergencyContact, StudentRecord


class StudentConflict(Exception):
    pass


STALE_VERSION = "The student record was changed by another user. Refresh the record and try again."
STALE_CONTACT_VERSION = "The emergency contact was changed by another user. Refresh the contact and try again."
SCHOOL_CODES = {"BRS", "SRA", "NHC", "STUD"}
MAX_STUDENT_NUMBER_COUNTER = (1 << 63) - 1
DELETION_WINDOW = timezone.timedelta(hours=48)


def _lock_student(student):
    locked = get_object_or_404(
        StudentRecord.objects.select_for_update(), pk=student.pk, organisation_id=student.organisation_id
    )
    if locked.deleted_at is not None:
        raise Http404
    return locked


def _lock_for_recovery(actor, student):
    locked = get_object_or_404(
        StudentRecord.objects.select_for_update(), pk=student.pk, organisation_id=student.organisation_id
    )
    if not Membership.objects.filter(
        user=actor,
        organisation_id=locked.organisation_id,
        organisation__is_active=True,
        active=True,
        role__in=[Membership.Role.INSTITUTION_ADMIN, Membership.Role.ADMIN_STAFF],
    ).exists():
        from rest_framework.exceptions import PermissionDenied

        raise PermissionDenied("An active institution membership is required.")
    return locked


def _audit(actor, student, event_type, changed_fields, *, subject=None, before=None, reactivation_reason=None):
    if subject is None:
        subject = student
    event = AuditEvent(
        actor=actor,
        organisation=student.organisation,
        student_record=student,
        event_type=event_type,
        changed_fields=sorted(changed_fields),
        reactivation_reason=reactivation_reason,
    )
    encrypt_event(event, student, subject, before or {}, snapshot(subject, changed_fields))
    event.save(force_insert=True)


def _allocate_student_number(organisation):
    school = Organisation.objects.filter(
        pk=organisation.pk,
        code=organisation.code,
        organisation_type=Organisation.Type.INSTITUTION,
        is_active=True,
        student_number_high_water__lt=MAX_STUDENT_NUMBER_COUNTER,
    )
    # The UPDATE locks this school's counter until the student transaction commits.
    incremented = organisation.code in SCHOOL_CODES and school.update(
        student_number_high_water=F("student_number_high_water") + 1
    )
    if not incremented:
        raise ValidationError({"student_number": "A student number cannot be issued for this institution."})
    value = Organisation.objects.values_list("student_number_high_water", flat=True).get(pk=organisation.pk)
    return f"{organisation.code}-{value:04d}"


@transaction.atomic
def create_student(actor, organisation, validated_data, contacts):
    if len(contacts) > MAX_EMERGENCY_CONTACTS:
        raise ValidationError({"emergency_contacts": "A student can have at most two emergency contacts."})
    student_number = _allocate_student_number(organisation)
    student = StudentRecord(
        person=Person.objects.create(),
        organisation=organisation,
        created_by=actor,
        updated_by=actor,
        student_number=student_number,
        **validated_data,
    )
    student.save()
    _audit(actor, student, "student.created", [*validated_data, "student_number"])
    for contact_data in contacts:
        contact = EmergencyContact.objects.create(student_record=student, **contact_data)
        _audit(actor, student, "contact.created", contact_data.keys(), subject=contact)
    return student


@transaction.atomic
def update_student(actor, student, expected_version, validated_data, *, reactivation_reason=None):
    student = _lock_student(student)
    if student.archived_at:
        raise StudentConflict("Archived student records are read-only.")
    if student.version != expected_version:
        raise StudentConflict(STALE_VERSION)

    new_status = validated_data.get("status", student.status)
    reactivating = new_status == StudentRecord.Status.ACTIVE and student.status in {
        StudentRecord.Status.COMPLETED,
        StudentRecord.Status.WITHDRAWN,
    }
    if new_status != student.status and student.status != StudentRecord.Status.ACTIVE and not reactivating:
        raise ValidationError({"status": "Only active students can be completed or withdrawn."})
    if reactivating and reactivation_reason is None:
        raise ValidationError({"reactivation_reason": ValidationError("A reason is required.", code="required")})
    if not reactivating and reactivation_reason is not None:
        raise ValidationError({"reactivation_reason": "Only send a reason when reactivating a student."})

    before = snapshot(student, validated_data)
    changed_fields = []
    for field, value in validated_data.items():
        if getattr(student, field) != value:
            setattr(student, field, value)
            changed_fields.append(field)
    if not changed_fields:
        return student
    student.updated_by = actor
    student.version += 1
    student.save()
    if reactivating:
        _audit(
            actor,
            student,
            "student.reactivated",
            changed_fields,
            before=before,
            reactivation_reason=reactivation_reason,
        )
    else:
        _audit(actor, student, "student.updated", changed_fields, before=before)
    return student


@transaction.atomic
def archive_student(actor, student, expected_version):
    student = _lock_student(student)
    if student.archived_at:
        raise StudentConflict("Student record is already archived.")
    if student.version != expected_version:
        raise StudentConflict(STALE_VERSION)
    student.archived_at = timezone.now()
    student.archived_by = actor
    student.updated_by = actor
    student.version += 1
    student.save()
    _audit(actor, student, "student.archived", ["archived_at"], before={"archived_at": None})
    return student


@transaction.atomic
def restore_archived_student(actor, student, expected_version, status):
    student = _lock_student(student)
    if student.version != expected_version:
        raise StudentConflict(STALE_VERSION)
    if student.archived_at is None:
        raise StudentConflict("Student record is not archived.")
    before = snapshot(student, ["archived_at", "status"])
    changed_fields = ["archived_at"]
    if student.status != status:
        changed_fields.append("status")
    student.archived_at = None
    student.archived_by = None
    student.status = status
    student.updated_by = actor
    student.version += 1
    student.save()
    _audit(actor, student, "student.archive_restored", changed_fields, before=before)
    return student


@transaction.atomic
def delete_student(actor, student, expected_version):
    student = _lock_for_recovery(actor, student)
    if student.deleted_at is not None:
        raise Http404
    if student.version != expected_version:
        raise StudentConflict(STALE_VERSION)
    student.deleted_at = timezone.now()
    student.deleted_by = actor
    student.updated_by = actor
    student.version += 1
    student.save()
    _audit(actor, student, "student.deleted", ["deleted_at"], before={"deleted_at": None})
    return student


@transaction.atomic
def restore_deleted_student(actor, student, expected_version):
    student = _lock_for_recovery(actor, student)
    if student.deleted_at is None or student.deleted_at <= timezone.now() - DELETION_WINDOW:
        raise Http404
    if student.version != expected_version:
        raise StudentConflict(STALE_VERSION)
    before = snapshot(student, ["deleted_at"])
    student.deleted_at = None
    student.deleted_by = None
    student.updated_by = actor
    student.version += 1
    student.save()
    _audit(actor, student, "student.deletion_restored", ["deleted_at"], before=before)
    return student


def require_contact_writer(student):
    if student.archived_at:
        raise StudentConflict("Archived student records are read-only.")


def _require_contact_slot(active_contacts):
    if active_contacts.count() >= MAX_EMERGENCY_CONTACTS:
        raise StudentConflict(CONTACT_CAP_MESSAGE)


@transaction.atomic
def create_contact(actor, student, validated_data):
    student = _lock_student(student)
    require_contact_writer(student)
    _require_contact_slot(student.emergency_contacts.active())
    contact = EmergencyContact.objects.create(student_record=student, **validated_data)
    _audit(actor, student, "contact.created", validated_data.keys(), subject=contact)
    return contact


@transaction.atomic
def update_contact(actor, student, contact, expected_version, validated_data):
    student = _lock_student(student)
    require_contact_writer(student)
    contact = get_object_or_404(student.emergency_contacts.active(), pk=contact.pk)
    if contact.version != expected_version:
        raise StudentConflict(STALE_CONTACT_VERSION)
    before = snapshot(contact, validated_data)
    changed_fields = []
    for field, value in validated_data.items():
        if getattr(contact, field) != value:
            setattr(contact, field, value)
            changed_fields.append(field)
    if not changed_fields:
        return contact
    contact.version += 1
    contact.save()
    _audit(actor, student, "contact.updated", changed_fields, subject=contact, before=before)
    return contact


@transaction.atomic
def remove_contact(actor, student, contact):
    student = _lock_student(student)
    require_contact_writer(student)
    contact = get_object_or_404(student.emergency_contacts.active(), pk=contact.pk)
    contact.removed_at = timezone.now()
    contact.version += 1
    contact.save(update_fields=["removed_at", "version", "updated_at"])
    _audit(actor, student, "contact.removed", ["removed_at"], subject=contact, before={"removed_at": None})
    return contact


@transaction.atomic
def restore_contact(actor, student, contact):
    student = _lock_student(student)
    require_contact_writer(student)
    contact = get_object_or_404(student.emergency_contacts.recoverable(timezone.now()), pk=contact.pk)
    active_contacts = student.emergency_contacts.active()
    _require_contact_slot(active_contacts)
    before = snapshot(contact, ["removed_at", "is_primary"])
    changed_fields = ["removed_at"]
    if contact.is_primary and active_contacts.filter(is_primary=True).exists():
        contact.is_primary = False
        changed_fields.append("is_primary")
    contact.removed_at = None
    contact.version += 1
    contact.save(update_fields=[*changed_fields, "version", "updated_at"])
    _audit(actor, student, "contact.restored", changed_fields, subject=contact, before=before)
    return contact
