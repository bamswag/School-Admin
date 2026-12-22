import { useEffect, useRef, useState, type FormEvent, type MouseEvent, type RefObject } from "react";
import { ApiError, type InstitutionScope } from "./session";
import { fieldErrors, requiredFields, studentFields, StudentFields, type StudentValues } from "./StudentFields";
import type { CreatedStudent, DraftState } from "./StudentCreate";

export type EditableStudent = CreatedStudent & StudentValues & { version: number; archived_at?: string | null };
type Props = {
  student: EditableStudent;
  scope: InstitutionScope;
  institution: string;
  heading: RefObject<HTMLHeadingElement | null>;
  draft: RefObject<DraftState>;
  detailPath: string;
  follow: (event: MouseEvent<HTMLAnchorElement>, href: string) => void;
  onSaved: (student: EditableStudent, scope: InstitutionScope) => void;
};

const staleDetail = "The student record was changed by another user. Refresh the record and try again.";
const archivedDetail = "Archived student records are read-only.";

export function StudentEdit({ student, scope, institution, heading, draft, detailPath, follow, onSaved }: Props) {
  const [base, setBase] = useState(student);
  const [formRevision, resetForm] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState<"saving" | "reviewing">();
  const [error, setError] = useState<{ message: string; fields?: Record<string, string> }>();
  const [conflict, setConflict] = useState<{ fields: StudentValues; canReview: boolean }>();
  const [latest, setLatest] = useState<EditableStudent>();
  const pending = useRef<AbortController | null>(null);
  const feedback = useRef<HTMLParagraphElement>(null);
  const latestHeading = useRef<HTMLHeadingElement>(null);
  const endpoint = `/api/v1/students/${student.id}/`;

  useEffect(() => {
    heading.current?.focus();
    function beforeUnload(event: BeforeUnloadEvent) {
      if (draft.current !== "empty") {
        event.preventDefault();
        event.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", beforeUnload);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      pending.current?.abort();
    };
  }, [draft, heading]);

  useEffect(() => {
    if (error) feedback.current?.focus();
  }, [error]);

  useEffect(() => {
    if (latest) latestHeading.current?.focus();
  }, [latest]);

  function changes(form: HTMLFormElement) {
    const data = new FormData(form);
    const patch: StudentValues = {};
    for (const { name } of studentFields) {
      const value = String(data.get(name) ?? "");
      if (value !== (base[name] ?? "") && value.trim() !== (base[name] ?? "")) patch[name] = value.trim();
    }
    return patch;
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || scope.signal.aborted || conflict) return;
    const fields = changes(event.currentTarget);
    if (!Object.keys(fields).length) return;
    const missing = requiredFields.filter(({ name }) => (fields[name] ?? base[name] ?? "") === "");
    if (missing.length) {
      setError({ message: "Check the highlighted fields.",
        fields: Object.fromEntries(missing.map(({ name, label }) => [name, `${label} is required.`])) });
      return;
    }

    const controller = new AbortController();
    pending.current = controller;
    draft.current = "saving";
    setBusy("saving");
    setError(undefined);
    try {
      const updated = await scope.request<EditableStudent>(endpoint, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, version: base.version }), signal: controller.signal,
      });
      if (!controller.signal.aborted && !scope.signal.aborted) onSaved(updated, scope);
    } catch (failure) {
      if (controller.signal.aborted || scope.signal.aborted) return;
      draft.current = "dirty";
      if (failure instanceof ApiError && failure.status === 400) {
        const invalid = fieldErrors(failure.body);
        setError({ message: Object.keys(invalid).length ? "Check the highlighted fields." :
          "Review the student details and try again.", fields: invalid });
      } else if (failure instanceof ApiError && [404, 409].includes(failure.status)) {
        const detail = (failure.body as { detail?: unknown } | undefined)?.detail;
        const archived = detail === archivedDetail;
        setConflict({ fields, canReview: failure.status === 409 && !archived });
        setError({ message: detail === staleDetail
          ? "Someone else saved a newer version. Your draft is kept here. Review the latest version before continuing."
          : archived ? "This record was archived and is now read-only."
          : failure.status === 404 ? "This student record is unavailable."
          : "The record could not be updated because it changed. Review the latest version before continuing." });
      } else {
        setError({ message: "Could not confirm the save. Your draft is still here." });
      }
    } finally {
      pending.current = null;
      if (!controller.signal.aborted && !scope.signal.aborted) setBusy(undefined);
    }
  }

  async function review() {
    if (pending.current || scope.signal.aborted) return;
    const controller = new AbortController();
    pending.current = controller;
    setBusy("reviewing");
    setLatest(undefined);
    try {
      const current = await scope.request<EditableStudent>(endpoint, { signal: controller.signal });
      if (!controller.signal.aborted && !scope.signal.aborted) setLatest(current);
    } catch (failure) {
      if (!controller.signal.aborted && !scope.signal.aborted) setError({
        message: failure instanceof ApiError && failure.status === 404 ? "This student record is unavailable."
          : "Could not load the latest version. Your draft is still here.",
      });
    } finally {
      pending.current = null;
      if (!controller.signal.aborted && !scope.signal.aborted) setBusy(undefined);
    }
  }

  function loadLatest() {
    if (!latest || latest.archived_at || !window.confirm("Discard your draft and load the latest version?")) return;
    draft.current = "empty";
    setBase(latest);
    resetForm(value => value + 1);
    setDirty(false);
    setConflict(undefined);
    setLatest(undefined);
    setError(undefined);
    heading.current?.focus();
  }

  return (
    <div className="profile-workspace profile-edit">
      <h1 ref={heading} tabIndex={-1}>Edit student</h1>
      <p>{institution} · Student number {student.student_number} · Version {base.version}</p>
      <p className="profile-intro">Changes are saved only when you choose Save Changes.</p>
      <div className="profile-edit-layout"><div className="profile-panel">
      {error && <p className="feedback" role="alert" ref={feedback} tabIndex={-1}>{error.message}</p>}
      {conflict?.canReview && (
        <section className="edit-review" aria-label="Latest student version">
          <button type="button" className="secondary" onClick={() => void review()} disabled={!!busy}>Review latest version</button>
          {latest && (
            <>
              <h2 ref={latestHeading} tabIndex={-1}>Latest version {latest.version}</h2>
              {latest.archived_at && <p>This record is now archived.</p>}
              <dl className="student-detail">
                {studentFields.filter(({ name }) => name in conflict.fields).map(({ name, label }) => (
                  <div key={name}>
                    <dt>{label}</dt>
                    <dd>Your draft: {conflict.fields[name] || "Blank"}</dd>
                    <dd>Latest saved: {latest[name] || "Blank"}</dd>
                  </div>
                ))}
              </dl>
              {!latest.archived_at && <button type="button" onClick={loadLatest}>Load latest version</button>}
            </>
          )}
        </section>
      )}
      <form className="student-create" autoComplete="off" noValidate onSubmit={save} aria-busy={busy === "saving"}
        onChange={(event) => {
          if (pending.current || conflict) return;
          const changed = Object.keys(changes(event.currentTarget)).length > 0;
          draft.current = changed ? "dirty" : "empty";
          setDirty(changed);
        }}>
        <StudentFields key={formRevision} disabled={!!busy || !!conflict} values={base} errors={error?.fields} genderSelect />
        <div className="create-actions">
          <button type="submit" disabled={!dirty || !!busy || !!conflict}>Save Changes</button>
          <a href={detailPath} onClick={(event) => follow(event, detailPath)}>Cancel</a>
        </div>
      </form>
      {busy && <p role="status">{busy === "saving" ? "Saving changes…" : "Loading the latest version…"}</p>}
      </div><aside className="profile-panel edit-safeguards" aria-label="Editing safeguards">
        <h2>Editing safeguards</h2>
        <p><strong>Explicit save</strong><br />Your changes are not saved automatically.</p>
        <p><strong>Version check</strong><br />Review the latest version if this record changes.</p>
        <p><strong>Archived records</strong><br />Archived records are read-only until restored.</p>
      </aside></div>
    </div>
  );
}
