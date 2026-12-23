import { useEffect, useState, type MouseEvent, type RefObject } from "react";
import type { InstitutionScope } from "./session";

type Counts = { total: number; active: number };
type Page = { count: number };

export function Dashboard({ scope, institution, heading, follow }: {
  scope: InstitutionScope;
  institution: string;
  heading: RefObject<HTMLHeadingElement | null>;
  follow: (event: MouseEvent<HTMLAnchorElement>, href: string) => void;
}) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ scope: InstitutionScope; attempt: number; counts?: Counts; error?: true }>();

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    void Promise.all([
      scope.request<Page>("/api/v1/students/?page=1&page_size=25", options),
      scope.request<Page>("/api/v1/students/?page=1&page_size=25&status=active", options),
    ]).then(([total, active]) => {
      if (controller.signal.aborted || scope.signal.aborted) return;
      if (!Number.isSafeInteger(total.count) || !Number.isSafeInteger(active.count) ||
          total.count < 0 || active.count < 0 || active.count > total.count) {
        setResult({ scope, attempt, error: true });
        return;
      }
      setResult({ scope, attempt, counts: { total: total.count, active: active.count } });
    }).catch(() => {
      if (!controller.signal.aborted && !scope.signal.aborted) setResult({ scope, attempt, error: true });
      controller.abort();
    });
    return () => controller.abort();
  }, [scope, attempt]);

  const current = !scope.signal.aborted && result?.scope === scope && result.attempt === attempt ? result : undefined;
  return <div className="dashboard-workspace">
    <h1 ref={heading} tabIndex={-1}>Overview</h1>
    <h2 className="dashboard-institution">{institution}</h2>
    <p>Student records for your institution.</p>
    <a href="/app/students" onClick={event => follow(event, "/app/students")}>Student records</a>
    {!current && <p role="status">Loading student counts…</p>}
    {current?.error && <div><p role="alert">Could not load student counts. Try again.</p>
      <button type="button" onClick={() => setAttempt(value => value + 1)}>Retry</button></div>}
    {current?.counts && <>
      {current.counts.total === 0 && <p role="status">No students to display for this institution.</p>}
      <div className="dashboard-cards">
        <section className="dashboard-card"><h2>Total students</h2><p>{current.counts.total}</p></section>
        <section className="dashboard-card"><h2>Active students</h2><p>{current.counts.active}</p></section>
      </div>
      <p className="dashboard-note">Counts are checked separately and may change as records are updated.</p>
    </>}
  </div>;
}
