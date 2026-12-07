import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import App from "./App";

const id = "abcdef00-0000-4000-8000-000000000001";
const student = { id, student_number: "BRS-0001", legal_first_name: "Avery", legal_last_name: "Example",
  status: "active", version: 3, archived_at: null, emergency_contacts: [] };
const session = (role = "admin_staff") => Response.json({ authenticated: true,
  user: { id: "staff", email: "staff@example.invalid" }, memberships: ["BRS", "SRA"].map(code =>
    ({ role, organisation: { id: code, code, name: code, type: "institution" } })),
});
const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
  window.history.replaceState(null, "", `/app/students/${id}`);
  document.cookie = "csrftoken=synthetic; Path=/";
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it("refreshes the recovery list when a displayed record reaches its deadline", async () => {
  window.history.replaceState(null, "", "/app/students/deleted");
  const removed = { ...student, deleted_at: new Date().toISOString(), restore_until: new Date(Date.now() + 500).toISOString() };
  fetchMock.mockResolvedValueOnce(session())
    .mockResolvedValueOnce(Response.json({ count: 1, next: null, previous: null, results: [removed] }))
    .mockResolvedValueOnce(Response.json({ count: 0, next: null, previous: null, results: [] }));
  render(<App />);
  await screen.findByRole("button", { name: "Restore Avery Example" });
  await waitFor(() => expect(screen.queryByText("Avery Example")).toBeNull(), { timeout: 2000 });
  await screen.findByText("No students are available to restore.");
  expect(fetchMock).toHaveBeenCalledTimes(3);
});

it("revalidates a deadline crossed while the page was backgrounded", async () => {
  window.history.replaceState(null, "", "/app/students/deleted");
  const start = Date.now();
  const clock = vi.spyOn(Date, "now").mockReturnValue(start);
  const removed = { ...student, restore_until: new Date(start + 60_000).toISOString() };
  fetchMock.mockResolvedValueOnce(session())
    .mockResolvedValueOnce(Response.json({ count: 1, next: null, previous: null, results: [removed] }))
    .mockResolvedValueOnce(Response.json({ count: 0, next: null, previous: null, results: [] }));
  render(<App />);
  const restore = await screen.findByRole("button", { name: "Restore Avery Example" });
  restore.focus();
  clock.mockReturnValue(start + 60_001);
  fireEvent.focus(window);
  await screen.findByText("No students are available to restore.");
  expect(screen.queryByText("Avery Example")).toBeNull();
  expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Deleted students" }));
  expect(fetchMock).toHaveBeenCalledTimes(3);
});

