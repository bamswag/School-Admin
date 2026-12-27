import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import App from "./App";

const list = "/app/students";
const create = list + "/new";
const endpoint = "/api/v1/students/";
const record = { id: "00000000-0000-4000-8000-000000000001", student_number: "BRS-0001",
  legal_first_name: "Fictional", legal_last_name: "Student", date_of_birth: "2004-01-02", status: "active" };
const brs = { role: "admin_staff", organisation: { id: "one", code: "BRS", name: "North Demo School", type: "institution" } };
const sra = { role: "institution_admin", organisation: { id: "two", code: "SRA", name: "South Demo School", type: "institution" } };
const session = (memberships = [brs, sra]) => Response.json({
  authenticated: true, user: { id: "staff", email: "staff@example.invalid" }, memberships,
});
const empty = () => Response.json({ count: 0, next: null, previous: null, results: [] });
const anonymous = () => Response.json({ authenticated: false, user: null, memberships: [] });
const fetchMock = vi.fn<typeof fetch>();
let customFields: object[] = [];
const submit = () => fireEvent.click(screen.getByRole("button", { name: "Save student" }));
const firstName = () => screen.getByLabelText("Legal first name") as HTMLInputElement;
const fill = (dob = "2004-01-02") => {
  fireEvent.change(firstName(), { target: { value: "Fictional" } });
  fireEvent.change(screen.getByLabelText("Legal last name"), { target: { value: "Student" } });
  fireEvent.change(screen.getByLabelText("Date of birth"), { target: { value: dob } });
};

beforeEach(() => {
  window.history.replaceState(null, "", create);
  document.cookie = "csrftoken=creation-token; Path=/";
  fetchMock.mockReset();
  customFields = [];
  vi.stubGlobal("fetch", (input: RequestInfo | URL, init?: RequestInit) =>
    String(input).includes("/field-configuration/")
      ? Promise.resolve(Response.json({ version: 1, required_standard_fields: [], fields: customFields }))
      : fetchMock(input, init));
});

it("submits active custom values on creation", async () => {
  customFields = [{ id: "field-1", name: "Level", type: "number", active: true, required: true, options: [] }];
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(Response.json(record, { status: 201 }))
    .mockResolvedValueOnce(Response.json(record));
  render(<App />);
  await screen.findByLabelText("Level");
  fill();
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "-12.5" } });
  submit();
  await screen.findByText("Student ID BRS-0001 assigned.");
  const call = fetchMock.mock.calls.find(([, init]) => init?.method === "POST");
  expect(JSON.parse(String(call?.[1]?.body)).custom_values).toEqual({ "field-1": "-12.5" });
});

