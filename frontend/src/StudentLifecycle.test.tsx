import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import App from "./App";

const id = "abcdef00-0000-4000-8000-000000000001";
const api = `/api/v1/students/${id}/`;
const row = (status = "active", version = 1, archived_at: string | null = null) => Response.json({
  id, student_number: "BRS-0001", legal_first_name: "Avery", legal_last_name: "Example",
  status, version, archived_at, emergency_contacts: [],
});
const session = (role = "admin_staff") => Response.json({
  authenticated: true, user: { id: "staff", email: "staff@example.invalid" },
  memberships: ["BRS", "SRA"].map(code => ({ role, organisation: { id: code, code, name: code, type: "institution" } })),
});
const fetchMock = vi.fn<typeof fetch>();
const button = (name: string) => screen.getByRole("button", { name });
const writes = () => fetchMock.mock.calls.filter(([, init]) => init?.method && init.method !== "GET");

beforeEach(() => {
  window.history.replaceState(null, "", `/app/students/${id}`);
  document.cookie = "csrftoken=lifecycle-token; Path=/";
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it.each([["Mark completed", "completed"], ["Mark withdrawn", "withdrawn"]])(
  "uses the loaded version and reloads detail after %s", async (name, status) => {
    fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(row())
      .mockResolvedValueOnce(row(status, 2)).mockResolvedValueOnce(row(status, 2));
    render(<App />);
    fireEvent.click(await screen.findByRole("button", { name }));
    await screen.findByText("Student status updated.");
    await screen.findByRole("button", { name: "Reactivate student" });
    const [path, init] = writes()[0];
    expect(path).toBe(api);
    expect(init?.method).toBe("PATCH");
    expect(JSON.parse(String(init?.body))).toEqual({ status, version: 1 });
    expect(new Headers(init?.headers).get("X-Organisation-Code")).toBe("BRS");
    expect(new Headers(init?.headers).get("X-CSRFToken")).toBe("lifecycle-token");
    expect(fetchMock.mock.calls[3][0]).toBe(api);
  },
);

it.each(["completed", "withdrawn"])("requires a nonblank reason to reactivate %s", async status => {
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(row(status, 2))
    .mockResolvedValueOnce(Response.json({ reactivation_reason: ["Enter a valid reason."] }, { status: 400 }))
    .mockResolvedValueOnce(row("active", 3)).mockResolvedValueOnce(row("active", 3));
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Reactivate student" }));
  const reason = screen.getByLabelText("Reactivation reason");
  fireEvent.change(reason, { target: { value: "  " } });
  fireEvent.click(button("Confirm reactivation"));
  await screen.findByText("Enter a reactivation reason.");
  expect(writes()).toHaveLength(0);
  fireEvent.change(reason, { target: { value: "  Returned to training  " } });
  fireEvent.click(button("Confirm reactivation"));
  await screen.findByText("Enter a valid reason.");
  expect(reason.getAttribute("aria-invalid")).toBe("true");
  expect(JSON.parse(String(writes()[0][1]?.body))).toEqual({
    status: "active", version: 2, reactivation_reason: "Returned to training",
  });
  fireEvent.click(button("Confirm reactivation"));
  await screen.findByRole("button", { name: "Mark completed" });
  expect(writes()).toHaveLength(2);
});

it("requires explicit archive confirmation and keeps the archived status view-only", async () => {
  const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(row("completed", 2))
    .mockResolvedValueOnce(row("completed", 3, "2026-01-01")).mockResolvedValueOnce(row("completed", 3, "2026-01-01"));
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Archive student" }));
  expect(confirm).toHaveBeenCalledOnce();
  expect(writes()).toHaveLength(0);
  fireEvent.click(button("Archive student"));
  await screen.findByText("Archived record");
  expect(screen.getByText("Completed")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Reactivate student" })).toBeNull();
  expect(writes()[0][0]).toBe(api + "archive/");
  expect(JSON.parse(String(writes()[0][1]?.body))).toEqual({ version: 2 });
});

it.each([["read_only", null], ["admin_staff", "2026-01-01"]])("hides mutation controls for %s/%s", async (role, archived) => {
  fetchMock.mockResolvedValueOnce(session(role)).mockResolvedValueOnce(row("active", 1, archived));
  render(<App />);
  await screen.findByRole("heading", { name: "Avery Example" });
  expect(screen.queryByRole("button", { name: /mark completed|archive student|reactivate student/i })).toBeNull();
});

it("requires an explicit reload after an old version and never replays the write", async () => {
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(row())
    .mockResolvedValueOnce(Response.json({ detail: "The student record was changed by another user." }, { status: 409 }))
    .mockResolvedValueOnce(row("withdrawn", 2));
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Mark completed" }));
  await screen.findByText(/Reload the student record/);
  expect(fetchMock).toHaveBeenCalledTimes(3);
  expect(screen.queryByRole("button", { name: "Archive student" })).toBeNull();
  fireEvent.click(button("Reload student record"));
  await screen.findByRole("button", { name: "Reactivate student" });
  expect(writes()).toHaveLength(1);
});

it("ignores a delayed mutation response after switching school and prevents duplicate writes", async () => {
  let finish!: (response: Response) => void;
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(row())
    .mockReturnValueOnce(new Promise(resolve => { finish = resolve; }))
    .mockResolvedValueOnce(session())
    .mockResolvedValueOnce(Response.json({ count: 0, results: [] }));
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Mark completed" }));
  fireEvent.click(button("Mark completed"));
  expect(writes()).toHaveLength(1);
  fireEvent.change(screen.getByLabelText("Institution"), { target: { value: "SRA" } });
  await screen.findByText("No students to display for this institution.");
  await act(async () => { finish(row("completed", 2)); });
  expect(writes()[0][1]?.signal?.aborted).toBe(true);
  expect(screen.queryByText("Student status updated.")).toBeNull();
});

it("clears the reason and lifecycle controls when the session is no longer authorised", async () => {
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(row("completed", 2))
    .mockResolvedValueOnce(new Response(null, { status: 403 }))
    .mockResolvedValueOnce(Response.json({ authenticated: false, user: null, memberships: [] }));
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Reactivate student" }));
  fireEvent.change(screen.getByLabelText("Reactivation reason"), { target: { value: "Synthetic private reason" } });
  fireEvent.click(button("Confirm reactivation"));
  await screen.findByText("Your session expired. Sign in again.");
  expect(screen.queryByDisplayValue("Synthetic private reason")).toBeNull();
  expect(screen.queryByRole("button", { name: "Archive student" })).toBeNull();
});