it("does not repeatedly refresh when the device clock is ahead of the server", async () => {
  window.history.replaceState(null, "", "/app/students/deleted");
  const removed = { ...student, restore_until: new Date(Date.now() - 1000).toISOString() };
  fetchMock.mockResolvedValueOnce(session())
    .mockResolvedValueOnce(Response.json({ count: 1, next: null, previous: null, results: [removed] }));
  render(<App />);
  await screen.findByText(/Some recovery deadlines have passed/);
  fireEvent.focus(window);
  fireEvent(document, new Event("visibilitychange"));
  expect(screen.queryByText("Avery Example")).toBeNull();
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it.each([null, "2026-01-01T12:00:00Z"])("requires confirmation and sends scoped version for archived=%s", async archived_at => {
  const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(Response.json({ ...student, archived_at }))
    .mockResolvedValueOnce(Response.json({ id, version: 4, deleted_at: "2026-01-01", restore_until: "2026-01-03" }));
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Delete student" }));
  expect(confirm).toHaveBeenCalledOnce();
  expect(fetchMock).toHaveBeenCalledTimes(2);
  fireEvent.click(screen.getByRole("button", { name: "Delete student" }));
  await screen.findByRole("heading", { name: "Student deleted" });
  const [url, init] = fetchMock.mock.calls[2];
  expect(url).toBe(`/api/v1/students/${id}/delete/`);
  expect(JSON.parse(String(init?.body))).toEqual({ version: 3 });
  expect(new Headers(init?.headers).get("X-Organisation-Code")).toBe("BRS");
  expect(new Headers(init?.headers).get("X-CSRFToken")).toBe("synthetic");
  expect(screen.queryByText("Avery Example")).toBeNull();
});

it("does not show deletion to read-only staff", async () => {
  fetchMock.mockResolvedValueOnce(session("read_only")).mockResolvedValueOnce(Response.json(student));
  render(<App />);
  await screen.findByRole("heading", { name: "Avery Example" });
  expect(screen.queryByRole("button", { name: "Delete student" })).toBeNull();
});

it("requires explicit reload after a stale deletion", async () => {
  vi.spyOn(window, "confirm").mockReturnValue(true);
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(Response.json(student))
    .mockResolvedValueOnce(Response.json({ detail: "stale" }, { status: 409 }))
    .mockResolvedValueOnce(Response.json({ ...student, version: 4 }));
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Delete student" }));
  await screen.findByText(/Reload the student record/);
  expect(fetchMock).toHaveBeenCalledTimes(3);
  fireEvent.click(screen.getByRole("button", { name: "Reload student record" }));
  await screen.findByRole("button", { name: "Delete student" });
  expect(fetchMock).toHaveBeenCalledTimes(4);
});

it("discards a delayed deletion response on school switch", async () => {
  let finish!: (response: Response) => void;
  vi.spyOn(window, "confirm").mockReturnValue(true);
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(Response.json(student))
    .mockReturnValueOnce(new Promise(resolve => { finish = resolve; }))
    .mockResolvedValueOnce(session()).mockResolvedValueOnce(Response.json({ count: 0, results: [] }));
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Delete student" }));
  fireEvent.change(screen.getByLabelText("Institution"), { target: { value: "SRA" } });
  await screen.findByText("No students to display for this institution.");
  await act(async () => finish(Response.json({ id, version: 4 })));
  expect(fetchMock.mock.calls[2][1]?.signal?.aborted).toBe(true);
  expect(screen.queryByRole("heading", { name: "Student deleted" })).toBeNull();
});

it("discovers and restores a deleted student using the separate scoped endpoint", async () => {
  window.history.replaceState(null, "", "/app/students/deleted");
  const removed = { ...student, deleted_at: "2026-12-04T12:00:00Z", restore_until: "2099-12-06T12:00:00Z" };
  vi.spyOn(window, "confirm").mockReturnValue(true);
  fetchMock.mockResolvedValueOnce(session())
    .mockResolvedValueOnce(Response.json({ count: 1, next: null, previous: null, results: [removed] }))
    .mockResolvedValueOnce(Response.json(student))
    .mockResolvedValueOnce(Response.json({ count: 0, next: null, previous: null, results: [] }));
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Restore Avery Example" }));
  await screen.findByText("Student record restored. Find the record in Students.");
  expect(fetchMock.mock.calls[1][0]).toBe("/api/v1/students/deleted/?page=1");
  expect(fetchMock.mock.calls[2][0]).toBe(`/api/v1/students/${id}/restore-deleted/`);
  expect(JSON.parse(String(fetchMock.mock.calls[2][1]?.body))).toEqual({ version: 3 });
  expect(new Headers(fetchMock.mock.calls[2][1]?.headers).get("X-Organisation-Code")).toBe("BRS");
  expect(new Headers(fetchMock.mock.calls[2][1]?.headers).get("X-CSRFToken")).toBe("synthetic");
});

it("requires a reload after a deleted record becomes unavailable", async () => {
  window.history.replaceState(null, "", "/app/students/deleted");
  const removed = { ...student, deleted_at: "2026-12-04T12:00:00Z", restore_until: "2099-12-06T12:00:00Z" };
  vi.spyOn(window, "confirm").mockReturnValue(true);
  fetchMock.mockResolvedValueOnce(session())
    .mockResolvedValueOnce(Response.json({ count: 1, next: null, previous: null, results: [removed] }))
    .mockResolvedValueOnce(new Response(null, { status: 404 }));
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Restore Avery Example" }));
  await screen.findByText(/record is unavailable/);
  expect((screen.getByRole("button", { name: "Restore Avery Example" }) as HTMLButtonElement).disabled).toBe(true);
  expect(fetchMock).toHaveBeenCalledTimes(3);
});

it("clears the deleted list when restoration detects an expired session", async () => {
  window.history.replaceState(null, "", "/app/students/deleted");
  const removed = { ...student, deleted_at: "2026-12-04T12:00:00Z", restore_until: "2099-12-06T12:00:00Z" };
  vi.spyOn(window, "confirm").mockReturnValue(true);
  fetchMock.mockResolvedValueOnce(session())
    .mockResolvedValueOnce(Response.json({ count: 1, next: null, previous: null, results: [removed] }))
    .mockResolvedValueOnce(new Response(null, { status: 403 }))
    .mockResolvedValueOnce(Response.json({ authenticated: false, user: null, memberships: [] }));
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Restore Avery Example" }));
  await screen.findByText("Your session expired. Sign in again.");
  expect(screen.queryByText("Avery Example")).toBeNull();
  expect(screen.queryByRole("button", { name: "Restore Avery Example" })).toBeNull();
});

it("clears the deleted list when a page request discovers membership revocation", async () => {
  window.history.replaceState(null, "", "/app/students/deleted");
  const removed = { ...student, deleted_at: "2026-12-04T12:00:00Z", restore_until: "2099-12-06T12:00:00Z" };
  const current = await session().json();
  fetchMock.mockResolvedValueOnce(session())
    .mockResolvedValueOnce(Response.json({ count: 26, next: "?page=2", previous: null, results: [removed] }))
    .mockResolvedValueOnce(new Response(null, { status: 403 }))
    .mockResolvedValueOnce(Response.json({ ...current, memberships: [current.memberships[1]] }))
    .mockResolvedValueOnce(Response.json({ count: 0, results: [] }));
  render(<App />);
  await screen.findByRole("button", { name: "Restore Avery Example" });
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  await screen.findByText("Your institution access changed.");
  expect(screen.queryByText("Avery Example")).toBeNull();
});

it("ignores a delayed deleted-list response after switching schools", async () => {
  window.history.replaceState(null, "", "/app/students/deleted");
  let finish!: (response: Response) => void;
  const removed = { ...student, deleted_at: "2026-12-04T12:00:00Z", restore_until: "2099-12-06T12:00:00Z" };
  fetchMock.mockResolvedValueOnce(session()).mockReturnValueOnce(new Promise(resolve => { finish = resolve; }))
    .mockResolvedValueOnce(session())
    .mockResolvedValueOnce(Response.json({ count: 0, next: null, previous: null, results: [] }));
  render(<App />);
  await screen.findByText("Loading deleted students…");
  fireEvent.change(screen.getByLabelText("Institution"), { target: { value: "SRA" } });
  await screen.findByText("No students are available to restore.");
  await act(async () => finish(Response.json({ count: 1, next: null, previous: null, results: [removed] })));
  expect(fetchMock.mock.calls[1][1]?.signal?.aborted).toBe(true);
  expect(screen.queryByText("Avery Example")).toBeNull();
});

it("ignores a delayed restore response after switching schools", async () => {
  window.history.replaceState(null, "", "/app/students/deleted");
  let finish!: (response: Response) => void;
  const removed = { ...student, deleted_at: "2026-12-04T12:00:00Z", restore_until: "2099-12-06T12:00:00Z" };
  vi.spyOn(window, "confirm").mockReturnValue(true);
  fetchMock.mockResolvedValueOnce(session())
    .mockResolvedValueOnce(Response.json({ count: 1, next: null, previous: null, results: [removed] }))
    .mockReturnValueOnce(new Promise(resolve => { finish = resolve; }))
    .mockResolvedValueOnce(session())
    .mockResolvedValueOnce(Response.json({ count: 0, next: null, previous: null, results: [] }));
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Restore Avery Example" }));
  fireEvent.change(screen.getByLabelText("Institution"), { target: { value: "SRA" } });
  await screen.findByText("No students are available to restore.");
  await act(async () => finish(Response.json(student)));
  expect(fetchMock.mock.calls[2][1]?.signal?.aborted).toBe(true);
  expect(screen.queryByText(/Student record restored/)).toBeNull();
  expect(screen.queryByText("Avery Example")).toBeNull();
});
