from rest_framework.test import APIClient
from apps.accounts.models import User
from apps.organisations.models import Organisation
from apps.students.models import StudentRecord
actor = User.objects.get(email="release-review@example.invalid")
school = Organisation.objects.get(code="BRS")
student = StudentRecord.objects.get(organisation=school, student_number="BRS-0101")
assert student.deleted_at and school.student_number_high_water == 101
client = APIClient()
client.force_authenticate(actor)
client.credentials(HTTP_HOST="localhost", HTTP_X_ORGANISATION_CODE="BRS")
path = f"/api/v1/students/{student.pk}/"
assert client.get(path).status_code == 404
result = client.post(path + "restore-deleted/", {"version": student.version}, format="json")
assert result.status_code == 200, result.content
student.refresh_from_db()
assert student.deleted_at is None and student.audit_events.filter(event_type="student.deletion_restored").exists()
print("NEW_ROLE_RECOVERY_PASS deleted student hidden and restored with protected audit")
