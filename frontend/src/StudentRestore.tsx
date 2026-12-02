import { useEffect, useRef, useState, type FormEvent, type RefObject } from "react";
import { ApiError, type InstitutionScope } from "./session";
import type { DraftState } from "./StudentCreate";

export function StudentRestore({ scope, studentId, version, draft, onLock, onReload }: {
  scope: InstitutionScope;
  studentId: string;
  version: number;
  draft: RefObject<DraftState>;
  onLock: (locked: boolean) => void;
  onReload: (message?: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(false);
  const [error, setError] = useState<{ message: string; field?: boolean }>();
  const pending = useRef<AbortController | null>(null);
  const select = useRef<HTMLSelectElement>(null);
  const alert = useRef<HTMLParagraphElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => () => pending.current?.abort(), []);
  useEffect(() => { if (open) select.current?.focus(); }, [open]);
  useEffect(() => { if (error) alert.current?.focus(); }, [error]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || scope.signal.aborted || reload) return;
    if (!status) {
      setError({ message: "Choose a status for the restored student.", field: true });
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    draft.current = "saving";
    setBusy(true);
    setError(undefined);
    try {
      await scope.request(`/api/v1/students/${encodeURIComponent(studentId)}/restore-archive/`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ version, status }), signal: controller.signal,
      });
      if (!controller.signal.aborted && !scope.signal.aborted) {
        draft.current = "empty";
        onReload("Student record restored.");
      }
    } catch (failure) {
      if (controller.signal.aborted || scope.signal.aborted) return;
      draft.current = "dirty";
      if (failure instanceof ApiError && failure.status === 400) {
        const body = failure.body as Record<string, unknown> | undefined;
        const entry = body?.status;
        const message = Array.isArray(entry) ? entry[0] : entry;
        setError({ message: typeof message === "string" ? message : "Check the restoration details.", field: !!entry });
      } else {
        setReload(true);
        setError({ message: failure instanceof ApiError && failure.status === 409
          ? "This student record changed. Reload the student record before trying again."
          : "Could not confirm restoration. Reload the student record before trying again." });
      }
    } finally {
      pending.current = null;
      if (!controller.signal.aborted && !scope.signal.aborted) setBusy(false);
    }
  }

  function cancel() {
    if (draft.current !== "empty" && !window.confirm("Discard your restoration choice?")) return;
    draft.current = "empty";
    setOpen(false);
    setStatus("");
    setError(undefined);
    onLock(false);
    heading.current?.focus();
  }

  return (
    <section className="student-lifecycle" aria-labelledby="student-restore-heading">
      <h2 id="student-restore-heading" ref={heading} tabIndex={-1}>Restore archived student</h2>
      {error && <p id="student-restore-error" ref={alert} tabIndex={-1} className="feedback" role="alert">{error.message}</p>}
      {busy && <p role="status">Restoring student record…</p>}
      {reload ? <button type="button" onClick={() => {
        if (draft.current !== "empty" && !window.confirm("Discard your restoration choice and reload?")) return;
        draft.current = "empty";
        onReload();
      }}>Reload student record</button> : open ? (
        <form className="student-create" onSubmit={submit} noValidate>
          <label htmlFor="restore-status">Status after restoration</label>
          <select id="restore-status" ref={select} value={status} disabled={busy} required
            aria-invalid={error?.field ? true : undefined}
            aria-describedby={error?.field ? "student-restore-error" : undefined}
            onChange={event => {
              setStatus(event.target.value);
              draft.current = event.target.value ? "dirty" : "empty";
            }}>
            <option value="">Choose a status</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="withdrawn">Withdrawn</option>
          </select>
          <div className="create-actions">
            <button type="submit" disabled={busy}>Confirm restoration</button>
            <button type="button" className="secondary" disabled={busy} onClick={cancel}>Cancel restoration</button>
          </div>
        </form>
      ) : <button type="button" onClick={() => {
        if (draft.current !== "empty") {
          setError({ message: "Save or cancel your contact changes before restoring this student." });
          return;
        }
        setError(undefined);
        setOpen(true);
        onLock(true);
      }}>Restore student</button>}
    </section>
  );
}
