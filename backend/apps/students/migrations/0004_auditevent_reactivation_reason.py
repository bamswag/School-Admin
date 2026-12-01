from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("students", "0003_emergency_contact_recovery")]

    operations = [
        migrations.AddField(
            model_name="auditevent",
            name="reactivation_reason",
            field=models.CharField(blank=True, max_length=500, null=True),
        ),
    ]
