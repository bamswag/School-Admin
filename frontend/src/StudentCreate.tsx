import { useEffect, useRef, useState, type FormEvent, type MouseEvent, type RefObject } from "react";
import { ApiError, type InstitutionScope } from "./session";
import { studentsPath } from "./Students";

export type CreatedStudent = { id: string; student_number: string };
export type DraftState = "empty" | "dirty" | "saving";

const requiredFields = [
  { name: "legal_first_name", label: "Legal first name", type: "text" },
  { name: "legal_last_name", label: "Legal last name", type: "text" },
  { name: "date_of_birth", label: "Date of birth", type: "date" },
];
const optionalFields = [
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
];

type Props = {
  scope: InstitutionScope;
  institution: string;
  heading: RefObject<HTMLHeadingElement | null>;
  draft: RefObject<DraftState>;
  follow: (event: MouseEvent<HTMLAnchorElement>, href: string) => void;
  onCreated: (student: CreatedStudent, scope: InstitutionScope) => void;
};

function fieldErrors(body: unknown) {
  const errors: Record<string, string> = {};
  if (typeof body !== "object" || !body) return errors;
  for (const { name } of [...requiredFields, ...optionalFields]) {
    const entry = (body as Record<string, unknown>)[name];
    const message = Array.isArray(entry) ? entry[0] : entry;
    if (typeof message === "string") errors[name] = message;
  }
  return errors;
}

export function StudentCreate({ scope, institution, heading, draft, follow, onCreated }: Props) {
  const pending = useRef<AbortController | null>(null);
  const feedback = useRef<HTMLParagraphElement>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<{ message: string; fields: Record<string, string> }>();

  useEffect(() => {
    function warnBeforeLeaving(event: BeforeUnloadEvent) {
      if (draft.current !== "empty") {
        event.preventDefault();
        event.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => {
      window.removeEventListener("beforeunload", warnBeforeLeaving);
      pending.current?.abort();
    };
  }, [draft]);

  useEffect(() => {
    if (error) feedback.current?.focus();
  }, [error]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || scope.signal.aborted) return;

    const fields = Object.fromEntries([...new FormData(event.currentTarget)].flatMap(([key, value]) =>
      typeof value === "string" && value.trim() ? [[key, value.trim()]] : [],
    ));
    const missing = requiredFields.filter(({ name }) => !fields[name]);
    if (missing.length) {
      setError({
        message: "Check the highlighted fields.",
        fields: Object.fromEntries(missing.map(({ name, label }) => [name, `${label} is required.`])),
      });
      return;
    }

    const controller = new AbortController();
    pending.current = controller;
    draft.current = "saving";
    setSaving(true);
    setError(undefined);
    try {
      const student = await scope.request<CreatedStudent>("/api/v1/students/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields),
        signal: controller.signal,
      });
      if (!controller.signal.aborted && !scope.signal.aborted) onCreated(student, scope);
    } catch (failure) {
      if (controller.signal.aborted || scope.signal.aborted) return;
      draft.current = "dirty";
      if (failure instanceof ApiError && failure.status === 400) {
        const fields = fieldErrors(failure.body);
        setError({
          message: Object.keys(fields).length ? "Check the highlighted fields." : "Review the student details and try again.",
          fields,
        });
      } else {
        setError({
          message: "Could not confirm the save. Check the student list before trying again.",
          fields: {},
        });
      }
    } finally {
      pending.current = null;
      if (!controller.signal.aborted && !scope.signal.aborted) setSaving(false);
    }
  }

  function renderField({ name, label, type }: typeof requiredFields[number], required = false) {
    const message = error?.fields[name];
    const errorId = name + "-error";
    return (
      <div className="create-field" key={name}>
        <label htmlFor={name}>{label}</label>
        <input id={name} name={name} type={type} required={required}
          aria-invalid={message ? true : undefined} aria-describedby={message ? errorId : undefined} />
        {message && <p id={errorId} className="feedback">{message}</p>}
      </div>
    );
  }

  return (
    <>
      <h1 ref={heading} tabIndex={-1}>New student</h1>
      <p>{institution}</p>
      <p>The student ID is assigned when you save. Legal first name, legal last name and date of birth are required.</p>
      <form className="student-create" autoComplete="off" noValidate onSubmit={submit} aria-busy={saving}
        onChange={(event) => {
          if (!pending.current) {
            draft.current = [...new FormData(event.currentTarget).values()].some(value => String(value).trim())
              ? "dirty" : "empty";
          }
        }}>
        {error && <p className="feedback" role="alert" ref={feedback} tabIndex={-1}>{error.message}</p>}
        <fieldset disabled={saving}>
          <legend>Required details</legend>
          {requiredFields.map(field => renderField(field, true))}
        </fieldset>
        <fieldset disabled={saving}>
          <legend>Optional details</legend>
          {optionalFields.map(field => renderField(field))}
        </fieldset>
        <div className="create-actions">
          <button type="submit" disabled={saving}>Save student</button>
          <a href={studentsPath} onClick={(event) => follow(event, studentsPath)}>Cancel</a>
        </div>
      </form>
      {saving && <p role="status">Saving student…</p>}
    </>
  );
}
