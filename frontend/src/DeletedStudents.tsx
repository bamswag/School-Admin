import { useEffect, useRef, useState, type MouseEvent } from "react";
import { ApiError, type InstitutionScope } from "./session";
import { useStudentRequest } from "./studentRequest";

type Entry = { id: string; student_number: string; legal_first_name: string; legal_last_name: string;
  deleted_at: string; restore_until: string; version: number };
type Page = { count: number; next: string | null; previous: string | null; results: Entry[] };
const date = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

export function DeletedStudents({ scope, follow }: {
  scope: InstitutionScope; follow: (event: MouseEvent<HTMLAnchorElement>, href: string) => void;
}) {
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [now, setNow] = useState(Date.now);
  const pending = useRef<AbortController | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const table = useRef<HTMLTableElement>(null);
  const { result, retry } = useStudentRequest<Page>(scope, `/api/v1/students/deleted/?page=${page}`);
  const data = result?.data;
  useEffect(() => () => pending.current?.abort(), []);
  useEffect(() => {
    if (!data) return;
    const started = Date.now();
    setNow(started);
    const deadlines = data.results.map(entry => Date.parse(entry.restore_until)).filter(Number.isFinite);
    let refreshed = false;
    let timer: number | undefined;
    const check = () => {
      const current = Date.now();
      setNow(current);
      if (!refreshed && deadlines.some(deadline => deadline > started && deadline <= current)) {
        refreshed = true;
        if (table.current?.contains(document.activeElement)) heading.current?.focus();
        retry();
      } else if (!refreshed) {
        window.clearTimeout(timer);
        const next = Math.min(...deadlines.filter(deadline => deadline > current));
        if (Number.isFinite(next)) timer = window.setTimeout(check, Math.min(next - current, 2_147_483_647));
      }
    };
    check();
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [data]);
  const visible = data?.results.filter(entry => Date.parse(entry.restore_until) > Math.max(now, Date.now())) ?? [];

  async function restore(entry: Entry) {
    if (pending.current || scope.signal.aborted) return;
    if (!window.confirm("Restore this student with their previous status and archive state?")) return;
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setMessage("");
    try {
      await scope.request(`/api/v1/students/${encodeURIComponent(entry.id)}/restore-deleted/`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ version: entry.version }), signal: controller.signal,
      });
      if (!controller.signal.aborted && !scope.signal.aborted) {
        setMessage("Student record restored. Find the record in Students.");
        retry();
      }
    } catch (failure) {
      if (!controller.signal.aborted && !scope.signal.aborted) setMessage(
        failure instanceof ApiError && failure.status === 409
          ? "The record changed. Reload deleted students before trying again."
          : "The record is unavailable or could not be restored. Reload deleted students to check.",
      );
    } finally {
      pending.current = null;
      if (!controller.signal.aborted && !scope.signal.aborted) setBusy(false);
    }
  }

  return <section aria-labelledby="deleted-students-heading">
    <h1 id="deleted-students-heading" tabIndex={-1} ref={heading}>Deleted students</h1>
    <a href="/app/students" onClick={event => follow(event, "/app/students")}>Back to students</a>
    {message && <p role="status">{message}</p>}
    {busy && <p role="status">Restoring student…</p>}
    {!result && <p role="status">Loading deleted students…</p>}
    {result && !data && <><p role="alert">Deleted students could not be loaded.</p><button onClick={retry}>Retry</button></>}
    {data && data.count === 0 && <p>No students are available to restore.</p>}
    {data && data.results.length > visible.length && <><p role="status">Some recovery deadlines have passed on this device. Check your device clock, then reload to check availability.</p>{!message && <button onClick={retry}>Reload deleted students</button>}</>}
    {!!visible.length && <table ref={table} aria-label="Deleted students">
      <thead><tr><th scope="col">Student</th><th scope="col">Student number</th><th scope="col">Restore by</th><th scope="col">Action</th></tr></thead>
      <tbody>{visible.map(entry => <tr key={entry.id}>
        <th scope="row">{entry.legal_first_name} {entry.legal_last_name}</th><td>{entry.student_number}</td>
        <td><time dateTime={entry.restore_until}>{date.format(new Date(entry.restore_until))}</time></td>
        <td><button disabled={busy || !!message} onClick={() => void restore(entry)}
          aria-label={`Restore ${entry.legal_first_name} ${entry.legal_last_name}`}>Restore</button></td>
      </tr>)}</tbody>
    </table>}
    {message && <button onClick={() => { setMessage(""); retry(); }}>Reload deleted students</button>}
    <nav className="pagination" aria-label="Deleted students pagination">
      <button className="secondary" aria-disabled={!data?.previous || busy}
        onClick={() => { if (data?.previous && !busy) { setMessage(""); setPage(page - 1); } }}>Previous page</button>
      {data && data.count > 0 && <span>Page {page} of {Math.ceil(data.count / 25)}</span>}
      <button className="secondary" aria-disabled={!data?.next || busy}
        onClick={() => { if (data?.next && !busy) { setMessage(""); setPage(page + 1); } }}>Next page</button>
    </nav>
  </section>;
}
