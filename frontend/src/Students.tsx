import { useEffect, useState, type FormEvent, type MouseEvent, type RefObject } from "react";
import { ApiError, type InstitutionScope } from "./session";
import { StudentEdit, type EditableStudent } from "./StudentEdit";
import type { DraftState } from "./StudentCreate";
import { EmergencyContacts, type Contact } from "./EmergencyContacts";
import { StudentLifecycle } from "./StudentLifecycle";
import { StudentRestore } from "./StudentRestore";
import { StudentDeletion } from "./StudentDeletion";
import { DeletedStudents } from "./DeletedStudents";
import { StudentHistory } from "./StudentHistory";
import { StudentFieldSettings } from "./StudentFieldSettings";
import type { CustomValue } from "./CustomStudentFields";
import { useStudentRequest } from "./studentRequest";

export const studentsPath = "/app/students";
export const newStudentPath = studentsPath + "/new";
const studentsApi = "/api/v1/students/";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function studentRoute(path: string): { id?: string; create?: true; deleted?: true; fields?: true; edit?: boolean; history?: boolean } | undefined {
  if (path === studentsPath || path === studentsPath + "/") return {};
  if (path === newStudentPath || path === newStudentPath + "/") return { create: true };
  if (path === studentsPath + "/fields" || path === studentsPath + "/fields/") return { fields: true };
  if (path === studentsPath + "/deleted" || path === studentsPath + "/deleted/") return { deleted: true };
  const match = /^\/app\/students\/([^/]+)(?:\/(edit|history))?\/?$/.exec(path);
  if (!match) return undefined;
  const id = match[1];
  return { id: uuid.test(id) ? id.toLowerCase() : id, edit: match[2] === "edit", history: match[2] === "history" };
}

type StudentRow = {
  id: string;
  student_number: string;
  legal_first_name?: string;
  legal_middle_names?: string;
  legal_last_name?: string;
  status?: string;
};

type StudentDetail = StudentRow & EditableStudent & { emergency_contacts?: Contact[]; custom_field_values?: CustomValue[] };

type StudentPage = {
  count: number;
  next: string | null;
  previous: string | null;
  results: StudentRow[];
};

const statusLabels: Record<string, string> = { active: "Active", completed: "Completed", withdrawn: "Withdrawn" };

function studentName(student: StudentRow) {
  return [student.legal_first_name, student.legal_middle_names, student.legal_last_name]
    .filter(Boolean).join(" ") || student.student_number;
}

type ScreenProps = {
  scope: InstitutionScope;
  institution: string;
  heading: RefObject<HTMLHeadingElement | null>;
  follow: (event: MouseEvent<HTMLAnchorElement>, href: string) => void;
};

type EditingProps = {
  canCreate: boolean;
  editing?: boolean;
  draft: RefObject<DraftState>;
  onSaved: (student: EditableStudent, scope: InstitutionScope) => void;
};

