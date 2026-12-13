import os
import django
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.local")
django.setup()
from django.db import OperationalError, transaction
from apps.students.models import StudentRecord, EmergencyContact
for name in ("number", "lifecycle", "contact"):
    try:
        with transaction.atomic():
            student = StudentRecord.objects.get(student_number="BRS-0042")
            if name == "number":
                StudentRecord.objects.filter(pk=student.pk).update(student_number="BRS-0001")
            elif name == "lifecycle":
                StudentRecord.objects.filter(pk=student.pk).update(legal_first_name="OldBypass")
            else:
                EmergencyContact.objects.filter(student_record=student).update(phone="OldBypass")
            transaction.set_rollback(True)
        raise AssertionError(f"Old credential unexpectedly connected for {name}")
    except OperationalError as error:
        if "permission denied for database" not in str(error).lower():
            raise
        print(f"OLD_BYPASS_DENIED {name} {type(error).__name__}", flush=True)
