import uuid
from datetime import date, timedelta

from django.core.exceptions import ValidationError
from django.db import models

from apps.identity.models import Person
from apps.organisations.models import Organisation


class StudentRecord(models.Model):
    class Status(models.TextChoices):
        ACTIVE = "active", "Active"
        COMPLETED = "completed", "Completed"
        WITHDRAWN = "withdrawn", "Withdrawn"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    person = models.ForeignKey(Person, on_delete=models.PROTECT, related_name="student_records")
    organisation = models.ForeignKey(Organisation, on_delete=models.PROTECT, related_name="student_records")
    student_number = models.CharField(max_length=50)
    legal_first_name = models.CharField(max_length=100)
    legal_middle_names = models.CharField(max_length=150, blank=True)
    legal_last_name = models.CharField(max_length=100)
    date_of_birth = models.DateField()
    gender = models.CharField(max_length=40, blank=True)
    nationality = models.CharField(max_length=100, blank=True)
    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=32, blank=True)
    address_line_1 = models.CharField(max_length=200, blank=True)
    address_line_2 = models.CharField(max_length=200, blank=True)
    city = models.CharField(max_length=100, blank=True)
    region = models.CharField(max_length=100, blank=True)
    postcode = models.CharField(max_length=20, blank=True)
    country = models.CharField(max_length=100, blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.ACTIVE)
    archived_at = models.DateTimeField(null=True, blank=True)
    deleted_at = models.DateTimeField(null=True, blank=True)
    deleted_by = models.ForeignKey(
        "accounts.User", on_delete=models.PROTECT, null=True, blank=True, related_name="deleted_students"
    )
    archived_by = models.ForeignKey(
        "accounts.User", on_delete=models.PROTECT, null=True, blank=True, related_name="archived_students"
    )
    created_by = models.ForeignKey(
        "accounts.User", on_delete=models.PROTECT, null=True, blank=True, related_name="created_students"
    )
    updated_by = models.ForeignKey(
        "accounts.User", on_delete=models.PROTECT, null=True, blank=True, related_name="updated_students"
    )
    version = models.PositiveIntegerField(default=1)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=(
                    models.Q(deleted_at__isnull=True, deleted_by__isnull=True)
                    | models.Q(deleted_at__isnull=False, deleted_by__isnull=False)
                ),
                name="student_deletion_fields_consistent",
            ),
            models.UniqueConstraint(
                fields=["organisation", "student_number"],
                name="unique_student_number_per_organisation",
            ),
        ]
        indexes = [
            models.Index(fields=["organisation", "status", "archived_at"]),
            models.Index(fields=["organisation", "legal_last_name"]),
        ]
        ordering = ["legal_last_name", "legal_first_name", "id"]

    def clean(self):
        if self.organisation.organisation_type != Organisation.Type.INSTITUTION:
            raise ValidationError({"organisation": "Only institutions can own student records."})
        if self.date_of_birth and self.date_of_birth > date.today():
            raise ValidationError({"date_of_birth": "Date of birth cannot be in the future."})

    def save(self, *args, **kwargs):
        self.full_clean()
        return super().save(*args, **kwargs)


MAX_EMERGENCY_CONTACTS = 2
CONTACT_CAP_MESSAGE = "This student already has two emergency contacts."
CONTACT_RECOVERY_WINDOW = timedelta(hours=48)


class EmergencyContactQuerySet(models.QuerySet):
    def active(self):
        return self.filter(removed_at__isnull=True)

    def recoverable(self, now):
        return self.filter(removed_at__gt=now - CONTACT_RECOVERY_WINDOW)


class EmergencyContact(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    student_record = models.ForeignKey(StudentRecord, on_delete=models.PROTECT, related_name="emergency_contacts")
    full_name = models.CharField(max_length=200)
    relationship = models.CharField(max_length=80)
    phone = models.CharField(max_length=32)
    email = models.EmailField(blank=True)
    is_primary = models.BooleanField(default=False)
    removed_at = models.DateTimeField(null=True, blank=True)
    version = models.PositiveIntegerField(default=1)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = EmergencyContactQuerySet.as_manager()

    class Meta:
        ordering = ["-is_primary", "full_name", "id"]
        constraints = [
            models.CheckConstraint(condition=models.Q(version__gte=1), name="contact_version_positive"),
            models.UniqueConstraint(
                fields=["student_record"],
                condition=models.Q(is_primary=True, removed_at__isnull=True),
                name="one_primary_contact_per_student",
            )
        ]

    @property
    def restore_until(self):
        if self.removed_at is not None:
            return self.removed_at + CONTACT_RECOVERY_WINDOW
        return None

    def save(self, *args, **kwargs):
        self.full_clean()
        return super().save(*args, **kwargs)


REACTIVATION_REASON_MAX_LENGTH = 500


class AuditEvent(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    occurred_at = models.DateTimeField(auto_now_add=True)
    actor = models.ForeignKey("accounts.User", on_delete=models.PROTECT, related_name="student_audit_events")
    organisation = models.ForeignKey(Organisation, on_delete=models.PROTECT, related_name="student_audit_events")
    student_record = models.ForeignKey(StudentRecord, on_delete=models.PROTECT, related_name="audit_events")
    event_type = models.CharField(max_length=80)
    changed_fields = models.JSONField(default=list)
    reactivation_reason = models.CharField(max_length=REACTIVATION_REASON_MAX_LENGTH, blank=True, null=True)
    payload_version = models.PositiveSmallIntegerField(null=True)
    payload_key_id = models.CharField(max_length=64, null=True)
    payload_ciphertext = models.BinaryField(null=True)

    class Meta:
        ordering = ["-occurred_at", "-id"]
        constraints = [
            models.CheckConstraint(
                condition=(
                    models.Q(payload_version__isnull=True, payload_key_id__isnull=True, payload_ciphertext__isnull=True)
                    | models.Q(
                        payload_version__isnull=False, payload_key_id__isnull=False, payload_ciphertext__isnull=False
                    )
                ),
                name="student_audit_complete_payload",
            )
        ]

    def save(self, *args, **kwargs):
        if not self._state.adding:
            raise ValidationError("Audit events are append-only.")
        return super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        raise ValidationError("Audit events are append-only.")


class AuditHistoryRead(models.Model):
    occurred_at = models.DateTimeField(auto_now_add=True)
    actor = models.ForeignKey("accounts.User", on_delete=models.PROTECT, related_name="+")
    organisation = models.ForeignKey(Organisation, on_delete=models.PROTECT, related_name="+")
    student_record = models.ForeignKey(StudentRecord, on_delete=models.PROTECT, related_name="+")
    include_values = models.BooleanField()
    page = models.PositiveIntegerField(null=True)