export function Students({ studentId, history, ...props }: ScreenProps & EditingProps & {
  studentId?: string;
  history?: boolean;
  deleted?: boolean;
  fields?: boolean;
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState({ query: "", page: 1, pageSize: 25, includeArchived: false, status: "" });
  const [view, setView] = useState<"table" | "card">("table");

  useEffect(() => {
    const query = search.trim();
    if (query === filter.query) return;
    const timer = window.setTimeout(() => setFilter(current => ({ ...current, query, page: 1 })), 300);
    return () => window.clearTimeout(timer);
  }, [search, filter.query]);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFilter({ ...filter, query: search.trim(), page: 1 });
  }

  if (props.deleted) return props.canCreate ? <DeletedStudents scope={props.scope} follow={props.follow} /> :
    <p role="alert">You do not have permission to view deleted students.</p>;
  if (props.fields) return props.canCreate ? <StudentFieldSettings scope={props.scope} draft={props.draft} /> :
    <p role="alert">You do not have permission to configure student fields.</p>;
  if (studentId && history) {
    return <StudentHistory key={studentId} {...props} studentId={uuid.test(studentId) ? studentId : undefined}
      detailPath={uuid.test(studentId) ? `${studentsPath}/${studentId}` : studentsPath} />;
  }
  if (studentId) return <Detail key={`${studentId}:${props.editing}`} {...props} studentId={studentId} />;

  return (
    <div className="records-workspace">
      <div className="students-title records-heading">
        <div className="records-heading-copy">
          <h1 ref={props.heading} tabIndex={-1}>Students</h1>
          <p className="records-institution">{props.institution}</p>
          <p className="records-introduction">Find, check and manage student records from a single place.</p>
        </div>
        {props.canCreate && <a href={newStudentPath} onClick={(event) => props.follow(event, newStudentPath)}>New student</a>}
      </div>
      {props.canCreate && <div className="records-archive-controls">
        <a href={studentsPath + "/deleted"} onClick={event => props.follow(event, studentsPath + "/deleted")}>Deleted students</a>
        <label className="contact-primary">
          <input type="checkbox" checked={filter.includeArchived} onChange={event =>
            setFilter({ ...filter, includeArchived: event.target.checked, page: 1 })} />
          Include archived students
        </label>
      </div>}
      <div className="records-controls">
        <form className="student-search" onSubmit={submitSearch} role="search" aria-label="Students">
        <label htmlFor="student-search">Search students</label>
        <div>
          <input id="student-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
          <button type="submit">Search</button>
        </div>
        </form>
        <div className="records-filter">
      <label htmlFor="student-status">Student status</label>
      <select id="student-status" value={filter.status} onChange={event =>
        setFilter({ ...filter, status: event.target.value, page: 1 })}>
        <option value="">All statuses</option>
        <option value="active">Active</option>
        <option value="completed">Completed</option>
        <option value="withdrawn">Withdrawn</option>
      </select>
        </div>
      <div className="view-switch" aria-label="Student display">
        <button type="button" aria-pressed={view === "table"} onClick={() => setView("table")}>Table view</button>
        <button type="button" aria-pressed={view === "card"} onClick={() => setView("card")}>Card view</button>
      </div>
      <div className="records-filter records-page-size">
      <label htmlFor="students-per-page">Students per page</label>
      <select id="students-per-page" value={filter.pageSize} onChange={event =>
        setFilter({ ...filter, pageSize: Number(event.target.value), page: 1 })}>
        <option value={25}>25</option>
        <option value={50}>50</option>
      </select>
      </div>
      </div>
      <StudentResults scope={props.scope} follow={props.follow} canEditFields={props.canCreate} filter={filter} view={view} pending={search.trim() !== filter.query}
        changePage={(page) => setFilter({ ...filter, page })} />
    </div>
  );
}

