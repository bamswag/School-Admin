from django.db import migrations, models

SCHOOL_CODES = ("BRS", "SRA", "NHC", "STUD")
MAX_COUNTER = (1 << 63) - 1


def seed_student_number_high_water(apps, schema_editor):
    database = schema_editor.connection.alias
    organisations = apps.get_model("organisations", "Organisation").objects.using(database)
    students = apps.get_model("students", "StudentRecord").objects.using(database)
    for school in organisations.filter(organisation_type="institution", code__in=SCHOOL_CODES).iterator():
        prefix = f"{school.code}-"
        high_water = 0
        numbers = students.filter(organisation_id=school.pk, student_number__startswith=prefix).values_list(
            "student_number", flat=True
        )
        for number in numbers.iterator():
            if not number.startswith(prefix):
                continue
            suffix = number[len(prefix) :]
            if suffix.isascii() and suffix.isdecimal():
                value = int(suffix)
                if value <= MAX_COUNTER:
                    high_water = max(high_water, value)
        organisations.filter(pk=school.pk).update(student_number_high_water=high_water)


class Migration(migrations.Migration):
    dependencies = [
        ("organisations", "0001_initial"),
        ("students", "0002_auditevent_emergencycontact_and_more"),
    ]

    operations = [
        migrations.AddField(
            model_name="organisation",
            name="student_number_high_water",
            field=models.PositiveBigIntegerField(default=0, editable=False),
        ),
        # Dropping the counter after issuing IDs could reissue a purged student's number.
        migrations.RunPython(seed_student_number_high_water),
    ]
