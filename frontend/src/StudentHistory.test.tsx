import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import App from "./App";

const id = "abcdef00-0000-4000-8000-000000000001";
const detail = `/app/students/${id}`;
const history = detail + "/history";
const api = `/api/v1/students/${id}/history/?include_values=true&page=`;
const student = {
  id, student_number: "BRS-0001", legal_first_name: "Avery", legal_last_name: "Example",
  status: "active", version: 2, emergency_contacts: [],
};
const session = (role = "admin_staff") => Response.json({
  authenticated: true, user: { id: "staff", email: "staff@example.invalid" },
  memberships: ["BRS", "SRA"].map(code => ({
    role, organisation: { id: code, code, name: code + " Demo School", type: "institution" },
  })),
});
const fetchMock = vi.fn<typeof fetch>();
const change = {
  id: "change", actor_email: "staff@example.invalid", occurred_at: "2026-01-02T16:00:00Z",
  event_type: "student.updated", changed_fields: ["email", "gender"],
  values_available: true, subject: { type: "student", id }, student_version: 2,
  changes: { email: { before: "", after: "new@example.invalid" }, gender: { before: null, after: "Synthetic" } },
};
const legacy = {
  ...change, id: "legacy", event_type: "student.created", changed_fields: ["legal_first_name"],
  values_available: false, subject: null, student_version: null, changes: null,
};
const page = (results: unknown[], more: Record<string, unknown> = {}) =>
  Response.json({ results, count: results.length, next: null, previous: null, ...more });

