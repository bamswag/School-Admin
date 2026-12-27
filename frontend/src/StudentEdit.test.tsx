import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import App from "./App";

const id = "abcdef00-0000-4000-8000-000000000001";
const detail = "/app/students/" + id;
const endpoint = "/api/v1/students/" + id + "/";
const student = { id, student_number: "BRS-0001", legal_first_name: "Avery", legal_last_name: "Example",
  date_of_birth: "2004-01-02", email: "old@example.invalid", version: 1, archived_at: null };
const membership = (code: string, role = "admin_staff") => ({
  role, organisation: { id: code, code, name: code + " Demo School", type: "institution" },
});
const session = (memberships = [membership("BRS"), membership("SRA")]) => Response.json({
  authenticated: true, user: { id: "staff", email: "staff@example.invalid" }, memberships,
});
const fetchMock = vi.fn<typeof fetch>();
let customFields: object[] = [];
const email = () => screen.getByLabelText("Email address") as HTMLInputElement;
const enterEmail = (value: string) => fireEvent.change(email(), { target: { value } });
const save = () => fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));
const patchCalls = () => fetchMock.mock.calls.filter(([, init]) => init?.method === "PATCH");

it.each(["Male", "Female", "Other", ""])("saves the optional gender selection %s", async value => {
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(Response.json({ ...student, gender: "Previous value" }))
    .mockResolvedValueOnce(Response.json({ ...student, gender: value, version: 2 }))
    .mockResolvedValueOnce(Response.json({ ...student, gender: value, version: 2 }));
  render(<App />);
  const gender = await screen.findByRole("combobox", { name: "Gender" });
  expect((gender as HTMLSelectElement).value).toBe("Previous value");
  fireEvent.change(gender, { target: { value } });
  save();
  await screen.findByText("Changes saved. Version 2.");
  expect(JSON.parse(String(patchCalls()[0][1]?.body))).toEqual({ gender: value, version: 1 });
});

it("preserves a non-listed gender when saving other changes and through a stale conflict", async () => {
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(Response.json({ ...student, gender: "Historic value" }))
    .mockResolvedValueOnce(Response.json({ detail: "The student record was changed by another user. Refresh the record and try again." }, { status: 409 }))
    .mockResolvedValueOnce(Response.json({ ...student, gender: "Historic value", version: 2, email: "winner@example.invalid" }));
  render(<App />);
  const gender = await screen.findByRole("combobox", { name: "Gender" }) as HTMLSelectElement;
  expect(gender.value).toBe("Historic value");
  enterEmail("draft@example.invalid");
  save();
  await screen.findByText(/Someone else saved a newer version/);
  expect(JSON.parse(String(patchCalls()[0][1]?.body))).toEqual({ email: "draft@example.invalid", version: 1 });
  expect(gender.value).toBe("Historic value");
  fireEvent.click(screen.getByRole("button", { name: "Review latest version" }));
  await screen.findByText("Latest saved: winner@example.invalid");
  expect(gender.value).toBe("Historic value");
});

it("preserves a selected gender draft when a save conflicts", async () => {
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(Response.json({ ...student, gender: "" }))
    .mockResolvedValueOnce(Response.json({ detail: "The student record was changed by another user. Refresh the record and try again." }, { status: 409 }))
    .mockResolvedValueOnce(Response.json({ ...student, gender: "Female", version: 2 }));
  render(<App />);
  const gender = await screen.findByRole("combobox", { name: "Gender" }) as HTMLSelectElement;
  expect(gender.value).toBe("");
  fireEvent.change(gender, { target: { value: "Other" } });
  save();
  await screen.findByText(/Someone else saved a newer version/);
  expect(gender.value).toBe("Other");
  fireEvent.click(screen.getByRole("button", { name: "Review latest version" }));
  await screen.findByText("Latest saved: Female");
  expect(gender.value).toBe("Other");
});

beforeEach(() => {
  window.history.replaceState(null, "", detail + "/edit");
  document.cookie = "csrftoken=edit-token; Path=/";
  fetchMock.mockReset();
  customFields = [];
  vi.stubGlobal("fetch", (input: RequestInfo | URL, init?: RequestInit) =>
    String(input).includes("/field-configuration/")
      ? Promise.resolve(Response.json({ version: 1, required_standard_fields: [], fields: customFields }))
      : fetchMock(input, init));
});

