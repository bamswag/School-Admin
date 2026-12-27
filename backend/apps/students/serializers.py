import re
from collections.abc import Mapping
from datetime import timedelta

from rest_framework import serializers
from rest_framework.utils.html import is_html_input

from .models import MAX_EMERGENCY_CONTACTS, REACTIVATION_REASON_MAX_LENGTH, AuditEvent, EmergencyContact, StudentRecord


class RejectUnsupportedFields:
    def to_internal_value(self, data):
        if isinstance(data, Mapping):
            writable = {name for name, field in self.fields.items() if not field.read_only}
            unsupported = set(data) - writable
            if is_html_input(data):
                # DRF also accepts indexed nested form fields such as emergency_contacts[0]full_name.
                unsupported = {name for name in unsupported if not self._is_nested_form_field(name, writable)}
            if unsupported:
                raise serializers.ValidationError({name: "This field is not writable." for name in sorted(unsupported)})
        return super().to_internal_value(data)

    def _is_nested_form_field(self, name, writable):
        match = re.fullmatch(r"([^\[]+)\[[0-9]+\].*", name)
        return (
            match is not None and match[1] in writable and isinstance(self.fields[match[1]], serializers.ListSerializer)
        )


class EmergencyContactSerializer(RejectUnsupportedFields, serializers.ModelSerializer):
    class Meta:
        model = EmergencyContact
        fields = [
            "id",
            "full_name",
            "relationship",
            "phone",
            "email",
            "is_primary",
            "version",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "version", "created_at", "updated_at"]


class EmergencyContactUpdateSerializer(EmergencyContactSerializer):
    version = serializers.IntegerField(min_value=1, required=True)


class StudentListSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudentRecord
        fields = ["id", "student_number", "legal_first_name", "legal_middle_names", "legal_last_name", "status"]
        read_only_fields = fields


class ContactRecoverySerializer(serializers.ModelSerializer):
    restore_until = serializers.DateTimeField(read_only=True)

    class Meta:
        model = EmergencyContact
        fields = ["id", "full_name", "removed_at", "restore_until"]
        read_only_fields = fields


class StudentRecordSerializer(serializers.ModelSerializer):
    emergency_contacts = serializers.SerializerMethodField()
    custom_values = serializers.SerializerMethodField()
    custom_field_values = serializers.SerializerMethodField()

    def get_custom_values(self, student):
        return {str(answer.field_id): answer.value for answer in student.custom_answers.filter(
            field__organisation_id=student.organisation_id
        )}

    def get_custom_field_values(self, student):
        answers = student.custom_answers.filter(field__organisation_id=student.organisation_id).select_related("field")
        return [{"id": str(answer.field_id), "name": answer.field.name, "type": answer.field.field_type,
                 "active": answer.field.active, "value": answer.value} for answer in answers]

    def get_emergency_contacts(self, student):
        contacts = getattr(student, "active_emergency_contacts", None)
        if contacts is None:
            contacts = student.emergency_contacts.active()
        return EmergencyContactSerializer(contacts, many=True).data

    class Meta:
        model = StudentRecord
        fields = [
            "id",
            "student_number",
            "legal_first_name",
            "legal_middle_names",
            "legal_last_name",
            "date_of_birth",
            "gender",
            "nationality",
            "email",
            "phone",
            "address_line_1",
            "address_line_2",
            "city",
            "region",
            "postcode",
            "country",
            "status",
            "archived_at",
            "created_at",
            "updated_at",
            "version",
            "emergency_contacts",
            "custom_values",
            "custom_field_values",
        ]
        read_only_fields = fields


class StudentCreateSerializer(RejectUnsupportedFields, serializers.ModelSerializer):
    emergency_contacts = EmergencyContactSerializer(many=True, required=False, write_only=True)
    custom_values = serializers.DictField(required=False, write_only=True)

    class Meta:
        model = StudentRecord
        fields = [
            "legal_first_name",
            "legal_middle_names",
            "legal_last_name",
            "date_of_birth",
            "gender",
            "nationality",
            "email",
            "phone",
            "address_line_1",
            "address_line_2",
            "city",
            "region",
            "postcode",
            "country",
            "emergency_contacts",
            "custom_values",
        ]

    def validate_emergency_contacts(self, contacts):
        if len(contacts) > MAX_EMERGENCY_CONTACTS:
            raise serializers.ValidationError("A student can have at most two emergency contacts.")
        if sum(contact.get("is_primary", False) for contact in contacts) > 1:
            raise serializers.ValidationError("Only one emergency contact can be primary.")
        return contacts


class StudentUpdateSerializer(RejectUnsupportedFields, serializers.ModelSerializer):
    version = serializers.IntegerField(min_value=1, write_only=True)
    custom_values = serializers.DictField(required=False, write_only=True)
    reactivation_reason = serializers.CharField(
        max_length=REACTIVATION_REASON_MAX_LENGTH, required=False, write_only=True
    )

    class Meta:
        model = StudentRecord
        fields = [
            "legal_first_name",
            "legal_middle_names",
            "legal_last_name",
            "date_of_birth",
            "gender",
            "nationality",
            "email",
            "phone",
            "address_line_1",
            "address_line_2",
            "city",
            "region",
            "postcode",
            "country",
            "status",
            "version",
            "custom_values",
            "reactivation_reason",
        ]

    def validate_reactivation_reason(self, value):
        if not isinstance(self.initial_data["reactivation_reason"], str):
            raise serializers.ValidationError("Enter a reactivation reason as text.")
        return value


class StudentArchiveSerializer(RejectUnsupportedFields, serializers.Serializer):
    version = serializers.IntegerField(min_value=1)


class StudentRestoreArchiveSerializer(StudentArchiveSerializer):
    status = serializers.ChoiceField(choices=StudentRecord.Status.choices)


class DeletedStudentSerializer(serializers.ModelSerializer):
    restore_until = serializers.SerializerMethodField()

    def get_restore_until(self, student):
        return student.deleted_at + timedelta(hours=48)

    class Meta:
        model = StudentRecord
        fields = [
            "id",
            "student_number",
            "legal_first_name",
            "legal_last_name",
            "deleted_at",
            "restore_until",
            "version",
        ]


class AuditEventSerializer(serializers.ModelSerializer):
    actor_email = serializers.EmailField(source="actor.email", read_only=True)

    class Meta:
        model = AuditEvent
        fields = ["id", "occurred_at", "actor_email", "event_type", "changed_fields"]
