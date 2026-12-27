export const requiredFields = [
  { name: "legal_first_name", label: "Legal first name", type: "text" },
  { name: "legal_last_name", label: "Legal last name", type: "text" },
  { name: "date_of_birth", label: "Date of birth", type: "date" },
] as const;
export const optionalFields = [
  { name: "legal_middle_names", label: "Legal middle names", type: "text" },
  { name: "gender", label: "Gender", type: "text" },
  { name: "nationality", label: "Nationality", type: "text" },
  { name: "email", label: "Email address", type: "email" },
  { name: "phone", label: "Phone number", type: "tel" },
  { name: "address_line_1", label: "Address line 1", type: "text" },
  { name: "address_line_2", label: "Address line 2", type: "text" },
  { name: "city", label: "Town or city", type: "text" },
  { name: "region", label: "Region", type: "text" },
  { name: "postcode", label: "Postcode", type: "text" },
  { name: "country", label: "Country", type: "text" },
] as const;

export const studentFields = [...requiredFields, ...optionalFields];
type StudentField = typeof studentFields[number];
export type StudentValues = Partial<Record<StudentField["name"], string | null>>;

export function fieldErrors(body: unknown) {
  const errors: Record<string, string> = {};
  if (typeof body !== "object" || !body) return errors;
  for (const { name } of studentFields) {
    const entry = (body as Record<string, unknown>)[name];
    const message = Array.isArray(entry) ? entry[0] : entry;
    if (typeof message === "string") errors[name] = message;
  }
  return errors;
}

export function StudentFields({ values = {}, errors = {}, disabled, genderSelect = false, requiredExtra = [] }: {
  values?: StudentValues;
  errors?: Record<string, string>;
  disabled: boolean;
  genderSelect?: boolean;
  requiredExtra?: string[];
}) {
  function group(legend: string, fields: readonly StudentField[], required = false) {
    return (
      <fieldset disabled={disabled}>
        <legend>{legend}</legend>
        {fields.map(({ name, label, type }) => {
          const message = errors[name];
          const errorId = name + "-error";
          return (
            <div className="create-field" key={name}>
              <label htmlFor={name}>{label}{requiredExtra.includes(name) ? " (required)" : ""}</label>
              {name === "gender" && genderSelect ? (
                <select id={name} name={name} defaultValue={values.gender ?? ""}
                  aria-invalid={message ? true : undefined} aria-describedby={message ? errorId : undefined}>
                  <option value="">Not specified</option>
                  {values.gender && !["Male", "Female", "Other"].includes(values.gender) &&
                    <option value={values.gender}>{values.gender} (previous value)</option>}
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              ) : <input id={name} name={name} type={type} required={required || requiredExtra.includes(name)} defaultValue={values[name] ?? ""}
                aria-invalid={message ? true : undefined} aria-describedby={message ? errorId : undefined} />}
              {message && <p id={errorId} className="feedback">{message}</p>}
            </div>
          );
        })}
      </fieldset>
    );
  }

  return <>{group("Required details", requiredFields, true)}{group("Optional details", optionalFields)}</>;
}
