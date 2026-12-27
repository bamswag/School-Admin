import django.db.models.deletion
from django.db import migrations, models


def backfill(apps, schema_editor):
    Answer = apps.get_model("students", "CustomStudentAnswer")
    using = schema_editor.connection.alias
    for answer in Answer.objects.using(using).select_related("student", "field").iterator():
        if answer.student.organisation_id != answer.field.organisation_id:
            raise RuntimeError("Custom field answers contain cross-school relationships; migration stopped.")
    for answer in Answer.objects.using(using).select_related("student").iterator():
        Answer.objects.using(using).filter(pk=answer.pk).update(organisation_id=answer.student.organisation_id)


def install_constraints(apps, schema_editor):
    vendor = schema_editor.connection.vendor
    if vendor == "postgresql":
        schema_editor.execute("""
            ALTER TABLE students_customstudentanswer ADD CONSTRAINT answer_student_school_fk
            FOREIGN KEY (student_id, organisation_id) REFERENCES students_studentrecord (id, organisation_id)
        """)
        schema_editor.execute("""
            ALTER TABLE students_customstudentanswer ADD CONSTRAINT answer_field_school_fk
            FOREIGN KEY (field_id, organisation_id) REFERENCES students_customstudentfield (id, organisation_id)
        """)
    elif vendor == "sqlite":
        for operation in ("INSERT", "UPDATE OF student_id, field_id, organisation_id"):
            suffix = "insert" if operation == "INSERT" else "update"
            schema_editor.execute(f"""
                CREATE TRIGGER answer_school_{suffix} BEFORE {operation} ON students_customstudentanswer
                WHEN NOT EXISTS (SELECT 1 FROM students_studentrecord s
                                 WHERE s.id = NEW.student_id AND s.organisation_id = NEW.organisation_id)
                  OR NOT EXISTS (SELECT 1 FROM students_customstudentfield f
                                 WHERE f.id = NEW.field_id AND f.organisation_id = NEW.organisation_id)
                BEGIN SELECT RAISE(ABORT, 'Custom answer school mismatch'); END
            """)
        for table, column in (("studentrecord", "student_id"), ("customstudentfield", "field_id")):
            schema_editor.execute(f"""
                CREATE TRIGGER {table}_answer_school_update BEFORE UPDATE OF organisation_id ON students_{table}
                WHEN EXISTS (SELECT 1 FROM students_customstudentanswer a
                             WHERE a.{column} = OLD.id AND a.organisation_id <> NEW.organisation_id)
                BEGIN SELECT RAISE(ABORT, 'Custom answer school mismatch'); END
            """)
    else:
        raise RuntimeError("Custom answer school integrity is unsupported on this database.")


class Migration(migrations.Migration):
    dependencies = [("students", "0011_alter_customstudentanswer_value")]
    operations = [
        migrations.AddField(
            model_name="customstudentanswer", name="organisation",
            field=models.ForeignKey(null=True, on_delete=django.db.models.deletion.PROTECT,
                                    to="organisations.organisation"),
        ),
        migrations.RunPython(backfill),
        migrations.AlterField(
            model_name="customstudentanswer", name="organisation",
            field=models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, to="organisations.organisation"),
        ),
        migrations.AddConstraint(
            model_name="studentrecord",
            constraint=models.UniqueConstraint(fields=("id", "organisation"), name="student_id_school_unique"),
        ),
        migrations.AddConstraint(
            model_name="customstudentfield",
            constraint=models.UniqueConstraint(fields=("id", "organisation"), name="custom_field_id_school_unique"),
        ),
        migrations.RunPython(install_constraints),
    ]
