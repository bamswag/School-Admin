import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import App from "./App";

const id = "abcdef00-0000-4000-8000-000000000001";
const url = `/api/v1/students/${id}/emergency-contacts/`;
const contact = { id: "contact-1", full_name: "Synthetic Contact", relationship: "Parent",
  phone: "07000000001", email: "", is_primary: true, version: 1 };
const other = { ...contact, id: "contact-2", full_name: "Second Contact", is_primary: false };
const expiry = new Date(Date.now() + 172_800_000).toISOString();
const row = (contacts: typeof contact[], archived_at: string | null = null) => Response.json({
  id, student_number: "DEMO-BRS-001", legal_first_name: "Avery", legal_last_name: "Example",
  version: 1, archived_at, emergency_contacts: contacts,
});
const session = (role = "admin_staff") => Response.json({
  authenticated: true, user: { id: "staff", email: "staff@example.invalid" },
  memberships: ["BRS", "SRA"].map(code => ({ role, organisation: { id: code, code, name: code, type: "institution" } })),
});
const fetchMock = vi.fn<typeof fetch>();
const button = (name: string) => screen.getByRole("button", { name });
const fill = () => {
  fireEvent.change(screen.getByLabelText("Full name"), { target: { value: contact.full_name } });
  fireEvent.change(screen.getByLabelText("Relationship"), { target: { value: contact.relationship } });
  fireEvent.change(screen.getByLabelText("Phone number"), { target: { value: contact.phone } });
};
beforeEach(() => {
  window.history.replaceState(null, "", `/app/students/${id}`);
  document.cookie = "csrftoken=contact-token; Path=/";
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it("adds and edits an authorised contact using scoped writes", async () => {
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(row([]))
    .mockResolvedValueOnce(Response.json(contact, { status: 201 }))
    .mockResolvedValueOnce(Response.json({ ...contact, relationship: "Guardian" }));
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Add emergency contact" }));
  fill();
  fireEvent.click(button("Save contact"));
  await screen.findByRole("heading", { name: contact.full_name });
  const [path, init] = fetchMock.mock.calls[2];
  expect(path).toBe(url);
  expect(init?.method).toBe("POST");
  expect(new Headers(init?.headers).get("X-CSRFToken")).toBe("contact-token");
  expect(new Headers(init?.headers).get("X-Organisation-Code")).toBe("BRS");
  fireEvent.click(button("Edit " + contact.full_name));
  fireEvent.change(screen.getByLabelText("Relationship"), { target: { value: "Guardian" } });
  fireEvent.click(button("Save contact"));
  await screen.findByText("Guardian");
  expect(fetchMock.mock.calls[3][0]).toBe(url + contact.id + "/");
  expect(fetchMock.mock.calls[3][1]?.method).toBe("PATCH");
  expect(JSON.parse(String(fetchMock.mock.calls[3][1]?.body)).version).toBe(1);
});

it("preserves a stale draft until the latest contact is reviewed and explicitly loaded", async () => {
  const newer = { ...contact, relationship: "Guardian", version: 2 };
  vi.spyOn(window, "confirm").mockReturnValue(true);
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(row([contact]))
    .mockResolvedValueOnce(Response.json({ detail: "The emergency contact was changed by another user. Refresh the contact and try again." }, { status: 409 }))
    .mockResolvedValueOnce(Response.json([newer]))
    .mockResolvedValueOnce(Response.json({ ...newer, relationship: "Sibling", version: 3 }));
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Edit Synthetic Contact" }));
  fireEvent.change(screen.getByLabelText("Relationship"), { target: { value: "Sibling" } });
  fireEvent.click(button("Save contact"));
  await screen.findByText(/Someone else saved a newer version/);
  expect((screen.getByLabelText("Relationship") as HTMLInputElement).value).toBe("Sibling");
  expect((button("Save contact") as HTMLButtonElement).disabled).toBe(true);
  expect(fetchMock).toHaveBeenCalledTimes(3);
  fireEvent.click(button("Review latest contact"));
  await screen.findByText("Latest saved: Guardian");
  expect(screen.getByText("Your draft: Sibling")).toBeTruthy();
  fireEvent.click(button("Load latest contact"));
  expect((screen.getByLabelText("Relationship") as HTMLInputElement).value).toBe("Guardian");
  fireEvent.change(screen.getByLabelText("Relationship"), { target: { value: "Sibling" } });
  fireEvent.click(button("Save contact"));
  await screen.findByText("Contact saved.");
  expect(JSON.parse(String(fetchMock.mock.calls[4][1]?.body))).toEqual({ version: 2, relationship: "Sibling" });
});

it("discards a stale contact draft and delayed review when the school changes", async () => {
  let finish!: (response: Response) => void;
  vi.spyOn(window, "confirm").mockReturnValue(true);
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(row([contact]))
    .mockResolvedValueOnce(Response.json({ detail: "The emergency contact was changed by another user. Refresh the contact and try again." }, { status: 409 }))
    .mockReturnValueOnce(new Promise(resolve => { finish = resolve; }))
    .mockResolvedValueOnce(session()).mockResolvedValueOnce(Response.json({ count: 0, results: [] }));
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Edit Synthetic Contact" }));
  fireEvent.change(screen.getByLabelText("Relationship"), { target: { value: "Sibling" } });
  fireEvent.click(button("Save contact"));
  fireEvent.click(await screen.findByRole("button", { name: "Review latest contact" }));
  fireEvent.change(screen.getByLabelText("Institution"), { target: { value: "SRA" } });
  await screen.findByText("No students to display for this institution.");
  await act(async () => finish(Response.json([{ ...contact, version: 2 }])));
  expect(fetchMock.mock.calls[3][1]?.signal?.aborted).toBe(true);
  expect(screen.queryByDisplayValue("Sibling")).toBeNull();
  expect(screen.queryByText(/Latest contact version/)).toBeNull();
});

it("clears a stale contact draft when review discovers an expired session", async () => {
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(row([contact]))
    .mockResolvedValueOnce(Response.json({ detail: "The emergency contact was changed by another user. Refresh the contact and try again." }, { status: 409 }))
    .mockResolvedValueOnce(new Response(null, { status: 403 }))
    .mockResolvedValueOnce(Response.json({ authenticated: false, user: null, memberships: [] }));
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Edit Synthetic Contact" }));
  fireEvent.change(screen.getByLabelText("Relationship"), { target: { value: "Sibling" } });
  fireEvent.click(button("Save contact"));
  fireEvent.click(await screen.findByRole("button", { name: "Review latest contact" }));
  await screen.findByText("Your session expired. Sign in again.");
  expect(screen.queryByDisplayValue("Sibling")).toBeNull();
});

it("shows validation and cap errors without discarding the form", async () => {
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(row([]))
    .mockResolvedValueOnce(Response.json({ phone: ["Enter a valid phone."] }, { status: 400 }))
    .mockResolvedValueOnce(Response.json({ detail: "This student already has two emergency contacts." }, { status: 409 }));
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Add emergency contact" }));
  fill();
  fireEvent.click(button("Save contact"));
  await screen.findByText("Enter a valid phone.");
  expect(screen.getByLabelText("Phone number").getAttribute("aria-invalid")).toBe("true");
  fireEvent.click(button("Save contact"));
  await screen.findByText("This student already has two emergency contacts.");
  expect(screen.getByDisplayValue(contact.full_name)).toBeTruthy();
});

it("removes and recovers a contact with a free slot, using the returned primary state", async () => {
  vi.spyOn(window, "confirm").mockReturnValue(true);
  const removed = { id: contact.id, full_name: contact.full_name, removed_at: new Date().toISOString(), restore_until: expiry };
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(row([contact, { ...other, is_primary: true }]))
    .mockResolvedValueOnce(Response.json(removed)).mockResolvedValueOnce(Response.json([removed]))
    .mockResolvedValueOnce(Response.json({ ...contact, is_primary: false }));
  render(<App />);
  await screen.findByText("2 of 2 active contacts");
  expect((button("Add emergency contact") as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(button("Remove " + contact.full_name));
  await screen.findByText("Contact removed. You can restore it within 48 hours if a slot is free.");
  fireEvent.click(button("Review removed contacts"));
  fireEvent.click(await screen.findByRole("button", { name: "Restore " + contact.full_name }));
  await screen.findByText("Contact restored.");
  const card = screen.getByRole("heading", { name: contact.full_name }).closest("li")!;
  expect(within(card).queryByText("Primary contact")).toBeNull();
  expect(fetchMock.mock.calls.slice(2).map(([path]) => path)).toEqual([
    url + contact.id + "/remove/", url + "removed/", url + contact.id + "/restore/",
  ]);
});

it.each([["read_only", null], ["admin_staff", "2026-01-01"]] as const)(
  "shows contacts without mutation or recovery controls for %s / %s", async (role, archived) => {
    fetchMock.mockResolvedValueOnce(session(role)).mockResolvedValueOnce(row([contact], archived));
    render(<App />);
    await screen.findByRole("heading", { name: contact.full_name });
    expect(screen.queryByRole("button", { name: /add emergency contact|edit synthetic|review removed/i })).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  },
);

it("discards the draft and ignores an old school's late response after switching", async () => {
  let finish!: (response: Response) => void;
  vi.spyOn(window, "confirm").mockReturnValue(true);
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(row([]))
    .mockReturnValueOnce(new Promise(resolve => { finish = resolve; }))
    .mockResolvedValueOnce(session()).mockResolvedValueOnce(Response.json({ count: 0, results: [] }));
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Add emergency contact" }));
  fill();
  fireEvent.click(button("Save contact"));
  fireEvent.change(screen.getByLabelText("Institution"), { target: { value: "SRA" } });
  await screen.findByText("No students to display for this institution.");
  await act(async () => { finish(Response.json(contact)); });
  expect(fetchMock.mock.calls[2][1]?.signal?.aborted).toBe(true);
  expect(screen.queryByText(contact.full_name)).toBeNull();
  expect(screen.queryByText("Contact saved.")).toBeNull();
});

it("keeps recovery available for review if another writer fills the last slot", async () => {
  const removed = { id: contact.id, full_name: contact.full_name, removed_at: new Date().toISOString(), restore_until: expiry };
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(row([other]))
    .mockResolvedValueOnce(Response.json([removed]))
    .mockResolvedValueOnce(Response.json({ detail: "This student already has two emergency contacts." }, { status: 409 }));
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Review removed contacts" }));
  fireEvent.click(await screen.findByRole("button", { name: "Restore " + contact.full_name }));
  await screen.findByText("This student already has two emergency contacts.");
  expect(screen.getByRole("button", { name: "Restore " + contact.full_name })).toBeTruthy();
  expect(screen.getByText("1 of 2 active contacts")).toBeTruthy();
});

it("clears the form when the server no longer authorises the school", async () => {
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(row([]))
    .mockResolvedValueOnce(new Response(null, { status: 403 }))
    .mockResolvedValueOnce(Response.json({ authenticated: false, user: null, memberships: [] }));
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Add emergency contact" }));
  fill();
  fireEvent.click(button("Save contact"));
  await screen.findByText("Your session expired. Sign in again.");
  expect(screen.queryByDisplayValue(contact.full_name)).toBeNull();
});
