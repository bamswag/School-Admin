import { useEffect, useRef, useState, type FormEvent, type RefObject } from "react";
import { ApiError, type InstitutionScope } from "./session";
import type { DraftState } from "./StudentCreate";

type Status = "active" | "completed" | "withdrawn";
type Props = {
  scope: InstitutionScope;
  studentId: string;
  status: Status;
  version: number;
  draft: RefObject<DraftState>;
  onLock: (locked: boolean) => void;
  onReload: (message?: string) => void;
};

export function StudentLifecycle({ scope, studentId, status, version, draft, onLock, onReload }: Props) {
  const [reactivating, setReactivating] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [reloadRequired, setReloadRequired] = useState(false);
  const [error, setError] = useState<{ message: string; reason?: boolean }>();
  const pending = useRef<AbortController | null>(null);
  const reasonInput = useRef<HTMLTextAreaElement>(null);
  const alert = useRef<HTMLParagraphElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => () => pending.current?.abort(), []);
  useEffect(() => { if (reactivating) reasonInput.current?.focus(); }, [reactivating]);
  useEffect(() => { if (error) alert.current?.focus(); }, [error]);

  function canStart() {
    if (pending.current || reloadRequired || scope.signal.aborted) return false;
    if (!reactivating && draft.current !== "empty") {
      setError({ message: "Save or cancel your contact changes before updating this student’s status." });
      return false;
    }
    return true;
  }

  async function save(next: Status | "archive") {
    if (!canStart()) return;
    const trimmed = reason.trim();
    if (next === "active" && !trimmed) {
      setError({ message: "Enter a reactivation reason.", reason: true });
      return;
    }
    if (next === "active" && trimmed.length > 500) {
      setError({ message: "Use 500 characters or fewer for the reactivation reason.", reason: true });
      return;
    }

    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    onLock(true);
    setError(undefined);
    if (reactivating) draft.current = "saving";
    const endpoint = `/api/v1/students/${encodeURIComponent(studentId)}/`;
    const body = next === "archive" ? { version } : {
      version, status: next, ...(next === "active" ? { reactivation_reason: trimmed } : {}),
    };
    try {
      await scope.request(endpoint + (next === "archive" ? "archive/" : ""), {
        method: next === "archive" ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body), signal: controller.signal,
      });
      if (!controller.signal.aborted && !scope.signal.aborted) {
        draft.current = "empty";
        onReload(next === "archive" ? "Student record archived." : "Student status updated.");
      }
    } catch (failure) {
      if (controller.signal.aborted || scope.signal.aborted) return;
      if (reactivating) draft.current = "dirty";
      if (failure instanceof ApiError && failure.status === 400) {
        const details = failure.body as Record<string, unknown> | undefined;
        const value = details?.reactivation_reason ?? details?.status;
        const message: unknown = Array.isArray(value) ? value[0] : value;
        setError({ message: typeof message === "string" ? message : "Check the status change and try again.",
          reason: details?.reactivation_reason !== undefined });
        onLock(reactivating);
      } else {
        setReloadRequired(true);
        setError({ message: failure instanceof ApiError && failure.status === 409
          ? "This student record changed. Reload the student record before making another change."
          : failure instanceof ApiError && failure.status === 404
            ? "This student record is unavailable. Reload the student record to check its availability."
            : "Could not confirm the change. Reload the student record before trying again." });
      }
    } finally {
      pending.current = null;
      if (!controller.signal.aborted && !scope.signal.aborted) setBusy(false);
    }
  }

  function cancelReactivation() {
    if (draft.current !== "empty" && !window.confirm("Discard your reactivation reason?")) return;
    draft.current = "empty";
    setReason("");
    setReactivating(false);
    setError(undefined);
    onLock(false);
    heading.current?.focus();
  }

  function reload() {
    if (reactivating && draft.current !== "empty" &&
      !window.confirm("Discard your reactivation reason and reload the student record?")) return;
    draft.current = "empty";
    onReload();
  }

  function submitReason(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save("active");
  }

  return (
    <section className="student-lifecycle" aria-labelledby="student-lifecycle-heading">
      <h2 id="student-lifecycle-heading" ref={heading} tabIndex={-1}>Status and archive</h2>
      {error && <p id="student-lifecycle-error" className="feedback" role="alert" tabIndex={-1} ref={alert}>
        {error.message}
      </p>}
      {busy && <p role="status">Saving student record…</p>}
      {reloadRequired ? (
        <button type="button" onClick={reload}>Reload student record</button>
      ) : (
        <>
          <div className="create-actions">
            {status === "active" ? (
              <>
                <button type="button" className="secondary" disabled={busy} onClick={() => void save("completed")}>Mark completed</button>
                <button type="button" className="secondary" disabled={busy} onClick={() => void save("withdrawn")}>Mark withdrawn</button>
              </>
            ) : (
              <button type="button" className="secondary" disabled={busy || reactivating} onClick={() => {
                if (!canStart()) return;
                setReactivating(true);
                setError(undefined);
                onLock(true);
              }}>Reactivate student</button>
            )}
            <button type="button" className="secondary" disabled={busy || reactivating} onClick={() => {
              if (canStart() && window.confirm("Archive this student? The record will be read-only and hidden from the main student list.")) {
                void save("archive");
              }
            }}>Archive student</button>
          </div>
          {reactivating && (
            <form className="student-create" autoComplete="off" noValidate onSubmit={submitReason}>
              <label htmlFor="reactivation-reason">Reactivation reason</label>
              <textarea id="reactivation-reason" ref={reasonInput} value={reason} required maxLength={500} disabled={busy}
                aria-invalid={error?.reason ? true : undefined}
                aria-describedby={error?.reason ? "student-lifecycle-error" : undefined}
                onChange={event => {
                  setReason(event.target.value);
                  draft.current = event.target.value.trim() ? "dirty" : "empty";
                }} />
              <div className="create-actions">
                <button type="submit" disabled={busy}>Confirm reactivation</button>
                <button type="button" className="secondary" disabled={busy} onClick={cancelReactivation}>Cancel reactivation</button>
              </div>
            </form>
          )}
        </>
      )}
    </section>
  );
}