function StudentResults({ scope, follow, filter, changePage, view, pending, canEditFields }: Pick<ScreenProps, "scope" | "follow"> & {
  canEditFields: boolean;
  filter: { query: string; page: number; pageSize: number; includeArchived: boolean; status: string };
  view: "table" | "card";
  pending: boolean;
  changePage: (page: number) => void;
}) {
  const params = new URLSearchParams({ page: String(filter.page), page_size: String(filter.pageSize) });
  if (filter.query) params.set("q", filter.query);
  if (filter.status) params.set("status", filter.status);
  if (filter.includeArchived) params.set("include_archived", "true");
  const { result, retry } = useStudentRequest<StudentPage>(scope, pending ? null : studentsApi + "?" + params);
  const data = result?.data;
  const pageMissing = filter.page > 1 && result?.error instanceof ApiError && result.error.status === 404;
  const searchTooLong = result?.error instanceof ApiError && result.error.status === 400 &&
    (result.error.body as { q?: unknown } | undefined)?.q === "Search is too long.";
  const previous = !!data?.previous;
  const next = !!data?.next;
  return (
    <section className="student-results" aria-label="Student search results">
      <div className="student-results-header">
      <div role="status">
        {!result ? "Loading students…" : data && (
          data.count === 0
            ? filter.status ? "No students match your filters." : filter.query ? "No students match your search." : "No students to display for this institution."
            : `${data.count} ${data.count === 1 ? "student" : "students"} found.`
        )}
      </div>
      {canEditFields && <a className="edit-fields-link" href={studentsPath + "/fields"}
        onClick={event => follow(event, studentsPath + "/fields")}>Edit fields</a>}
      </div>
      {result && !data && (
        <>
          <p role="alert">{searchTooLong ? "Search is too long. Use at most 512 characters and 32 words." :
            pageMissing ? "This page is no longer available." : "Could not load students. Try again."}</p>
          {!searchTooLong && <button onClick={() => pageMissing ? changePage(1) : retry()}>
            {pageMissing ? "Go to first page" : "Retry"}
          </button>}
        </>
      )}
      {!!data?.results.length && view === "table" && (
        <table aria-label="Students">
          <thead><tr>
            <th scope="col">Student name</th>
            <th scope="col">Student number</th>
            <th scope="col">Status</th>
            <th scope="col">Action</th>
          </tr></thead>
          <tbody>{data.results.map((student) => {
            const href = `${studentsPath}/${encodeURIComponent(student.id)}`;
            return (
              <tr key={student.id}>
                <th scope="row"><a href={href} onClick={(event) => follow(event, href)}>{studentName(student)}</a></th>
                <td>{student.student_number}</td>
                <td><span className={`student-status status-${student.status ?? "unknown"}`}>{student.status ? statusLabels[student.status] : ""}</span></td>
                <td><a href={href} aria-label={`View record for ${studentName(student)}`} onClick={event => follow(event, href)}>View record</a></td>
              </tr>
            );
          })}</tbody>
        </table>
      )}
      {!!data?.results.length && view === "card" && <ul className="student-cards" aria-label="Student cards">
        {data.results.map(student => {
          const href = `${studentsPath}/${encodeURIComponent(student.id)}`;
          return <li key={student.id}><h2><a href={href} onClick={event => follow(event, href)}>{studentName(student)}</a></h2>
            <p>Student number: {student.student_number}</p>
            <p><span className={`student-status status-${student.status ?? "unknown"}`}>{student.status ? statusLabels[student.status] : ""}</span></p>
            <a href={href} aria-label={`View record for ${studentName(student)}`} onClick={event => follow(event, href)}>View record</a>
          </li>;
        })}
      </ul>}
      <nav className="pagination" aria-label="Student pagination">
        <button className="secondary" aria-disabled={!previous} onClick={() => previous && changePage(filter.page - 1)}>
          Previous page
        </button>
        <span className="pagination-indicator">{data && data.count > 0 && <>Page {filter.page} of {Math.ceil(data.count / filter.pageSize)}</>}</span>
        <button className="secondary" aria-disabled={!next} onClick={() => next && changePage(filter.page + 1)}>
          Next page
        </button>
      </nav>
    </section>
  );
}

