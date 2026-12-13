from datetime import date
from apps.accounts.models import User
from apps.organisations.models import Organisation
from apps.students.models import StudentRecord
from apps.students import services
actor = User.objects.get(email="release-review@example.invalid")
school = Organisation.objects.get(code="BRS")
student = services.create_student(actor, school, {
    "legal_first_name": "New role", "legal_last_name": "Synthetic", "date_of_birth": date(2000, 1, 1),
}, [])
assert student.student_number == "BRS-0101"
services.delete_student(actor, student, student.version)
student.refresh_from_db()
assert student.deleted_at and student.audit_events.filter(event_type="student.deleted").exists()
print("NEW_ROLE_PASS issued BRS-0101 and committed versioned deletion and protected audit")
