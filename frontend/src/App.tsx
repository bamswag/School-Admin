import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { ApiError, InstitutionScope, schoolsFor, sessionRequest, type Session } from "./session";
import { Students, studentsPath, studentRoute } from "./Students";
import { StudentCreate, type CreatedStudent, type DraftState } from "./StudentCreate";
import { Dashboard } from "./Dashboard";
import type { EditableStudent } from "./StudentEdit";
import sraLogo from "../images/sra-logo.png";
import "./index.css";

const dashboardPath = "/app/dashboard";
const loginPath = "/login";
const connectionError = "Check your connection and try again.";
const loginErrors: Record<number, string> = {
  400: "Check your email address and password.",
  401: "Invalid email or password.",
  403: "Sign-in could not be verified. Please try again.",
  429: "Too many failed login attempts. Wait a few minutes and try again.",
};

type View =
  | { page: "loading"; message: string }
  | { page: "retry"; action: "session" | "logout"; message: string; preferred?: string }
  | { page: "login"; message?: string }
  | { page: "workspace"; schools: ReturnType<typeof schoolsFor>; selected?: string; message?: string; denied: boolean };

export default function App() {
  const [view, setView] = useState<View>({ page: "loading", message: "Checking your session…" });
  const [signingIn, setSigningIn] = useState(false);
  const operation = useRef<AbortController | null>(null);
  const scope = useRef<InstitutionScope | null>(null);
  const scopeVersion = useRef(0);
  const selected = useRef<string | undefined>(undefined);
  const userId = useRef<string | undefined>(undefined);
  const signingOut = useRef(false);
  const idleTimer = useRef<number | undefined>(undefined);
  const heading = useRef<HTMLHeadingElement>(null);
  const [path, setPath] = useState(window.location.pathname);
  const activePath = useRef(path);
  const requestedPath = useRef(dashboardPath);
  const draft = useRef<DraftState>("empty");
  const [receipt, setReceipt] = useState<{ student: CreatedStudent; scope: InstitutionScope; version?: number }>();

  function replacePath(path: string) {
    if (window.location.pathname !== path) window.history.replaceState(null, "", path);
    activePath.current = path;
    setPath(path);
  }

  function clearWorkspace() {
    scope.current?.clear();
    scope.current = null;
    draft.current = "empty";
    setReceipt(undefined);
    window.clearTimeout(idleTimer.current);
  }

  function canDiscardDraft() {
    if (draft.current === "empty") return true;
    return window.confirm(draft.current === "saving"
      ? "Leave this form? The save may already have reached this institution."
      : "Discard your unsaved student details?");
  }

  function scheduleSessionCheck() {
    window.clearTimeout(idleTimer.current);
    // Check at the idle boundary, not on a short polling interval that extends the session.
    idleTimer.current = window.setTimeout(() => void refresh(), 3_601_000);
  }

  function showSession(session: Session, preferred?: string, previous?: string, denied = false) {
    const sameUser = userId.current === session.user?.id;
    userId.current = session.authenticated ? session.user?.id : undefined;
    if (!session.authenticated) {
      selected.current = undefined;
      const currentPath = window.location.pathname;
      if (previous) requestedPath.current = dashboardPath;
      else if (studentRoute(currentPath)) requestedPath.current = currentPath;
      replacePath(loginPath);
      setView({ page: "login", message: previous ? "Your session expired. Sign in again." : undefined });
      return;
    }

    const schools = schoolsFor(session);
    const code = schools.find(({ organisation }) => sameUser && organisation.code === preferred)
      ?.organisation.code ?? schools[0]?.organisation.code;
    const revoked = sameUser && preferred && !schools.some(({ organisation }) => organisation.code === preferred);
    selected.current = code;
    if (code) {
      scope.current = new InstitutionScope(code, () => refresh(code, true), scheduleSessionCheck);
      scopeVersion.current++;
    }
    scheduleSessionCheck();
    const currentPath = window.location.pathname;
    const target = currentPath === loginPath ? requestedPath.current : currentPath;
    requestedPath.current = dashboardPath;
    const route = studentRoute(target);
    replacePath(code && route ? (revoked || (!sameUser && previous) ? studentsPath : target) : dashboardPath);
    setView({
      page: "workspace", schools, selected: code,
      denied: denied && !revoked && sameUser,
      message: revoked ? "Your institution access changed." :
        denied ? "You do not have permission for that action." : undefined,
    });
  }

  async function refresh(preferred = selected.current, denied = false) {
    if (operation.current || signingOut.current) return;
    const controller = new AbortController();
    operation.current = controller;
    const previous = userId.current;
    clearWorkspace();
    setView({ page: "loading", message: "Checking your session…" });
    try {
      const session = await sessionRequest("session", controller.signal);
      if (!controller.signal.aborted) showSession(session, preferred, previous, denied);
    } catch {
      if (!controller.signal.aborted) setView({
        page: "retry", action: "session", preferred, message: `Could not check your session. ${connectionError}`,
      });
    } finally {
      if (operation.current === controller) operation.current = null;
    }
  }

  useEffect(() => {
    const restore = (event: PageTransitionEvent) => { if (event.persisted) void refresh(); };
    const navigate = () => {
      if (draft.current !== "empty" && window.location.pathname === activePath.current) return;
      if (!canDiscardDraft()) {
        window.history.pushState(null, "", activePath.current);
        return;
      }
      void refresh();
    };
    void refresh();
    window.addEventListener("pageshow", restore);
    window.addEventListener("popstate", navigate);
    return () => {
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("popstate", navigate);
      operation.current?.abort();
      operation.current = null;
      clearWorkspace();
    };
  }, []);

  useEffect(() => {
    if (view.page !== "loading") heading.current?.focus();
  }, [view.page, view.page === "workspace" ? view.selected : undefined, path]);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (operation.current) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const controller = new AbortController();
    operation.current = controller;
    setSigningIn(true);
    setView({ page: "login" });
    try {
      const session = await sessionRequest("login", controller.signal, {
        email: String(values.get("email")).trim(), password: String(values.get("password")),
      });
      if (!controller.signal.aborted) {
        form.reset();
        showSession(session);
      }
    } catch (error) {
      if (controller.signal.aborted) return;
      let message = error instanceof ApiError
        ? loginErrors[error.status] ?? `Sign-in is unavailable. ${connectionError}`
        : `Could not sign in. ${connectionError}`;
      if (error instanceof ApiError && error.status === 403) {
        try {
          await sessionRequest("session", controller.signal);
        } catch {
          message = `Could not verify sign-in. ${connectionError}`;
        }
      }
      if (!controller.signal.aborted) setView({ page: "login", message });
    } finally {
      if (operation.current === controller) {
        operation.current = null;
        setSigningIn(false);
      }
    }
  }

  async function logout(retry = false) {
    if (operation.current) return;
    const controller = new AbortController();
    operation.current = controller;
    signingOut.current = true;
    clearWorkspace();
    selected.current = undefined;
    userId.current = undefined;
    requestedPath.current = dashboardPath;
    setView({ page: "loading", message: "Signing out…" });
    try {
      if (retry) await sessionRequest("session", controller.signal);
      const session = await sessionRequest("logout", controller.signal);
      if (!controller.signal.aborted) {
        signingOut.current = false;
        replacePath(loginPath);
        showSession(session);
      }
    } catch {
      if (!controller.signal.aborted) setView({
        page: "retry", action: "logout", message: `Could not confirm sign-out. ${connectionError}`,
      });
    } finally {
      if (operation.current === controller) operation.current = null;
    }
  }

  function switchInstitution(code: string) {
    if (view.page !== "workspace" || code === selected.current ||
      !view.schools.some(({ organisation }) => organisation.code === code)) return;
    if (!canDiscardDraft()) return;
    if (studentRoute(path)?.id) replacePath(studentsPath);
    void refresh(code);
  }

  function follow(event: MouseEvent<HTMLAnchorElement>, href: string) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (activePath.current !== href && !canDiscardDraft()) return;
    if (activePath.current !== href) {
      draft.current = "empty";
      setReceipt(undefined);
    }
    if (window.location.pathname !== href) window.history.pushState(null, "", href);
    activePath.current = href;
    setPath(href);
    if (href === dashboardPath) void refresh();
  }

  const current = view.page === "workspace"
    ? view.schools.find(({ organisation }) => organisation.code === view.selected)
    : undefined;
  const route = studentRoute(path);
  const canCreate = current?.role === "institution_admin" || current?.role === "admin_staff";
  const currentScope = scope.current;
  const workspaceKey = scopeVersion.current;

  function onCreated(student: CreatedStudent, origin: InstitutionScope) {
    if (scope.current !== origin || origin.signal.aborted || !studentRoute(activePath.current)?.create) return;
    draft.current = "empty";
    setReceipt({ student, scope: origin });
    replacePath(`${studentsPath}/${encodeURIComponent(student.id)}`);
  }

  function onSaved(student: EditableStudent, origin: InstitutionScope) {
    const active = studentRoute(activePath.current);
    if (scope.current !== origin || origin.signal.aborted || !active?.edit || active.id !== student.id) return;
    draft.current = "empty";
    setReceipt({ student, scope: origin, version: student.version });
    replacePath(`${studentsPath}/${encodeURIComponent(student.id)}`);
  }

  return (
    <div className={view.page === "workspace" && current && (!route || (!route.create && !route.deleted && !route.history)) ? "records-shell" : undefined}>
      <a className="skip-link" href="#main">Skip to main content</a>
      <header className="masthead">
        <div className="masthead-inner">
          <div>
            {view.page === "workspace" && current?.organisation.code === "SRA" && (!route || (!route.create && !route.deleted && !route.history)) &&
              <img className="records-logo" src={sraLogo} alt="Scottish Racing Academy" />}
            <p className="brand">Horseracing Student Records</p>
            <p className="notice">Synthetic data only — not production ready</p>
          </div>
          {view.page === "workspace" && (
            <button className="secondary" onClick={() => void logout()}>Sign out</button>
          )}
        </div>
      </header>
      {view.page === "workspace" && current && (
        <div className="workspace-bar">
          <nav aria-label="Institution navigation">
            <a href={dashboardPath} aria-current={route ? undefined : "page"}
              onClick={(event) => follow(event, dashboardPath)}>Dashboard</a>
            <a href={studentsPath} aria-current={route ? (route.id || route.create ? "location" : "page") : undefined}
              onClick={(event) => follow(event, studentsPath)}>Students</a>
          </nav>
          <div className="switcher">
            <label htmlFor="institution">Institution</label>
            <select id="institution" value={view.selected} onChange={(event) => switchInstitution(event.target.value)}>
              {view.schools.map(({ organisation }) => (
                <option key={organisation.id} value={organisation.code}>{organisation.name}</option>
              ))}
            </select>
          </div>
        </div>
      )}
      <main id="main" tabIndex={-1} className={view.page === "workspace" ? "workspace" : "auth-panel"}>
        {view.page === "loading" && <p role="status">{view.message}</p>}
        {view.page === "retry" && (
          <>
            <h1 ref={heading} tabIndex={-1}>Connection problem</h1>
            <p role="alert">{view.message}</p>
            <button onClick={() => void (view.action === "logout" ? logout(true) : refresh(view.preferred))}>Retry</button>
          </>
        )}
        {view.page === "login" && (
          <>
            <h1 ref={heading} tabIndex={-1}>Sign in</h1>
            <p>Use your demo staff account.</p>
            <form onSubmit={login} aria-busy={signingIn}>
              <label htmlFor="email">Email address</label>
              <input id="email" name="email" type="email" autoComplete="username" required />
              <label htmlFor="password">Password</label>
              <input id="password" name="password" type="password" autoComplete="current-password" required />
              <button type="submit" disabled={signingIn}>Sign in</button>
            </form>
            {signingIn && <p role="status">Signing in…</p>}
            {view.message && <p className="feedback" role="alert">{view.message}</p>}
          </>
        )}
        {view.page === "workspace" && (
          <>
            {view.message && <p role="status">{view.message}</p>}
            {receipt && receipt.scope === currentScope && receipt.student.id === route?.id &&
              <p role="status">{receipt.version === undefined
                ? `Student ID ${receipt.student.student_number} assigned.`
                : `Changes saved. Version ${receipt.version}.`}</p>}
            {current && route && currentScope ? (
              view.denied ? (
                <>
                  <h1 ref={heading} tabIndex={-1}>{route.history ? "Student history" : "Students"}</h1>
                  <button onClick={() => void refresh()}>Retry</button>
                </>
              ) : route.create ? (
                canCreate ? (
                  <StudentCreate key={scopeVersion.current} scope={currentScope} institution={current.organisation.name}
                    heading={heading} draft={draft} follow={follow} onCreated={onCreated} />
                ) : (
                  <>
                    <h1 ref={heading} tabIndex={-1}>New student</h1>
                    <p role="alert">You do not have permission to create students for this institution.</p>
                    <a href={studentsPath} onClick={(event) => follow(event, studentsPath)}>Back to students</a>
                  </>
                )
              ) : (
                <Students key={workspaceKey} scope={currentScope} institution={current.organisation.name}
                  studentId={route.id} editing={route.edit} history={route.history} deleted={route.deleted} fields={route.fields} canCreate={canCreate} heading={heading} follow={follow}
                  draft={draft} onSaved={onSaved} />
              )
            ) : current && currentScope && !view.denied ? (
              <Dashboard key={workspaceKey} scope={currentScope} institution={current.organisation.name} heading={heading} follow={follow} />
            ) : (
              <>
                <h1 ref={heading} tabIndex={-1}>{current?.organisation.name ?? "No institution access"}</h1>
                {current ? <button onClick={() => void refresh()}>Retry</button> :
                  <p>Your account has no active institution membership. Contact your institution administrator if you need access.</p>}
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}