it("saves custom values with the loaded student version", async () => {
  customFields = [{ id: "field-1", name: "Level", type: "number", active: true, required: false, options: [] }];
  const original = { ...student, custom_values: { "field-1": "1.5" } };
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(Response.json(original))
    .mockResolvedValueOnce(Response.json({ ...original, version: 2, custom_values: { "field-1": "-2.5" } }))
    .mockResolvedValueOnce(Response.json({ ...original, version: 2, custom_values: { "field-1": "-2.5" } }));
  render(<App />);
  await screen.findByLabelText("Level");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "-2.5" } });
  save();
  await screen.findByText("Changes saved. Version 2.");
  expect(JSON.parse(String(patchCalls()[0][1]?.body))).toEqual({ version: 1, custom_values: { "field-1": "-2.5" } });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("opens the editor, sends only changed fields and the original version, then displays the saved version", async () => {
  window.history.replaceState(null, "", detail);
  const updated = { ...student, email: "", version: 2 };
  let finish!: (response: Response) => void;
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(Response.json(student))
    .mockResolvedValueOnce(Response.json(student))
    .mockReturnValueOnce(new Promise(resolve => { finish = resolve; }))
    .mockResolvedValueOnce(Response.json(updated));
  render(<App />);
  fireEvent.click(await screen.findByRole("link", { name: "Edit student" }));
  await screen.findByRole("heading", { name: "Edit student" });
  await screen.findByLabelText("Email address");
  expect(email().value).toBe("old@example.invalid");
  expect(screen.queryByLabelText("Student number")).toBeNull();
  enterEmail("");
  save();
  save();
  expect(patchCalls()).toHaveLength(1);
  const [path, options] = patchCalls()[0];
  expect(path).toBe(endpoint);
  expect(JSON.parse(String(options?.body))).toEqual({ email: "", version: 1 });
  expect(new Headers(options?.headers).get("X-CSRFToken")).toBe("edit-token");
  expect(new Headers(options?.headers).get("X-Organisation-Code")).toBe("BRS");
  await act(async () => { finish(Response.json(updated)); });
  await screen.findByText("Changes saved. Version 2.");
  await screen.findByRole("heading", { name: "Avery Example" });
  expect(screen.queryByText("old@example.invalid")).toBeNull();
});

it("confirms a successful edit opened through an uppercase UUID link", async () => {
  window.history.replaceState(null, "", "/app/students/" + id.toUpperCase() + "/edit");
  const updated = { ...student, email: "updated@example.invalid", version: 2 };
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(Response.json(student))
    .mockResolvedValueOnce(Response.json(updated)).mockResolvedValueOnce(Response.json(updated));
  render(<App />);
  await screen.findByRole("heading", { name: "Edit student" });
  await screen.findByLabelText("Email address");
  enterEmail("updated@example.invalid");
  save();
  await screen.findByText("Changes saved. Version 2.");
  expect(window.location.pathname).toBe(detail);
});

