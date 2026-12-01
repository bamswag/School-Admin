import { useEffect, useMemo, useState, type FormEvent, type MouseEvent, type RefObject } from "react";
import { ApiError, type InstitutionScope } from "./session";
import { StudentEdit, type EditableStudent } from "./StudentEdit";
import type { DraftState } from "./StudentCreate";
import { EmergencyContacts, type Contact } from "./EmergencyContacts";
import { StudentLifecycle } from "./StudentLifecycle";

export const studentsPath = "/app/students";
export const newStudentPath = studentsPath + "/new";
const studentsApi = "/api/v1/students/";
const pageSize = 25;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function studentRoute(path: string): { id?: string; create?: true; edit?: boolean } | undefined {
  if (path === studentsPath || path === studentsPath + "/") return {};
  if (path === newStudentPath || path === newStudentPath + "/") return { create: true };
  const match = /^\/app\/students\/([^/]+)(\/edit)?\/?$/.exec(path);
  if (!match) return undefined;
  const id = match[1];
  return { id: uuid.test(id) ? id.toLowerCase() : id, edit: !!match[2] };
}

type StudentRow = {
  id: string;
  student_number: string;
  legal_first_name?: string;
  legal_middle_names?: string;
  legal_last_name?: string;
  status?: string;
};

type StudentDetail = StudentRow & EditableStudent & { emergency_contacts?: Contact[] };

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

type Result<T> = { data: T; error?: never } | { data?: never; error: unknown };

function useStudentRequest<T>(scope: InstitutionScope, path: string | null) {
  const [attempt, setAttempt] = useState(0);
  const request = useMemo(() => ({ scope, path, attempt }), [scope, path, attempt]);
  const [completion, setCompletion] = useState<{ request: typeof request; result: Result<T> }>();

  useEffect(() => {
    const { scope, path } = request;
    if (!path) return;
    const controller = new AbortController();
    void scope.request<T>(path, { signal: controller.signal }).then(
      (data) => {
        if (!controller.signal.aborted && !scope.signal.aborted) {
          setCompletion({ request, result: { data } });
        }
      },
      (error: unknown) => {
        if (!controller.signal.aborted && !scope.signal.aborted) {
          setCompletion({ request, result: { error } });
        }
      },
    );
    return () => controller.abort();
  }, [request]);

  const result = completion?.request === request && !scope.signal.aborted ? completion.result : undefined;
  return { result, retry: () => setAttempt((attempt) => attempt + 1) };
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

export function Students({ studentId, ...props }: ScreenProps & EditingProps & { studentId?: string }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState({ query: "", page: 1 });

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFilter({ query: search.trim(), page: 1 });
  }

  if (studentId) return <Detail key={`${studentId}:${props.editing}`} {...props} studentId={studentId} />;

  return (
    <>
      <div className="students-title">
        <h1 ref={props.heading} tabIndex={-1}>Students</h1>
        {props.canCreate && <a href={newStudentPath} onClick={(event) => props.follow(event, newStudentPath)}>New student</a>}
      </div>
      <p>{props.institution}</p>
      <form className="student-search" onSubmit={submitSearch} role="search" aria-label="Students">
        <label htmlFor="student-search">Search students</label>
        <div>
          <input id="student-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
          <button type="submit">Search</button>
        </div>
      </form>
      <StudentResults scope={props.scope} follow={props.follow} filter={filter}
        changePage={(page) => setFilter({ ...filter, page })} />
    </>
  );
}

function StudentResults({ scope, follow, filter, changePage }: Pick<ScreenProps, "scope" | "follow"> & {
  filter: { query: string; page: number };
  changePage: (page: number) => void;
}) {
  const params = new URLSearchParams({ page: String(filter.page) });
  if (filter.query) params.set("q", filter.query);
  const { result, retry } = useStudentRequest<StudentPage>(scope, studentsApi + "?" + params);
  const data = result?.data;
  const pageMissing = filter.page > 1 && result?.error instanceof ApiError && result.error.status === 404;
  const previous = !!data?.previous;
  const next = !!data?.next;
  return (
    <section className="student-results" aria-label="Student search results">
      <div role="status">
        {!result ? "Loading students…" : data && (
          data.count === 0
            ? filter.query ? "No students match your search." : "No students to display for this institution."
            : `${data.count} ${data.count === 1 ? "student" : "students"} found.`
        )}
      </div>
      {result && !data && (
        <>
          <p role="alert">{pageMissing ? "This page is no longer available." : "Could not load students. Try again."}</p>
          <button onClick={() => pageMissing ? changePage(1) : retry()}>
            {pageMissing ? "Go to first page" : "Retry"}
          </button>
        </>
      )}
      {!!data?.results.length && (
        <table aria-label="Students">
          <thead><tr>
            <th scope="col">Student name</th>
            <th scope="col">Student number</th>
            <th scope="col">Status</th>
          </tr></thead>
          <tbody>{data.results.map((student) => {
            const href = `${studentsPath}/${encodeURIComponent(student.id)}`;
            return (
              <tr key={student.id}>
                <th scope="row"><a href={href} onClick={(event) => follow(event, href)}>{studentName(student)}</a></th>
                <td>{student.student_number}</td>
                <td>{student.status ? statusLabels[student.status] : ""}</td>
              </tr>
            );
          })}</tbody>
        </table>
      )}
      <nav className="pagination" aria-label="Student pagination">
        <button className="secondary" aria-disabled={!previous} onClick={() => previous && changePage(filter.page - 1)}>
          Previous page
        </button>
        {data && data.count > 0 && <span>Page {filter.page} of {Math.ceil(data.count / pageSize)}</span>}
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
  const { result, retry } = useStudentRequest<StudentDetail>(scope, validId ? studentsApi + studentId + "/" : null);
  const student = result?.data;
  const missing = !validId || (result?.error instanceof ApiError && result.error.status === 404);
  const detailPath = `${studentsPath}/${studentId}`;
  const canEdit = !!student && canCreate && !student.archived_at && Number.isInteger(student.version);
  if (student && editing && canEdit) {
    return <StudentEdit student={student} scope={scope} institution={institution} heading={heading}
      draft={draft} detailPath={detailPath} follow={follow} onSaved={onSaved} />;
  }
  const fields = student && [
    ["Student number", student.student_number],
    ["Version", student.version],
    ["Status", student.status && statusLabels[student.status]],
    ["Date of birth", student.date_of_birth],
    ["Gender", student.gender],
    ["Nationality", student.nationality],
    ["Email address", student.email],
    ["Phone number", student.phone],
    ["Address", [student.address_line_1, student.address_line_2, student.city, student.region,
      student.postcode, student.country].filter(Boolean).join(", ")],
  ];
  return (
    <>
      <a className="back-link" href={studentsPath} onClick={(event) => follow(event, studentsPath)}>Back to students</a>
      <div className="students-title">
        <h1 ref={heading} tabIndex={-1}>{student ? studentName(student) : "Student record"}</h1>
        {canEdit && !lifecycleLocked && <a href={detailPath + "/edit"} onClick={(event) => follow(event, detailPath + "/edit")}>Edit student</a>}
      </div>
      <p>{institution}</p>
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
      {fields && (
        <dl className="student-detail">
          {fields.filter(([, value]) => Boolean(value)).map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
          ))}
        </dl>
      )}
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
      {student && <div inert={lifecycleLocked}>
        <EmergencyContacts scope={scope} studentId={student.id}
          initialContacts={student.emergency_contacts ?? []} canManage={canCreate && !student.archived_at} draft={draft} />
      </div>}
    </>
  );
}