beforeEach(() => {
  window.history.replaceState(null, "", detail);
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it.each(["admin_staff", "institution_admin"])("offers History to %s on student detail", async role => {
  fetchMock.mockResolvedValueOnce(session(role)).mockResolvedValueOnce(Response.json(student));
  render(<App />);
  const history = await screen.findByRole("link", { name: "History" });
  expect(history.getAttribute("href")).toBe(detail + "/history");
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it("does not expose history to a reader, including on a direct link", async () => {
  fetchMock.mockResolvedValueOnce(session("read_only")).mockResolvedValueOnce(Response.json(student));
  const app = render(<App />);
  await screen.findByRole("heading", { name: "Avery Example" });
  expect(screen.queryByRole("link", { name: "History" })).toBeNull();
  app.unmount();
  fetchMock.mockClear().mockResolvedValueOnce(session("read_only"));
  window.history.replaceState(null, "", detail + "/history");
  render(<App />);
  await screen.findByText("You do not have permission to view student history.");
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it("opens scoped history, shows recorded blanks and legacy gaps, and pages without following response URLs", async () => {
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(Response.json(student))
    .mockResolvedValueOnce(page([change, legacy], { count: 26, next: "https://ignored.invalid/" }))
    .mockResolvedValueOnce(page([], { count: 26, previous: "?page=1" }));
  render(<App />);
  fireEvent.click(await screen.findByRole("link", { name: "History" }));
  await screen.findByText("new@example.invalid");
  expect(window.location.pathname).toBe(history);
  expect(screen.getAllByText("staff@example.invalid")).toHaveLength(2);
  expect(screen.getByText("Blank (recorded)")).toBeTruthy();
  expect(screen.getByText("Not set")).toBeTruthy();
  expect(screen.getByText("Values unavailable")).toBeTruthy();
  expect(screen.getByText("Legal first name")).toBeTruthy();
  expect(screen.getByRole("columnheader", { name: "Before" })).toBeTruthy();
  expect(screen.getByRole("columnheader", { name: "After" })).toBeTruthy();
  expect(screen.getByText("Page 1 of 2")).toBeTruthy();
  expect(fetchMock.mock.calls[2][0]).toBe(api + "1");
  expect(new Headers(fetchMock.mock.calls[2][1]?.headers).get("X-Organisation-Code")).toBe("BRS");
  expect(fetchMock.mock.calls[2][1]?.cache).toBe("no-store");
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  await screen.findByText("Page 2 of 2");
  expect(fetchMock.mock.calls[3][0]).toBe(api + "2");
  expect(screen.queryByText("new@example.invalid")).toBeNull();
});

it("shows loading and an accessible retry for a temporary audit outage", async () => {
  let finish!: (value: Response) => void;
  window.history.replaceState(null, "", history);
  fetchMock.mockResolvedValueOnce(session()).mockReturnValueOnce(new Promise(resolve => { finish = resolve; }))
    .mockResolvedValueOnce(page([]));
  render(<App />);
  await screen.findByText("Loading student history…");
  await act(async () => { finish(Response.json({}, { status: 503 })); });
  await screen.findByText("Student history is temporarily unavailable.");
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  await screen.findByText("No history events recorded.");
});

it("discards a delayed history page on school switch", async () => {
  let finish!: (value: Response) => void;
  window.history.replaceState(null, "", history);
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(page([change], { count: 26, next: "?page=2" }))
    .mockReturnValueOnce(new Promise(resolve => { finish = resolve; }))
    .mockResolvedValueOnce(session()).mockResolvedValueOnce(page([]));
  render(<App />);
  await screen.findByText("new@example.invalid");
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  await screen.findByText("Loading student history…");
  expect(screen.queryByText("new@example.invalid")).toBeNull();
  fireEvent.change(screen.getByLabelText("Institution"), { target: { value: "SRA" } });
  await screen.findByText("No students to display for this institution.");
  await act(async () => { finish(page([change])); });
  expect(fetchMock.mock.calls[2][1]?.signal?.aborted).toBe(true);
  expect(screen.queryByText("new@example.invalid")).toBeNull();
  expect(window.location.pathname).toBe("/app/students");
});

it("clears already loaded values when the next page discovers an expired session", async () => {
  window.history.replaceState(null, "", history);
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(page([change], { count: 26, next: "?page=2" }))
    .mockResolvedValueOnce(new Response(null, { status: 403 }))
    .mockResolvedValueOnce(Response.json({ authenticated: false, user: null, memberships: [] }));
  render(<App />);
  await screen.findByText("new@example.invalid");
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  await screen.findByText("Your session expired. Sign in again.");
  expect(screen.queryByText("new@example.invalid")).toBeNull();
});

it("clears protected values on logout and makes no follow-up history request", async () => {
  window.history.replaceState(null, "", history);
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(page([change]))
    .mockResolvedValueOnce(Response.json({ authenticated: false, user: null, memberships: [] }));
  render(<App />);
  await screen.findByText("new@example.invalid");
  fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
  expect(screen.queryByText("new@example.invalid")).toBeNull();
  await screen.findByRole("heading", { name: "Sign in" });
  expect(fetchMock.mock.calls.filter(([path]) => String(path).startsWith(api))).toHaveLength(1);
});

it("clears history and returns to the list when the selected membership is revoked", async () => {
  window.history.replaceState(null, "", history);
  const refreshed = await session().json();
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(page([change], { count: 26, next: "?page=2" }))
    .mockResolvedValueOnce(new Response(null, { status: 403 }))
    .mockResolvedValueOnce(Response.json({ ...refreshed, memberships: [refreshed.memberships[1]] }))
    .mockResolvedValueOnce(page([]));
  render(<App />);
  await screen.findByText("new@example.invalid");
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  await screen.findByText("Your institution access changed.");
  expect(screen.queryByText("new@example.invalid")).toBeNull();
  expect(window.location.pathname).toBe("/app/students");
});

it("keeps values hidden in a back/forward snapshot while the session is rechecked", async () => {
  window.history.replaceState(null, "", history);
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(page([change]));
  render(<App />);
  const value = await screen.findByText("new@example.invalid");
  fireEvent(window, new Event("pagehide"));
  expect(value.closest("[hidden]")).not.toBeNull();
});
