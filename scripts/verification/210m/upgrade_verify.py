from datetime import date
from django.db import IntegrityError, connection, transaction
from django.utils import timezone
from rest_framework.test import APIClient
from apps.accounts.models import User
from apps.students.models import AuditEvent, EmergencyContact, StudentRecord
from apps.students import services
from apps.organisations.models import Organisation

with connection.cursor() as cursor:
    for table in ("students_studentrecord", "students_emergencycontact", "students_auditevent"):
        snapshot = "review_snapshot_" + table
        cursor.execute("SELECT string_agg(quote_ident(attname), ', ' ORDER BY attnum) FROM pg_attribute "
                       "WHERE attrelid = %s::regclass AND attnum > 0 AND NOT attisdropped", [snapshot])
        columns = cursor.fetchone()[0]
        cursor.execute(f"SELECT count(*) FROM ((SELECT {columns} FROM {table} EXCEPT ALL SELECT {columns} FROM {snapshot}) "
                       f"UNION ALL (SELECT {columns} FROM {snapshot} EXCEPT ALL SELECT {columns} FROM {table})) d")
        assert cursor.fetchone()[0] == 0, table
assert Organisation.objects.get(code="BRS").student_number_high_water == 99
assert Organisation.objects.get(code="SRA").student_number_high_water == 99
assert set(EmergencyContact.objects.values_list("version", flat=True)) == {1}
assert all(reason is None for reason in AuditEvent.objects.values_list("reactivation_reason", flat=True))
assert all(value is None for value in AuditEvent.objects.values_list("payload_ciphertext", flat=True))

actor = User.objects.get(email="release-review@example.invalid")
school = Organisation.objects.get(code="BRS")
created = services.create_student(actor, school, {
    "legal_first_name": "New", "legal_last_name": "Synthetic", "date_of_birth": date(2000, 1, 1),
}, [])
assert created.student_number == "BRS-0100"
student = StudentRecord.objects.get(organisation=school, student_number="BRS-0042")
contact = student.emergency_contacts.get()
services.remove_contact(actor, student, contact)
student.refresh_from_db()
services.delete_student(actor, student, student.version)
student.refresh_from_db()
assert student.deleted_at is not None and contact.pk == student.emergency_contacts.get().pk
assert student.emergency_contacts.get().removed_at is not None
client = APIClient()
client.force_authenticate(actor)
client.credentials(HTTP_HOST="localhost", HTTP_X_ORGANISATION_CODE="BRS")
assert client.get(f"/api/v1/students/{student.pk}/").status_code == 404
response = client.post(f"/api/v1/students/{student.pk}/restore-deleted/", {"version": student.version}, format="json")
assert response.status_code == 200, response.content
student.refresh_from_db()
assert student.status == "withdrawn" and student.student_number == "BRS-0042"
assert student.emergency_contacts.get().removed_at is not None
assert student.emergency_contacts.get().version == 2
assert student.audit_events.filter(event_type__in=["student.deleted", "student.deletion_restored"]).count() == 2
try:
    with transaction.atomic():
        EmergencyContact.objects.filter(pk=contact.pk).update(version=0)
except IntegrityError:
    pass
else:
    raise AssertionError("zero contact version accepted")
print("PASS upgraded all six original rows, counter backfill, scoped deletion/recovery, removed contact, audit and version constraint")
