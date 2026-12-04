import { useEffect, useRef, useState } from "react";
import { ApiError, type InstitutionScope } from "./session";
import type { DraftState } from "./StudentCreate";

export function StudentDeletion({ scope, studentId, version, draft, onDeleted, onLock, onReload }: {
  scope: InstitutionScope; studentId: string; version: number; draft: React.RefObject<DraftState>;
  onDeleted: () => void; onLock: (locked: boolean) => void; onReload: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);
  async function remove() {
    if (pending.current || scope.signal.aborted) return;
    if (draft.current !== "empty") {
      setError("Save or cancel your current changes before deleting this student.");
      return;
    }
    if (!window.confirm("Delete this student? Authorised staff can restore the record for 48 hours.")) return;
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    onLock(true);
    try {
      await scope.request(`/api/v1/students/${studentId}/delete/`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ version }), signal: controller.signal,
      });
      if (!controller.signal.aborted && !scope.signal.aborted) onDeleted();
    } catch (failure) {
      if (controller.signal.aborted || scope.signal.aborted) return;
      setError(failure instanceof ApiError && failure.status === 409
        ? "This student record changed. Reload the student record before trying again."
        : "Could not confirm deletion. Reload the student record before trying again.");
    } finally {
      pending.current = null;
      if (!controller.signal.aborted && !scope.signal.aborted) setBusy(false);
    }
  }
  return <section className="student-lifecycle" aria-labelledby="delete-student-heading">
    <h2 id="delete-student-heading">Delete student</h2>
    {error && <p role="alert" className="feedback">{error}</p>}
    {busy && <p role="status">Deleting student record…</p>}
    {error && draft.current === "empty" ? <button onClick={onReload}>Reload student record</button> :
      <button className="secondary" disabled={busy} onClick={() => void remove()}>Delete student</button>}
  </section>;
}
