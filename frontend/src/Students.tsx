import { useEffect, useMemo, useState, type FormEvent, type MouseEvent, type RefObject } from "react";
import { ApiError, type InstitutionScope } from "./session";

export const studentsPath = "/app/students";
export const newStudentPath = studentsPath + "/new";
const studentsApi = "/api/v1/students/";
const pageSize = 25;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function studentRoute(path: string): { id?: string; create?: true } | undefined {
  if (path === studentsPath || path === studentsPath + "/") return {};
  if (path === newStudentPath || path === newStudentPath + "/") return { create: true };
  const match = /^\/app\/students\/([^/]+)\/?$/.exec(path);
  return match ? { id: match[1] } : undefined;
}

type StudentRow = {
  id: string;
  student_number: string;
  legal_first_name?: string;
  legal_middle_names?: string;
  legal_last_name?: string;
  status?: string;
};

type StudentDetail = StudentRow & Partial<Record<
  "date_of_birth" | "gender" | "nationality" | "email" | "phone" | "address_line_1" |
  "address_line_2" | "city" | "region" | "postcode" | "country" | "archived_at", string | null
>>;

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

export function Students({ studentId, canCreate, ...props }: ScreenProps & { studentId?: string; canCreate: boolean }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState({ query: "", page: 1 });

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFilter({ query: search.trim(), page: 1 });
  }

  if (studentId) return <Detail {...props} studentId={studentId} />;

  return (
    <>
      <div className="students-title">
        <h1 ref={props.heading} tabIndex={-1}>Students</h1>
        {canCreate && <a href={newStudentPath} onClick={(event) => props.follow(event, newStudentPath)}>New student</a>}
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

function Detail({ scope, institution, heading, follow, studentId }: ScreenProps & { studentId: string }) {
  const validId = uuid.test(studentId);
  const { result, retry } = useStudentRequest<StudentDetail>(scope, validId ? studentsApi + studentId + "/" : null);
  const student = result?.data;
  const missing = !validId || (result?.error instanceof ApiError && result.error.status === 404);
  const fields = student && [
    ["Student number", student.student_number],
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
      <h1 ref={heading} tabIndex={-1}>{student ? studentName(student) : "Student record"}</h1>
      <p>{institution}</p>
      {!result && !missing && <p role="status">Loading student record…</p>}
      {(missing || result) && !student && (
        <>
          <p role="alert">{missing ? "This student record is unavailable." : "Could not load the student record. Try again."}</p>
          {!missing && <button onClick={retry}>Retry</button>}
        </>
      )}
      {student?.archived_at && <p>Archived record</p>}
      {fields && (
        <dl className="student-detail">
          {fields.filter(([, value]) => Boolean(value)).map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
          ))}
        </dl>
      )}
    </>
  );
}
