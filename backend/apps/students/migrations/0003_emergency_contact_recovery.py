from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("students", "0002_auditevent_emergencycontact_and_more")]

    operations = [
        migrations.AddField(
            model_name="emergencycontact",
            name="removed_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.RemoveConstraint(
            model_name="emergencycontact",
            name="one_primary_contact_per_student",
        ),
        migrations.AddConstraint(
            model_name="emergencycontact",
            constraint=models.UniqueConstraint(
                condition=models.Q(is_primary=True, removed_at__isnull=True),
                fields=("student_record",),
                name="one_primary_contact_per_student",
            ),
        ),
        # Older readers would expose removed contacts if this column were discarded.
        migrations.RunPython(migrations.RunPython.noop),
    ]
