import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import App from "./App";

const id = "abcdef00-0000-4000-8000-000000000001";
const api = `/api/v1/students/${id}/`;
const student = { id, student_number: "BRS-0001", legal_first_name: "Avery", legal_last_name: "Example",
  status: "completed", version: 4, archived_at: "2026-01-01T12:00:00Z", emergency_contacts: [] };
const session = (role = "admin_staff") => Response.json({ authenticated: true,
  user: { id: "staff", email: "staff@example.invalid" },
  memberships: ["BRS", "SRA"].map(code => ({ role, organisation: { id: code, code, name: code, type: "institution" } })),
});
const list = () => Response.json({ count: 1, next: null, previous: null, results: [student] });
const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
  window.history.replaceState(null, "", "/app/students");
  document.cookie = "csrftoken=restore-token; Path=/";
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it("discovers archived students through the scoped paginated search", async () => {
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(Response.json({ count: 0, results: [] }))
    .mockResolvedValueOnce(list()).mockResolvedValueOnce(list());
  render(<App />);
  fireEvent.click(await screen.findByLabelText("Include archived students"));
  await screen.findByRole("link", { name: "Avery Example" });
  expect(fetchMock.mock.calls[2][0]).toBe("/api/v1/students/?page=1&page_size=25&include_archived=true");
  expect(new Headers(fetchMock.mock.calls[2][1]?.headers).get("X-Organisation-Code")).toBe("BRS");
  fireEvent.change(screen.getByLabelText("Search students"), { target: { value: "Avery" } });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  await screen.findByRole("link", { name: "Avery Example" });
  expect(fetchMock.mock.calls[3][0]).toBe("/api/v1/students/?page=1&page_size=25&q=Avery&include_archived=true");
});

it("requires an explicit status, restores with the scoped version, and reloads detail", async () => {
  window.history.replaceState(null, "", "/app/students/" + id);
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(Response.json(student))
    .mockResolvedValueOnce(Response.json({ ...student, archived_at: null, status: "withdrawn", version: 5 }))
    .mockResolvedValueOnce(Response.json({ ...student, archived_at: null, status: "withdrawn", version: 5 }));
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Restore student" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirm restoration" }));
  await screen.findByText("Choose a status for the restored student.");
  expect(fetchMock).toHaveBeenCalledTimes(2);
  fireEvent.change(screen.getByLabelText("Status after restoration"), { target: { value: "withdrawn" } });
  fireEvent.click(screen.getByRole("button", { name: "Confirm restoration" }));
  await screen.findByText("Student record restored.");
  const [path, init] = fetchMock.mock.calls[2];
  expect(path).toBe(api + "restore-archive/");
  expect(JSON.parse(String(init?.body))).toEqual({ version: 4, status: "withdrawn" });
  expect(new Headers(init?.headers).get("X-Organisation-Code")).toBe("BRS");
  expect(new Headers(init?.headers).get("X-CSRFToken")).toBe("restore-token");
  expect(screen.queryByText("Archived record")).toBeNull();
});

it("requires explicit reload after a conflict", async () => {
  window.history.replaceState(null, "", "/app/students/" + id);
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(Response.json(student))
    .mockResolvedValueOnce(Response.json({ detail: "Student record is not archived." }, { status: 409 }))
    .mockResolvedValueOnce(Response.json({ ...student, archived_at: null, version: 5 }));
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Restore student" }));
  fireEvent.change(screen.getByLabelText("Status after restoration"), { target: { value: "active" } });
  fireEvent.click(screen.getByRole("button", { name: "Confirm restoration" }));
  await screen.findByText(/Reload the student record/);
  expect(fetchMock).toHaveBeenCalledTimes(3);
  vi.spyOn(window, "confirm").mockReturnValue(true);
  fireEvent.click(screen.getByRole("button", { name: "Reload student record" }));
  await screen.findByRole("button", { name: "Reactivate student" });
  expect(fetchMock).toHaveBeenCalledTimes(4);
});

it("keeps archive discovery and restoration hidden for read-only staff", async () => {
  fetchMock.mockResolvedValueOnce(session("read_only")).mockResolvedValueOnce(list());
  render(<App />);
  await screen.findByRole("link", { name: "Avery Example" });
  expect(screen.queryByLabelText("Include archived students")).toBeNull();
  cleanup();
  window.history.replaceState(null, "", "/app/students/" + id);
  fetchMock.mockResolvedValueOnce(session("read_only")).mockResolvedValueOnce(Response.json(student));
  render(<App />);
  await screen.findByText("Archived record");
  expect(screen.queryByRole("button", { name: "Restore student" })).toBeNull();
});

it("ignores a delayed restoration after switching schools", async () => {
  let resolve!: (response: Response) => void;
  window.history.replaceState(null, "", "/app/students/" + id);
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(Response.json(student))
    .mockReturnValueOnce(new Promise(done => { resolve = done; }))
    .mockResolvedValueOnce(session()).mockResolvedValueOnce(Response.json({ count: 0, results: [] }));
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Restore student" }));
  fireEvent.change(screen.getByLabelText("Status after restoration"), { target: { value: "active" } });
  fireEvent.click(screen.getByRole("button", { name: "Confirm restoration" }));
  vi.spyOn(window, "confirm").mockReturnValue(true);
  fireEvent.change(screen.getByLabelText("Institution"), { target: { value: "SRA" } });
  await screen.findByText("No students to display for this institution.");
  await act(async () => resolve(Response.json({ ...student, archived_at: null, version: 5 })));
  expect(fetchMock.mock.calls[2][1]?.signal?.aborted).toBe(true);
  expect(screen.queryByText("Student record restored.")).toBeNull();
});
