from apps.accounts.models import Membership
from apps.students.models import CustomStudentField, StudentFieldConfiguration


def test_field_configuration_read_is_scoped_and_reader_sees_only_active(brs_client, school_data):
    brs, sra, user, _, _ = school_data
    StudentFieldConfiguration.objects.create(organisation=brs, required_standard_fields=["email"])
    active = CustomStudentField.objects.create(organisation=brs, name="Rider level", field_type="short_text")
    CustomStudentField.objects.create(organisation=brs, name="Former field", field_type="date", active=False)
    CustomStudentField.objects.create(organisation=sra, name="Foreign field", field_type="number")
    response = brs_client.get("/api/v1/students/field-configuration/")
    assert response.status_code == 200
    assert response.json()["required_standard_fields"] == ["email"]
    assert [field["id"] for field in response.json()["fields"]] == [str(active.id)]
    Membership.objects.filter(user=user, organisation=brs).update(role="admin_staff")
    response = brs_client.get("/api/v1/students/field-configuration/")
    assert {field["name"] for field in response.json()["fields"]} == {"Rider level", "Former field"}


def test_field_configuration_rejects_revoked_membership(brs_client, school_data):
    brs, _, user, _, _ = school_data
    Membership.objects.filter(user=user, organisation=brs).update(active=False)
    assert brs_client.get("/api/v1/students/field-configuration/").status_code == 403
