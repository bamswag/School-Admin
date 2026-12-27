export type CustomField = { id: string; name: string; type: string; required: boolean; active: boolean; options: string[] };
export type FieldConfiguration = { version: number; required_standard_fields: string[]; fields: CustomField[] };
export type CustomValue = { id: string; name: string; type: string; active: boolean; value: string | boolean };

export function CustomStudentFields({ fields, values = {}, disabled, required }: {
  fields: CustomField[]; values?: Record<string, string | boolean>; disabled: boolean; required: boolean;
}) {
  const active = fields.filter(field => field.active);
  if (!active.length) return null;
  return <fieldset disabled={disabled}><legend>Custom fields</legend>{active.map(field => {
    const name = `custom:${field.id}`;
    const value = values[field.id];
    return <div className="create-field" key={field.id}><label htmlFor={name}>{field.name}</label>
      {field.type === "dropdown" || field.type === "yes_no" ? <select id={name} name={name}
        required={required && field.required} defaultValue={value === undefined ? "" : String(value)}>
        <option value="">Not provided</option>
        {field.type === "yes_no" ? <><option value="true">Yes</option><option value="false">No</option></> : <>
          {typeof value === "string" && !field.options.includes(value) && <option value={value}>{value} (previous option)</option>}
          {field.options.map(option => <option key={option} value={option}>{option}</option>)}
        </>}
      </select> : field.type === "long_text" ? <textarea id={name} name={name} required={required && field.required}
        defaultValue={typeof value === "string" ? value : ""} /> :
        <input id={name} name={name} type={field.type === "date" ? "date" : "text"}
          inputMode={field.type === "number" ? "decimal" : undefined} required={required && field.required}
          aria-describedby={field.type === "date" ? `${name}-help` : undefined}
          defaultValue={typeof value === "string" ? value : ""} />}
      {field.type === "date" && <p id={`${name}-help`}>Choose a date using the calendar or enter it using your device’s date format.</p>}
    </div>;
  })}</fieldset>;
}

export function readCustomValues(form: FormData, fields: CustomField[], includeEmpty = false): Record<string, string | boolean> {
  return Object.fromEntries(fields.filter(field => field.active).flatMap(field => {
    const value = form.get(`custom:${field.id}`);
    if (typeof value !== "string" || (value === "" && !includeEmpty)) return [];
    return [[field.id, field.type === "yes_no" && value !== "" ? value === "true" : value]];
  }));
}
