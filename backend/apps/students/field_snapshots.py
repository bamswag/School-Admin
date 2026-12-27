from .audit import AuditUnavailable, encrypt_settings_event, protected_settings_values
from .models import (
    CustomStudentField,
    StudentFieldConfiguration,
    StudentFieldConfigurationSnapshot,
    StudentFieldSettingsAudit,
)


def retain_configuration(organisation, actor):
    """Retain current rules while the caller holds the organisation write lock."""
    config = StudentFieldConfiguration.objects.filter(organisation=organisation).first()
    version = config.version if config else 1
    fields = CustomStudentField.objects.filter(organisation=organisation).order_by("id")
    rules = {
        "required_standard_fields": sorted(config.required_standard_fields if config else []),
        "fields": [{"id": str(field.pk), "name": field.name, "type": field.field_type,
                    "required": field.required, "active": field.active, "options": field.options,
                    "version": field.version} for field in fields],
    }
    previous = StudentFieldConfigurationSnapshot.objects.filter(
        organisation=organisation, configuration_version=version
    ).first()
    if previous is not None:
        if protected_settings_values(previous) != {"before": {}, "after": rules}:
            raise AuditUnavailable
        return version
    if StudentFieldSettingsAudit.objects.filter(organisation=organisation, configuration_version=version).exists():
        raise AuditUnavailable
    entry = StudentFieldConfigurationSnapshot(organisation=organisation, actor=actor, configuration_version=version)
    encrypt_settings_event(entry, {}, rules)
    entry.save(force_insert=True)
    return version