it("keeps the stale draft, shows winning values on request, and requires explicit reload", async () => {
  const winning = { ...student, email: "winning@example.invalid", version: 2 };
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(Response.json(student))
    .mockResolvedValueOnce(Response.json({ detail: "The student record was changed by another user. Refresh the record and try again." }, { status: 409 }))
    .mockResolvedValueOnce(Response.json(winning));
  render(<App />);
  await screen.findByRole("heading", { name: "Edit student" });
  await screen.findByLabelText("Email address");
  enterEmail("draft@example.invalid");
  save();
  await screen.findByText(/Someone else saved a newer version/);
  expect(email().value).toBe("draft@example.invalid");
  expect((screen.getByRole("button", { name: "Save Changes" }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Review latest version" }));
  await screen.findByText("Latest saved: winning@example.invalid");
  expect(email().value).toBe("draft@example.invalid");
  vi.spyOn(window, "confirm").mockReturnValue(true);
  fireEvent.click(screen.getByRole("button", { name: "Load latest version" }));
  expect(email().value).toBe("winning@example.invalid");
  expect(patchCalls()).toHaveLength(1);
});

it("keeps validation errors associated with the field and retains the draft on network failure", async () => {
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(Response.json(student))
    .mockResolvedValueOnce(Response.json({ email: ["Enter a valid email address."] }, { status: 400 }))
    .mockRejectedValueOnce(new TypeError("offline"));
  render(<App />);
  await screen.findByRole("heading", { name: "Edit student" });
  await screen.findByLabelText("Email address");
  enterEmail("invalid");
  save();
  await screen.findByText("Enter a valid email address.");
  expect(email().getAttribute("aria-invalid")).toBe("true");
  save();
  await screen.findByText(/Could not confirm the save/);
  expect(email().value).toBe("invalid");
});

it.each([
  ["read-only", [membership("BRS", "read_only")], student],
  ["archived", [membership("BRS")], { ...student, archived_at: "2026-01-01" }],
] as const)("keeps %s records view-only on a direct edit link", async (_, memberships, row) => {
  fetchMock.mockResolvedValueOnce(session([...memberships])).mockResolvedValueOnce(Response.json(row));
  render(<App />);
  await screen.findByRole("heading", { name: "Avery Example" });
  expect(screen.queryByRole("link", { name: "Edit student" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Save Changes" })).toBeNull();
});

it("warns before leaving and never restores an old school's late save", async () => {
  let finish!: (response: Response) => void;
  vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(Response.json(student))
    .mockReturnValueOnce(new Promise(resolve => { finish = resolve; }))
    .mockResolvedValueOnce(session()).mockResolvedValueOnce(Response.json({ count: 0, results: [] }));
  render(<App />);
  await screen.findByRole("heading", { name: "Edit student" });
  await screen.findByLabelText("Email address");
  enterEmail("draft@example.invalid");
  fireEvent.click(screen.getByRole("link", { name: "Cancel" }));
  expect(email().value).toBe("draft@example.invalid");
  save();
  fireEvent.change(screen.getByLabelText("Institution"), { target: { value: "SRA" } });
  await screen.findByText("No students to display for this institution.");
  await act(async () => { finish(Response.json({ ...student, version: 2 })); });
  expect(screen.queryByText(/Changes saved/)).toBeNull();
  expect(screen.queryByDisplayValue("draft@example.invalid")).toBeNull();
  expect(window.location.pathname).toBe("/app/students");
});

it("drops the draft if a PATCH discovers session expiry", async () => {
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(Response.json(student))
    .mockResolvedValueOnce(new Response(null, { status: 403 }))
    .mockResolvedValueOnce(Response.json({ authenticated: false, user: null, memberships: [] }));
  render(<App />);
  await screen.findByRole("heading", { name: "Edit student" });
  await screen.findByLabelText("Email address");
  enterEmail("draft@example.invalid");
  save();
  await screen.findByText("Your session expired. Sign in again.");
  expect(screen.queryByDisplayValue("draft@example.invalid")).toBeNull();
});

it("keeps a record archived during the edit read-only after a conflict", async () => {
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(Response.json(student))
    .mockResolvedValueOnce(Response.json({ detail: "Archived student records are read-only." }, { status: 409 }));
  render(<App />);
  await screen.findByRole("heading", { name: "Edit student" });
  await screen.findByLabelText("Email address");
  enterEmail("draft@example.invalid");
  save();
  await screen.findByText("This record was archived and is now read-only.");
  expect(email().value).toBe("draft@example.invalid");
  expect(screen.queryByRole("button", { name: "Review latest version" })).toBeNull();
  expect((screen.getByRole("button", { name: "Save Changes" }) as HTMLButtonElement).disabled).toBe(true);
});

it("clears the draft when the selected school revokes membership", async () => {
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(Response.json(student))
    .mockResolvedValueOnce(new Response(null, { status: 403 }))
    .mockResolvedValueOnce(session([membership("SRA")]))
    .mockResolvedValueOnce(Response.json({ count: 0, results: [] }));
  render(<App />);
  await screen.findByRole("heading", { name: "Edit student" });
  await screen.findByLabelText("Email address");
  enterEmail("draft@example.invalid");
  save();
  await screen.findByText("Your institution access changed.");
  await screen.findByText("No students to display for this institution.");
  expect(screen.queryByDisplayValue("draft@example.invalid")).toBeNull();
  expect(window.location.pathname).toBe("/app/students");
});
