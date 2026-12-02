import { useEffect, useRef, useState, type MouseEvent, type RefObject } from "react";
import { ApiError, type InstitutionScope } from "./session";
import { studentFields } from "./StudentFields";
import { useStudentRequest } from "./studentRequest";

type AuditValue = string | boolean | null;
type HistoryEvent = {
  id: string;
  occurred_at: string;
  actor_email: string;
  event_type: string;
  changed_fields: string[];
} & (
  | { values_available: false; subject: null; student_version: null; changes: null }
  | {
    values_available: true;
    subject: { type: "student" | "contact"; id: string };
    student_version: number;
    changes: Record<string, { before: AuditValue; after: AuditValue }>;
  }
);
type HistoryPage = {
  count: number;
  next: string | null;
  previous: string | null;
  results: HistoryEvent[];
};

const pageSize = 25;
const actions = new Map([
  ["student.created", "Student created"], ["student.updated", "Student updated"],
  ["student.reactivated", "Student reactivated"], ["student.archived", "Student archived"],
  ["contact.created", "Emergency contact added"], ["contact.updated", "Emergency contact updated"],
  ["contact.removed", "Emergency contact removed"], ["contact.restored", "Emergency contact restored"],
]);
const fieldLabels = new Map<string, string>([
  ...studentFields.map(({ name, label }): [string, string] => [name, label]),
  ["student_number", "Student number"], ["status", "Status"], ["archived_at", "Archived at"],
  ["full_name", "Full name"], ["relationship", "Relationship"], ["is_primary", "Primary contact"],
  ["removed_at", "Removed at"],
]);
const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "long" });

function displayValue(value: AuditValue) {
  if (value === "") return <em>Blank (recorded)</em>;
  if (value === null) return <em>Not set</em>;
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return typeof value === "string" ? value : <em>Values unavailable</em>;
}

function EventCard({ event }: { event: HistoryEvent }) {
  const changes = event.values_available
    ? [...fieldLabels].flatMap(([key, label]) => {
      const item = event.changes[key];
      return item ? [{ label, ...item }] : [];
    }) : [];
  const legacyFields = event.changed_fields.flatMap(key => {
    const label = fieldLabels.get(key);
    return label ? [label] : [];
  });
  return (
    <li>
      <h2>{actions.get(event.event_type) ?? "Record activity"}</h2>
      <dl className="history-metadata">
        <div><dt>Actor</dt><dd>{event.actor_email}</dd></div>
        <div><dt>Time</dt><dd><time dateTime={event.occurred_at}>{dateTime.format(new Date(event.occurred_at))}</time></dd></div>
        {event.values_available && <div><dt>Student version</dt><dd>{event.student_version}</dd></div>}
      </dl>
      {!event.values_available ? (
        <>
          <p>Values unavailable</p>
          {legacyFields.length > 0 && <ul aria-label="Recorded field names">{legacyFields.map(label => <li key={label}>{label}</li>)}</ul>}
        </>
      ) : changes.length ? (
        <table className="history-values">
          <caption>Recorded changes</caption>
          <thead><tr><th scope="col">Field</th><th scope="col">Before</th><th scope="col">After</th></tr></thead>
          <tbody>{changes.map(({ label, before, after }) => (
            <tr key={label}><th scope="row">{label}</th><td>{displayValue(before)}</td><td>{displayValue(after)}</td></tr>
          ))}</tbody>
        </table>
      ) : <p>No field values changed.</p>}
    </li>
  );
}

export function StudentHistory({ scope, institution, studentId, detailPath, heading, canCreate, follow }: {
  scope: InstitutionScope;
  institution: string;
  studentId?: string;
  detailPath: string;
  heading: RefObject<HTMLHeadingElement | null>;
  canCreate: boolean;
  follow: (event: MouseEvent<HTMLAnchorElement>, href: string) => void;
}) {
  const [page, setPage] = useState(1);
  const content = useRef<HTMLDivElement>(null);
  const path = canCreate && studentId
    ? `/api/v1/students/${studentId}/history/?include_values=true&page=${page}` : null;
  const { result, retry } = useStudentRequest<HistoryPage>(scope, path);
  const data = result?.data;
  const status = result?.error instanceof ApiError ? result.error.status : undefined;
  const missing = !studentId || status === 404;

  useEffect(() => {
    function hideHistory() {
      // A back/forward cache snapshot should never show a previous session's values during recheck.
      if (content.current) content.current.hidden = true;
    }
    window.addEventListener("pagehide", hideHistory);
    return () => window.removeEventListener("pagehide", hideHistory);
  }, []);

  return (
    <>
      <a className="back-link" href={detailPath} onClick={event => follow(event, detailPath)}>
        {studentId ? "Back to student" : "Back to students"}
      </a>
      <h1 ref={heading} tabIndex={-1}>Student history</h1>
      <p>{institution}</p>
      {!canCreate ? <p role="alert">You do not have permission to view student history.</p> : (
        <div ref={content}>
          {!result && !missing && <p role="status">Loading student history…</p>}
          {missing ? (
            <>
              <p role="alert">Student history is unavailable.</p>
              {page > 1 && <button onClick={() => setPage(1)}>Back to first page</button>}
            </>
          ) : result && !data ? (
            <>
              <p role="alert">Student history is temporarily unavailable.</p>
              <button onClick={retry}>Retry</button>
            </>
          ) : null}
          {data?.count === 0 && <p role="status">No history events recorded.</p>}
          {!!data?.results.length && (
            <ol className="history-events" aria-label="Student history events" start={(page - 1) * pageSize + 1}>
              {data.results.map(event => <EventCard key={event.id} event={event} />)}
            </ol>
          )}
          <nav className="pagination" aria-label="History pagination">
            <button className="secondary" aria-disabled={!data?.previous}
              onClick={() => { if (data?.previous) setPage(page - 1); }}>Previous page</button>
            <span role="status">{data && data.count > 0 ? `Page ${page} of ${Math.ceil(data.count / pageSize)}` : ""}</span>
            <button className="secondary" aria-disabled={!data?.next}
              onClick={() => { if (data?.next) setPage(page + 1); }}>Next page</button>
          </nav>
        </div>
      )}
    </>
  );
}
