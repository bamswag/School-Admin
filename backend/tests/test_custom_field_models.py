import pytest
from django.core.exceptions import ValidationError

from apps.students.models import CustomStudentAnswer, CustomStudentField


@pytest.mark.django_db
def test_names_are_normalized_and_unique_per_school(school_data):
    brs, sra, _, _, _ = school_data
    field = CustomStudentField.objects.create(organisation=brs, name="  Racing   Name  ", field_type="short_text")
    assert field.name == "Racing Name"
    with pytest.raises(ValidationError):
        CustomStudentField.objects.create(organisation=brs, name="racing name", field_type="short_text")
    assert CustomStudentField.objects.create(organisation=sra, name="RACING NAME", field_type="short_text").pk


@pytest.mark.django_db
def test_cross_school_custom_answer_is_rejected(school_data):
    _, sra, _, own, _ = school_data
    field = CustomStudentField.objects.create(organisation=sra, name="Synthetic", field_type="short_text")
    with pytest.raises(ValidationError):
        CustomStudentAnswer.objects.create(student=own, field=field, value="fictional")


@pytest.mark.django_db
def test_populated_field_cannot_be_retyped_or_moved_to_another_school(school_data):
    brs, sra, _, own, _ = school_data
    field = CustomStudentField.objects.create(organisation=brs, name="Synthetic", field_type="short_text")
    CustomStudentAnswer.objects.create(student=own, field=field, value="fictional")
    field.field_type = "number"
    with pytest.raises(ValidationError):
        field.save()
    field.refresh_from_db()
    field.organisation = sra
    with pytest.raises(ValidationError):
        field.save()


@pytest.mark.django_db
def test_partial_update_does_not_overwrite_a_newer_field_name(school_data):
    brs, _, _, _, _ = school_data
    field = CustomStudentField.objects.create(organisation=brs, name="Original", field_type="short_text")
    stale = CustomStudentField.objects.get(pk=field.pk)
    field.name = "New name"
    field.save()
    stale.active = False
    stale.save(update_fields=["active"])
    field.refresh_from_db()
    assert field.name == "New name"
    assert field.name_key == "new name"
    assert field.active is False