function Detail({ scope, institution, heading, follow, studentId, canCreate, editing, draft, onSaved }:
  ScreenProps & EditingProps & { studentId: string }) {
  const validId = uuid.test(studentId);
  const [lifecycleLocked, setLifecycleLocked] = useState(false);
  const [notice, setNotice] = useState<string>();
  const [deleted, setDeleted] = useState(false);
  const { result, retry } = useStudentRequest<StudentDetail>(scope, validId ? studentsApi + studentId + "/" : null);
  const student = result?.data;
  const missing = !validId || (result?.error instanceof ApiError && result.error.status === 404);
  const detailPath = `${studentsPath}/${studentId}`;
  const canEdit = !!student && canCreate && !student.archived_at && Number.isInteger(student.version);
  if (deleted) return <><h1 ref={heading} tabIndex={-1}>Student deleted</h1>
    <p role="status">The student record was deleted. Authorised staff can restore it for 48 hours.</p>
    <a href={studentsPath} onClick={event => follow(event, studentsPath)}>Back to students</a></>;
  if (student && editing && canEdit) {
    return <StudentEdit student={student} scope={scope} institution={institution} heading={heading}
      draft={draft} detailPath={detailPath} follow={follow} onSaved={onSaved} />;
  }
  const fields = student && [
    ["Legal first name", "legal_first_name"], ["Legal middle names", "legal_middle_names"],
    ["Legal last name", "legal_last_name"], ["Student number", "student_number"],
    ["Version", "version"], ["Date of birth", "date_of_birth"], ["Gender", "gender"],
    ["Nationality", "nationality"], ["Email address", "email"], ["Phone number", "phone"],
    ["Address line 1", "address_line_1"], ["Address line 2", "address_line_2"],
    ["Town or city", "city"], ["Region", "region"], ["Postcode", "postcode"], ["Country", "country"],
  ] as const;
  return (
    <div className="profile-workspace">
      <a className="back-link" href={studentsPath} onClick={(event) => follow(event, studentsPath)}>Back to students</a>
      <p className="profile-eyebrow">Student profile · {institution}</p>
      <div className="students-title">
        <h1 ref={heading} tabIndex={-1}>{student ? studentName(student) : "Student record"}</h1>
        <div className="create-actions">
          {canEdit && !lifecycleLocked && <a href={detailPath + "/edit"} onClick={(event) => follow(event, detailPath + "/edit")}>Edit student</a>}
        </div>
      </div>
      <p className="profile-intro">Review this student record, contacts and record actions.</p>
      {student && editing && !canEdit && !student.archived_at &&
        <p role="status">You do not have permission to edit this student.</p>}
      {!result && !missing && <p role="status">Loading student record…</p>}
      {(missing || result) && !student && (
        <>
          <p role="alert">{missing ? "This student record is unavailable." : "Could not load the student record. Try again."}</p>
          {!missing && <button onClick={retry}>Retry</button>}
        </>
      )}
      {student?.archived_at && <p>Archived record</p>}
      {student && notice && <p role="status">{notice}</p>}
      {student && <div className="profile-identity"><strong>{studentName(student)}</strong><span>{student.student_number}</span>
        {student.status && <span className={`student-status status-${student.status}`}>{statusLabels[student.status] ?? student.status}</span>}</div>}
      {fields && <div className="profile-layout"><section className="profile-panel profile-information" aria-labelledby="student-information-heading">
        <h2 id="student-information-heading">Student information</h2><dl className="student-detail">
          {fields.filter(([, key]) => key in student!).map(([label, key]) => (
            <div key={label}><dt>{label}</dt><dd>{student![key] || "Not provided"}</dd></div>
          ))}
        </dl>
        {student?.custom_field_values?.some(field => field.active) && <section aria-labelledby="custom-values-heading">
          <h2 id="custom-values-heading">Custom fields</h2><dl className="student-detail">
            {student.custom_field_values.filter(field => field.active).map(field => <div key={field.id}>
              <dt>{field.name}</dt><dd>{typeof field.value === "boolean" ? (field.value ? "Yes" : "No") : field.value || "Not provided"}</dd>
            </div>)}
          </dl></section>}
        {student?.custom_field_values?.some(field => !field.active) && <section aria-labelledby="inactive-values-heading">
          <h2 id="inactive-values-heading">Inactive fields</h2><dl className="student-detail">
            {student.custom_field_values.filter(field => !field.active).map(field => <div key={field.id}>
              <dt>{field.name}</dt><dd>{typeof field.value === "boolean" ? (field.value ? "Yes" : "No") : field.value || "Not provided"}</dd>
            </div>)}
          </dl></section>}
        </section>
        <div className="profile-side"><div inert={lifecycleLocked}>
          <EmergencyContacts scope={scope} studentId={student!.id}
            initialContacts={student!.emergency_contacts ?? []} canManage={canCreate && !student!.archived_at} draft={draft} />
        </div>
        {canCreate && !lifecycleLocked && <section className="profile-panel" aria-labelledby="record-activity-heading">
          <h2 id="record-activity-heading">Record activity</h2>
          <p>Change history is available to authorised school writers.</p>
          <a href={detailPath + "/history"} onClick={(event) => follow(event, detailPath + "/history")}>History</a>
        </section>}</div></div>}
      {student && canEdit && (student.status === "active" || student.status === "completed" || student.status === "withdrawn") &&
        <StudentLifecycle scope={scope} studentId={student.id} status={student.status} version={student.version} draft={draft}
          onLock={locked => {
            if (locked) setNotice(undefined);
            setLifecycleLocked(locked);
          }} onReload={message => {
            setNotice(message);
            setLifecycleLocked(false);
            retry();
          }} />}
      {student && student.archived_at && canCreate && Number.isInteger(student.version) &&
        <StudentRestore scope={scope} studentId={student.id} version={student.version} draft={draft}
          onLock={locked => {
            if (locked) setNotice(undefined);
            setLifecycleLocked(locked);
          }} onReload={message => {
            setNotice(message);
            setLifecycleLocked(false);
            retry();
          }} />}
      {student && canCreate && Number.isInteger(student.version) &&
        <StudentDeletion scope={scope} studentId={student.id} version={student.version} draft={draft}
          onLock={setLifecycleLocked} onDeleted={() => setDeleted(true)} onReload={() => {
            setLifecycleLocked(false);
            retry();
          }} />}
    </div>
  );
}
