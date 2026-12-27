import { useEffect, useRef, useState, type FormEvent, type MouseEvent, type RefObject } from "react";
import { ApiError, type InstitutionScope } from "./session";
import { studentsPath } from "./Students";
import { fieldErrors, requiredFields, StudentFields } from "./StudentFields";
import { CustomStudentFields, readCustomValues, type FieldConfiguration } from "./CustomStudentFields";
import { useStudentRequest } from "./studentRequest";

export type CreatedStudent = { id: string; student_number: string };
export type DraftState = "empty" | "dirty" | "saving";

type Props = {
  scope: InstitutionScope;
  institution: string;
  heading: RefObject<HTMLHeadingElement | null>;
  draft: RefObject<DraftState>;
  follow: (event: MouseEvent<HTMLAnchorElement>, href: string) => void;
  onCreated: (student: CreatedStudent, scope: InstitutionScope) => void;
};

export function StudentCreate({ scope, institution, heading, draft, follow, onCreated }: Props) {
  const pending = useRef<AbortController | null>(null);
  const feedback = useRef<HTMLParagraphElement>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<{ message: string; fields: Record<string, string> }>();
  const { result: configuration, retry } = useStudentRequest<FieldConfiguration>(scope, "/api/v1/students/field-configuration/");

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
    if (pending.current || scope.signal.aborted || !configuration?.data) return;

    const fields = Object.fromEntries([...new FormData(event.currentTarget)].flatMap(([key, value]) =>
      !key.startsWith("custom:") && typeof value === "string" && value.trim() ? [[key, value.trim()]] : [],
    ));
    const customValues = readCustomValues(new FormData(event.currentTarget), configuration.data.fields);
    const configuredMissing = configuration.data.required_standard_fields.filter(name => !fields[name]);
    const missing = requiredFields.filter(({ name }) => !fields[name]);
    if (missing.length || configuredMissing.length) {
      setError({
        message: "Check the highlighted fields.",
        fields: Object.fromEntries([...missing.map(({ name, label }) => [name, `${label} is required.`]),
          ...configuredMissing.map(name => [name, "This field is required."])]),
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
        body: JSON.stringify({ ...fields, ...(Object.keys(customValues).length ? { custom_values: customValues } : {}) }),
        signal: controller.signal,
      });
      if (!controller.signal.aborted && !scope.signal.aborted) onCreated(student, scope);
    } catch (failure) {
      if (controller.signal.aborted || scope.signal.aborted) return;
      draft.current = "dirty";
      if (failure instanceof ApiError && failure.status === 400) {
        const fields = fieldErrors(failure.body);
        setError({
          message: Object.keys(fields).length ? "Check the highlighted fields." :
            typeof (failure.body as { custom_values?: unknown } | undefined)?.custom_values === "string"
              ? (failure.body as { custom_values: string }).custom_values : "Review the student details and try again.",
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

  return (
    <>
      <h1 ref={heading} tabIndex={-1}>New student</h1>
      <p>{institution}</p>
      <p>The student ID is assigned when you save. Legal first name, legal last name and date of birth are required.</p>
      {!configuration && <p role="status">Loading student fields…</p>}
      {!!configuration?.error && <><p role="alert">Could not load student fields.</p><button onClick={retry}>Retry</button></>}
      {configuration?.data &&
      <form className="student-create" autoComplete="off" noValidate onSubmit={submit} aria-busy={saving}
        onChange={(event) => {
          if (!pending.current) {
            draft.current = [...new FormData(event.currentTarget).values()].some(value => String(value).trim())
              ? "dirty" : "empty";
          }
        }}>
        {error && <p className="feedback" role="alert" ref={feedback} tabIndex={-1}>{error.message}</p>}
        <StudentFields errors={error?.fields} disabled={saving} requiredExtra={configuration.data.required_standard_fields} />
        <CustomStudentFields fields={configuration.data.fields} disabled={saving} required />
        <div className="create-actions">
          <button type="submit" disabled={saving}>Save student</button>
          <a href={studentsPath} onClick={(event) => follow(event, studentsPath)}>Cancel</a>
        </div>
      </form>
      }
      {saving && <p role="status">Saving student…</p>}
    </>
  );
}
