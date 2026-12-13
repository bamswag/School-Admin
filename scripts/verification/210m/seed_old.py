from datetime import date
from django.db import connection
from django.utils import timezone
from apps.accounts.models import Membership, User
from apps.identity.models import Person
from apps.organisations.models import Organisation
from apps.students.models import AuditEvent, EmergencyContact, StudentRecord

actor = User.objects.create_user(email="release-review@example.invalid")
for code in ("BRS", "SRA"):
    school = Organisation.objects.create(code=code, name=f"Synthetic {code}", organisation_type="institution")
    Membership.objects.create(user=actor, organisation=school, role="admin_staff")
    for number, archived in ((f"{code}-0042", False), (f"{code}-0099", True), (f"LEGACY-{code}", False)):
        student = StudentRecord.objects.create(
            organisation=school, person=Person.objects.create(), student_number=number,
            legal_first_name="Synthetic", legal_last_name="Student", date_of_birth=date(2000, 1, 1),
            status="withdrawn", archived_at=timezone.now() if archived else None, archived_by=actor if archived else None,
            version=5,
        )
        EmergencyContact.objects.create(student_record=student, full_name="Synthetic Contact",
                                        relationship="Sibling", phone="0000000000", is_primary=True)
        AuditEvent.objects.create(actor=actor, organisation=school, student_record=student,
                                  event_type="student.updated", changed_fields=["status"])
with connection.cursor() as cursor:
    for table in ("students_studentrecord", "students_emergencycontact", "students_auditevent"):
        cursor.execute(f"CREATE TABLE review_snapshot_{table} AS SELECT * FROM {table}")
print("PASS seeded six pre-0003 synthetic students with contacts, archived state and history")