it("provides a date picker and submits a consistent custom date value", async () => {
  customFields = [{ id: "field-date", name: "Start date", type: "date", active: true, required: true, options: [] }];
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(Response.json(record, { status: 201 }))
    .mockResolvedValueOnce(Response.json(record));
  render(<App />);
  const date = await screen.findByLabelText("Start date") as HTMLInputElement;
  expect(date.type).toBe("date");
  expect(date.getAttribute("aria-describedby")).toBe("custom:field-date-help");
  fill();
  fireEvent.change(date, { target: { value: "2026-12-27" } });
  submit();
  await screen.findByText("Student ID BRS-0001 assigned.");
  const call = fetchMock.mock.calls.find(([, init]) => init?.method === "POST");
  expect(JSON.parse(String(call?.[1]?.body)).custom_values).toEqual({ "field-date": "2026-12-27" });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("opens the form from the list, sends one scoped POST and opens the assigned record", async () => {
  let complete!: (response: Response) => void;
  window.history.replaceState(null, "", list);
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(empty())
    .mockReturnValueOnce(new Promise(resolve => { complete = resolve; })).mockResolvedValueOnce(Response.json(record));
  render(<App />);
  await screen.findByText("No students to display for this institution.");
  fireEvent.click(screen.getByRole("link", { name: "New student" }));
  await screen.findByRole("heading", { name: "New student" });
  await screen.findByLabelText("Legal first name");
  expect(screen.getByRole("textbox", { name: "Gender" })).toBeTruthy();
  fill();
  submit();
  submit();
  expect(fetchMock.mock.calls.filter(([, init]) => init?.method === "POST")).toHaveLength(1);
  const [url, init] = fetchMock.mock.calls[2];
  expect(url).toBe(endpoint);
  expect(new Headers(init?.headers).get("X-Organisation-Code")).toBe("BRS");
  expect(new Headers(init?.headers).get("X-CSRFToken")).toBe("creation-token");
  expect(JSON.parse(String(init?.body))).toEqual({
    legal_first_name: "Fictional", legal_last_name: "Student", date_of_birth: "2004-01-02",
  });
  await act(async () => { complete(Response.json(record, { status: 201 })); });
  await screen.findByRole("heading", { name: "Fictional Student" });
  expect(screen.getByText("Student ID BRS-0001 assigned.")).toBeTruthy();
  expect(window.location.pathname).toBe(list + "/" + record.id);
});

it("shows required and server field errors accessibly, preserves the draft on uncertain network failure", async () => {
  fetchMock.mockResolvedValueOnce(session())
    .mockResolvedValueOnce(Response.json({ date_of_birth: ["Date of birth cannot be in the future."] }, { status: 400 }))
    .mockRejectedValueOnce(new TypeError("offline"));
  render(<App />);
  await screen.findByRole("heading", { name: "New student" });
  await screen.findByLabelText("Legal first name");
  submit();
  expect(firstName().getAttribute("aria-invalid")).toBe("true");
  expect(fetchMock).toHaveBeenCalledTimes(1);
  fill("2099-01-01");
  submit();
  await screen.findByText("Date of birth cannot be in the future.");
  const dob = screen.getByLabelText("Date of birth");
  expect(dob.getAttribute("aria-invalid")).toBe("true");
  expect(document.getElementById(dob.getAttribute("aria-describedby")!)?.textContent).toMatch(/future/);
  submit();
  await screen.findByText(/Check the student list before trying again/);
  expect(firstName().value).toBe("Fictional");
});

it("hides the action from read-only staff and guards the direct route", async () => {
  const reader = { ...brs, role: "read_only" };
  window.history.replaceState(null, "", list);
  fetchMock.mockResolvedValueOnce(session([reader])).mockResolvedValueOnce(empty());
  render(<App />);
  await screen.findByRole("heading", { name: "Students" });
  expect(screen.queryByRole("link", { name: "New student" })).toBeNull();
  cleanup();
  window.history.replaceState(null, "", create);
  fetchMock.mockResolvedValueOnce(session([reader]));
  render(<App />);
  await screen.findByText("You do not have permission to create students for this institution.");
  expect(screen.queryByRole("button", { name: "Save student" })).toBeNull();
});

it("warns on navigation and switching and ignores a late save from the old school", async () => {
  let complete!: (response: Response) => void;
  vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(false).mockReturnValueOnce(true);
  fetchMock.mockResolvedValueOnce(session()).mockReturnValueOnce(new Promise(resolve => { complete = resolve; }))
    .mockResolvedValueOnce(session());
  render(<App />);
  await screen.findByRole("heading", { name: "New student" });
  await screen.findByLabelText("Legal first name");
  fill();
  fireEvent.click(screen.getByRole("link", { name: "Dashboard" }));
  expect(firstName().value).toBe("Fictional");
  const selector = screen.getByLabelText("Institution");
  fireEvent.change(selector, { target: { value: "SRA" } });
  expect((selector as HTMLSelectElement).value).toBe("BRS");
  expect(firstName().value).toBe("Fictional");
  submit();
  fireEvent.change(selector, { target: { value: "SRA" } });
  await screen.findByText("South Demo School", { selector: "p" });
  await act(async () => { complete(Response.json(record, { status: 201 })); });
  expect(firstName().value).toBe("");
  expect(window.location.pathname).toBe(create);
  expect(screen.queryByText(/BRS-0001/)).toBeNull();
  expect(fetchMock.mock.calls[1][1]?.signal?.aborted).toBe(true);
});

it("clears the form on sign-out", async () => {
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(anonymous());
  render(<App />);
  await screen.findByRole("heading", { name: "New student" });
  await screen.findByLabelText("Legal first name");
  fill();
  fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
  await screen.findByRole("heading", { name: "Sign in" });
  expect(screen.queryByDisplayValue("Fictional")).toBeNull();
});

it("clears the draft after the server expires the session", async () => {
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(new Response(null, { status: 403 }))
    .mockResolvedValueOnce(anonymous());
  render(<App />);
  await screen.findByRole("heading", { name: "New student" });
  await screen.findByLabelText("Legal first name");
  fill();
  submit();
  await screen.findByText("Your session expired. Sign in again.");
  expect(screen.queryByDisplayValue("Fictional")).toBeNull();
});
