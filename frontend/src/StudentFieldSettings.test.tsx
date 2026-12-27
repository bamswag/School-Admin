import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import App from "./App";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it("keeps standard-field changes in a draft until explicitly saved", async () => {
  window.history.replaceState(null, "", "/app/students/fields");
  let finish!: (response: Response) => void;
  const fetcher = vi.fn().mockResolvedValueOnce(Response.json({ authenticated: true,
    user: { id: "staff", email: "staff@example.invalid" }, memberships: [{ role: "admin_staff",
      organisation: { id: "SRA", code: "SRA", name: "SRA Demo", type: "institution" } }] }))
    .mockResolvedValueOnce(Response.json({ version: 4, required_standard_fields: [], fields: [] }))
    .mockImplementationOnce(() => new Promise<Response>(resolve => { finish = resolve; }))
    .mockResolvedValueOnce(Response.json({ version: 5, required_standard_fields: ["email"], fields: [] }));
  vi.stubGlobal("fetch", fetcher);
  render(<App />);
  const section = await screen.findByRole("region", { name: "Standard fields" });
  expect(within(section).getAllByText("Required", { selector: "span" })).toHaveLength(3);
  for (const name of ["Legal first name", "Legal last name", "Date of birth"]) {
    const locked = within(section).getByRole("checkbox", { name: `${name}: always required` }) as HTMLInputElement;
    expect(locked.checked).toBe(true);
    expect(locked.disabled).toBe(true);
  }
  const email = within(section).getByRole("checkbox", { name: /Email address/ });
  fireEvent.click(email);
  expect(fetcher).toHaveBeenCalledTimes(2);
  expect(within(section).getByText(/unsaved changes/i)).toBeTruthy();
  fireEvent.click(within(section).getByRole("button", { name: "Save changes" }));
  expect(fetcher).toHaveBeenCalledTimes(3);
  const request = fetcher.mock.calls[2][1] as RequestInit;
  expect(JSON.parse(String(request.body))).toEqual({ version: 4, required_standard_fields: ["email"] });
  expect(screen.queryByText("Student field settings saved.")).toBeNull();
  finish(Response.json({ version: 5, required_standard_fields: ["email"], fields: [] }));
  await screen.findByText("Student field settings saved.");
  expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Student fields" }));
});

it("preserves an unsaved standard-field draft after a stale conflict", async () => {
  window.history.replaceState(null, "", "/app/students/fields");
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(Response.json({ authenticated: true,
    user: { id: "staff", email: "staff@example.invalid" }, memberships: [{ role: "admin_staff",
      organisation: { id: "SRA", code: "SRA", name: "SRA Demo", type: "institution" } }] }))
    .mockResolvedValueOnce(Response.json({ version: 1, required_standard_fields: [], fields: [] }))
    .mockResolvedValueOnce(Response.json({ detail: "Changed" }, { status: 409 })));
  render(<App />);
  const email = await screen.findByRole("checkbox", { name: /Email address/ });
  fireEvent.click(email);
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
  await screen.findByText(/settings changed/i);
  expect((email as HTMLInputElement).checked).toBe(true);
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  fireEvent.click(screen.getByRole("button", { name: "Reload settings" }));
  expect((email as HTMLInputElement).checked).toBe(true);
  confirm.mockRestore();
});

it("warns before leaving a standard-field draft and retains it after a network error", async () => {
  window.history.replaceState(null, "", "/app/students/fields");
  const fetcher = vi.fn().mockResolvedValueOnce(Response.json({ authenticated: true,
    user: { id: "staff", email: "staff@example.invalid" }, memberships: [
      { role: "admin_staff", organisation: { id: "SRA", code: "SRA", name: "SRA Demo", type: "institution" } },
      { role: "admin_staff", organisation: { id: "BRS", code: "BRS", name: "BRS Demo", type: "institution" } },
    ] })).mockResolvedValueOnce(Response.json({ version: 1, required_standard_fields: [], fields: [] }))
    .mockRejectedValueOnce(new TypeError("Network unavailable"));
  vi.stubGlobal("fetch", fetcher);
  render(<App />);
  const email = await screen.findByRole("checkbox", { name: /Email address/ });
  fireEvent.click(email);
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  fireEvent.change(screen.getByLabelText("Institution"), { target: { value: "BRS" } });
  expect(confirm).toHaveBeenCalled();
  expect((screen.getByLabelText("Institution") as HTMLSelectElement).value).toBe("SRA");
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
  await screen.findByText(/could not save these settings/i);
  expect((email as HTMLInputElement).checked).toBe(true);
  expect(screen.getByRole("button", { name: "Save changes" }).matches(":disabled")).toBe(false);
  confirm.mockRestore();
});

it("shows active and inactive fields without summary cards", async () => {
  window.history.replaceState(null, "", "/app/students/fields");
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(Response.json({ authenticated: true,
    user: { id: "staff", email: "staff@example.invalid" }, memberships: [{ role: "admin_staff",
      organisation: { id: "SRA", code: "SRA", name: "SRA Demo", type: "institution" } }] }))
    .mockResolvedValueOnce(Response.json({ version: 1, required_standard_fields: [], fields: [
      { id: "1", name: "Active field", type: "short_text", active: true, required: true, options: [], version: 1 },
      { id: "2", name: "Inactive field", type: "date", active: false, required: true, options: [], version: 1 },
    ] })));
  render(<App />);
  await screen.findByRole("heading", { name: "Student fields" });
  expect(await screen.findByText("Active field")).toBeTruthy();
  expect(screen.getByText("Inactive field")).toBeTruthy();
  for (const name of ["Active field", "Inactive field"]) {
    expect(screen.getByRole("button", { name: `Edit ${name}` }).textContent).toBe("Edit field");
    expect(screen.getByRole("button", { name: `Delete ${name}` }).textContent).toBe("Delete field");
  }
  expect(screen.queryByRole("heading", { name: "Total custom fields" })).toBeNull();
  expect(screen.queryByRole("heading", { name: "Active fields" })).toBeNull();
  expect(screen.queryByRole("heading", { name: "Required custom fields" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Add custom field" }));
  expect(screen.getByLabelText("Field name")).toBeTruthy();
});

it("confirms before deleting a field and sends the scoped settings version", async () => {
  window.history.replaceState(null, "", "/app/students/fields");
  const fields = [{ id: "1", name: "Level", type: "short_text", active: true, required: false, options: [], version: 1 }];
  const fetcher = vi.fn().mockResolvedValueOnce(Response.json({ authenticated: true,
    user: { id: "staff", email: "staff@example.invalid" }, memberships: [{ role: "admin_staff",
      organisation: { id: "SRA", code: "SRA", name: "SRA Demo", type: "institution" } }] }))
    .mockResolvedValueOnce(Response.json({ version: 3, required_standard_fields: [], fields }))
    .mockResolvedValueOnce(Response.json({ deleted: true }))
    .mockResolvedValueOnce(Response.json({ version: 4, required_standard_fields: [], fields: [] }));
  vi.stubGlobal("fetch", fetcher);
  render(<App />);
  const trigger = await screen.findByRole("button", { name: "Delete Level" });
  fireEvent.click(trigger);
  let dialog = screen.getByRole("dialog", { name: "Delete field?" });
  expect(within(dialog).getByText("Level")).toBeTruthy();
  expect(dialog.textContent).toMatch(/permanently remove.*audit history and backups/i);
  expect(document.activeElement).toBe(within(dialog).getByRole("button", { name: "Cancel" }));
  expect(fetcher).toHaveBeenCalledTimes(2);
  fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
  expect(screen.queryByRole("dialog", { name: "Delete field?" })).toBeNull();
  expect(document.activeElement).toBe(trigger);
  fireEvent.click(trigger);
  dialog = screen.getByRole("dialog", { name: "Delete field?" });
  fireEvent(dialog, new Event("cancel", { cancelable: true }));
  expect(screen.queryByRole("dialog", { name: "Delete field?" })).toBeNull();
  expect(fetcher).toHaveBeenCalledTimes(2);
  fireEvent.click(trigger);
  fireEvent.click(within(screen.getByRole("dialog", { name: "Delete field?" })).getByRole("button", { name: "Delete field" }));
  await screen.findByText("Student field settings saved.");
  const request = fetcher.mock.calls[2][1] as RequestInit;
  expect(request.method).toBe("DELETE");
  expect(JSON.parse(String(request.body))).toEqual({ version: 3 });
  expect(new Headers(request.headers).get("X-Organisation-Code")).toBe("SRA");
});

it("ignores a delayed deletion response after switching schools", async () => {
  window.history.replaceState(null, "", "/app/students/fields");
  let finish!: (response: Response) => void;
  const session = { authenticated: true, user: { id: "staff", email: "staff@example.invalid" }, memberships: [
    { role: "admin_staff", organisation: { id: "SRA", code: "SRA", name: "SRA Demo", type: "institution" } },
    { role: "admin_staff", organisation: { id: "BRS", code: "BRS", name: "BRS Demo", type: "institution" } },
  ] };
  const fetcher = vi.fn().mockResolvedValueOnce(Response.json(session))
    .mockResolvedValueOnce(Response.json({ version: 1, required_standard_fields: [], fields: [
      { id: "sra", name: "SRA field", type: "short_text", active: true, required: false, options: [], version: 1 },
    ] })).mockImplementationOnce(() => new Promise<Response>(resolve => { finish = resolve; }))
    .mockResolvedValueOnce(Response.json(session))
    .mockResolvedValueOnce(Response.json({ version: 1, required_standard_fields: [], fields: [
      { id: "brs", name: "BRS field", type: "short_text", active: true, required: false, options: [], version: 1 },
    ] }));
  vi.stubGlobal("fetch", fetcher);
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Delete SRA field" }));
  fireEvent.click(within(screen.getByRole("dialog", { name: "Delete field?" })).getByRole("button", { name: "Delete field" }));
  fireEvent.change(screen.getByLabelText("Institution"), { target: { value: "BRS" } });
  await screen.findByText("BRS field");
  finish(Response.json({ deleted: true }));
  expect(screen.queryByText("SRA field")).toBeNull();
  expect(screen.queryByText("Student field settings saved.")).toBeNull();
  expect(screen.getByText("BRS field")).toBeTruthy();
  confirm.mockRestore();
});

it("reports a network failure without claiming deletion succeeded", async () => {
  window.history.replaceState(null, "", "/app/students/fields");
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(Response.json({ authenticated: true,
    user: { id: "staff", email: "staff@example.invalid" }, memberships: [{ role: "admin_staff",
      organisation: { id: "SRA", code: "SRA", name: "SRA Demo", type: "institution" } }] }))
    .mockResolvedValueOnce(Response.json({ version: 1, required_standard_fields: [], fields: [
      { id: "1", name: "Level", type: "short_text", active: true, required: false, options: [], version: 1 },
    ] })).mockRejectedValueOnce(new TypeError("Network unavailable")));
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Delete Level" }));
  fireEvent.click(within(screen.getByRole("dialog", { name: "Delete field?" })).getByRole("button", { name: "Delete field" }));
  expect((await screen.findByRole("alert")).textContent).toMatch(/could not confirm.*reload settings/i);
  expect(screen.getByRole("button", { name: "Reload settings" })).toBeTruthy();
  expect((screen.getByRole("button", { name: "Delete Level" }) as HTMLButtonElement).disabled).toBe(true);
  expect(screen.queryByText("Student field settings saved.")).toBeNull();
  expect(screen.getByText("Level")).toBeTruthy();
});

it("denies the settings screen to read-only staff", async () => {
  window.history.replaceState(null, "", "/app/students/fields");
  const fetcher = vi.fn().mockResolvedValueOnce(Response.json({ authenticated: true,
    user: { id: "staff", email: "staff@example.invalid" }, memberships: [{ role: "read_only",
      organisation: { id: "SRA", code: "SRA", name: "SRA Demo", type: "institution" } }] }));
  vi.stubGlobal("fetch", fetcher);
  render(<App />);
  await screen.findByText("You do not have permission to configure student fields.");
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole("button", { name: "Add custom field" })).toBeNull();
});

it("opens the custom field editor as a dialog and confirms before discarding a draft", async () => {
  window.history.replaceState(null, "", "/app/students/fields");
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(Response.json({ authenticated: true,
    user: { id: "staff", email: "staff@example.invalid" }, memberships: [{ role: "admin_staff",
      organisation: { id: "SRA", code: "SRA", name: "SRA Demo", type: "institution" } }] }))
    .mockResolvedValueOnce(Response.json({ version: 1, required_standard_fields: [], fields: [] })));
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Add custom field" }));
  const dialog = screen.getByRole("dialog", { name: "Add custom field" });
  expect(within(dialog).getByLabelText("Field name")).toBe(document.activeElement);
  fireEvent.change(within(dialog).getByLabelText("Field name"), { target: { value: "Draft" } });
  const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
  fireEvent(dialog, new Event("cancel", { cancelable: true }));
  expect(screen.getByRole("dialog", { name: "Add custom field" })).toBeTruthy();
  fireEvent(dialog, new Event("cancel", { cancelable: true }));
  expect(screen.queryByRole("dialog", { name: "Add custom field" })).toBeNull();
  confirm.mockRestore();
});

it.each([["short_text", "Short text"], ["date", "Date"], ["number", "Number"]])(
  "lets staff choose %s as the input type", async (value, label) => {
    window.history.replaceState(null, "", "/app/students/fields");
    const fetcher = vi.fn().mockResolvedValueOnce(Response.json({ authenticated: true,
      user: { id: "staff", email: "staff@example.invalid" }, memberships: [{ role: "admin_staff",
        organisation: { id: "SRA", code: "SRA", name: "SRA Demo", type: "institution" } }] }))
      .mockResolvedValueOnce(Response.json({ version: 1, required_standard_fields: [], fields: [] }))
      .mockResolvedValueOnce(Response.json({ id: "new" }))
      .mockResolvedValueOnce(Response.json({ version: 2, required_standard_fields: [], fields: [] }));
    vi.stubGlobal("fetch", fetcher);
    render(<App />);
    fireEvent.click(await screen.findByRole("button", { name: "Add custom field" }));
    expect(screen.getByText("Choose the kind of answer staff will enter.")).toBeTruthy();
    expect(screen.getByRole("option", { name: label })).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Field name"), { target: { value: "Synthetic field" } });
    fireEvent.change(screen.getByLabelText("Field type"), { target: { value } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await screen.findByText("Student field settings saved.");
    expect(JSON.parse(String((fetcher.mock.calls[2][1] as RequestInit).body)).type).toBe(value);
  },
);

it("preserves unsaved dropdown options when the field type is changed and changed back", async () => {
  window.history.replaceState(null, "", "/app/students/fields");
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(Response.json({ authenticated: true,
    user: { id: "staff", email: "staff@example.invalid" }, memberships: [{ role: "admin_staff",
      organisation: { id: "SRA", code: "SRA", name: "SRA Demo", type: "institution" } }] }))
    .mockResolvedValueOnce(Response.json({ version: 1, required_standard_fields: [], fields: [] })));
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Add custom field" }));
  fireEvent.change(screen.getByLabelText("Field type"), { target: { value: "dropdown" } });
  fireEvent.change(screen.getByLabelText("Option 1"), { target: { value: "One" } });
  fireEvent.click(screen.getByRole("button", { name: "Add option" }));
  fireEvent.change(screen.getByLabelText("Option 2"), { target: { value: "Two" } });
  fireEvent.change(screen.getByLabelText("Field type"), { target: { value: "date" } });
  fireEvent.change(screen.getByLabelText("Field type"), { target: { value: "dropdown" } });
  expect((screen.getByLabelText("Option 1") as HTMLInputElement).value).toBe("One");
  expect((screen.getByLabelText("Option 2") as HTMLInputElement).value).toBe("Two");
});

it("retains existing dropdown options while changing the edit draft type", async () => {
  window.history.replaceState(null, "", "/app/students/fields");
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(Response.json({ authenticated: true,
    user: { id: "staff", email: "staff@example.invalid" }, memberships: [{ role: "admin_staff",
      organisation: { id: "SRA", code: "SRA", name: "SRA Demo", type: "institution" } }] }))
    .mockResolvedValueOnce(Response.json({ version: 1, required_standard_fields: [], fields: [
      { id: "1", name: "Level", type: "dropdown", active: true, required: false, options: ["One", "Two"], version: 1 },
    ] })));
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Edit Level" }));
  fireEvent.click(screen.getByRole("button", { name: "Add option" }));
  fireEvent.change(screen.getByLabelText("Option 3"), { target: { value: "Three" } });
  fireEvent.change(screen.getByLabelText("Field type"), { target: { value: "date" } });
  fireEvent.change(screen.getByLabelText("Field type"), { target: { value: "dropdown" } });
  expect((screen.getByLabelText("Option 1") as HTMLInputElement).value).toBe("One");
  expect((screen.getByLabelText("Option 2") as HTMLInputElement).value).toBe("Two");
  expect((screen.getByLabelText("Option 3") as HTMLInputElement).value).toBe("Three");
});

it("stops offering an existing option and saves the remaining choices", async () => {
  window.history.replaceState(null, "", "/app/students/fields");
  const fetcher = vi.fn().mockResolvedValueOnce(Response.json({ authenticated: true,
    user: { id: "staff", email: "staff@example.invalid" }, memberships: [{ role: "admin_staff",
      organisation: { id: "SRA", code: "SRA", name: "SRA Demo", type: "institution" } }] }))
    .mockResolvedValueOnce(Response.json({ version: 2, required_standard_fields: [], fields: [
      { id: "1", name: "Level", type: "dropdown", active: true, required: false, options: ["One", "Two"], version: 1 },
    ] })).mockResolvedValueOnce(Response.json({ id: "1" }))
    .mockResolvedValueOnce(Response.json({ version: 3, required_standard_fields: [], fields: [] }));
  vi.stubGlobal("fetch", fetcher);
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Edit Level" }));
  expect(screen.getByText(/removing an option keeps answers already saved/i)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Remove option 1" }));
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Add option" }));
  expect((screen.getByLabelText("Option 1") as HTMLInputElement).value).toBe("Two");
  fireEvent.click(screen.getByRole("button", { name: "Add option" }));
  expect(document.activeElement).toBe(screen.getByLabelText("Option 2"));
  fireEvent.change(screen.getByLabelText("Option 2"), { target: { value: "Two" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(screen.getByRole("alert").textContent).toContain("Each dropdown option must be different");
  expect(fetcher).toHaveBeenCalledTimes(2);
  fireEvent.change(screen.getByLabelText("Option 2"), { target: { value: " Three " } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await screen.findByText("Student field settings saved.");
  expect(JSON.parse(String((fetcher.mock.calls[2][1] as RequestInit).body))).toMatchObject({
    version: 2, type: "dropdown", options: ["Two", "Three"],
  });
});

it("keeps the draft on a stale settings conflict and asks before reloading", async () => {
  window.history.replaceState(null, "", "/app/students/fields");
  const fetcher = vi.fn().mockResolvedValueOnce(Response.json({ authenticated: true,
    user: { id: "staff", email: "staff@example.invalid" }, memberships: [{ role: "admin_staff",
      organisation: { id: "SRA", code: "SRA", name: "SRA Demo", type: "institution" } }] }))
    .mockResolvedValueOnce(Response.json({ version: 1, required_standard_fields: [], fields: [] }))
    .mockResolvedValueOnce(Response.json({ detail: "Changed" }, { status: 409 }))
    .mockResolvedValueOnce(Response.json({ version: 2, required_standard_fields: [], fields: [] }));
  vi.stubGlobal("fetch", fetcher);
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Add custom field" }));
  fireEvent.change(screen.getByLabelText("Field name"), { target: { value: "Rider level" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await screen.findByText(/settings changed/i);
  expect((screen.getByLabelText("Field name") as HTMLInputElement).value).toBe("Rider level");
  const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
  fireEvent.click(screen.getByRole("button", { name: "Reload settings" }));
  expect((screen.getByLabelText("Field name") as HTMLInputElement).value).toBe("Rider level");
  fireEvent.click(screen.getByRole("button", { name: "Reload settings" }));
  await screen.findByRole("button", { name: "Add custom field" });
  expect(screen.queryByLabelText("Field name")).toBeNull();
  confirm.mockRestore();
});

it("locks the form during a save and ignores a response after leaving the screen", async () => {
  window.history.replaceState(null, "", "/app/students/fields");
  let finish!: (response: Response) => void;
  const fetcher = vi.fn().mockResolvedValueOnce(Response.json({ authenticated: true,
    user: { id: "staff", email: "staff@example.invalid" }, memberships: [{ role: "admin_staff",
      organisation: { id: "SRA", code: "SRA", name: "SRA Demo", type: "institution" } }] }))
    .mockResolvedValueOnce(Response.json({ version: 1, required_standard_fields: [], fields: [] }))
    .mockImplementationOnce(() => new Promise<Response>(resolve => { finish = resolve; }))
    .mockResolvedValue(Response.json({ count: 0, next: null, previous: null, results: [] }));
  vi.stubGlobal("fetch", fetcher);
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Add custom field" }));
  fireEvent.change(screen.getByLabelText("Field name"), { target: { value: "Rider level" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(screen.getByLabelText("Field name").matches(":disabled")).toBe(true);
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
  fireEvent.click(screen.getByRole("link", { name: "Students" }));
  finish(Response.json({ version: 2 }));
  await screen.findByRole("heading", { name: "Students" });
  expect(screen.queryByLabelText("Field name")).toBeNull();
  confirm.mockRestore();
});

it("clears the settings draft and ignores an old save after switching schools", async () => {
  window.history.replaceState(null, "", "/app/students/fields");
  let finish!: (response: Response) => void;
  const session = { authenticated: true,
    user: { id: "staff", email: "staff@example.invalid" }, memberships: [
      { role: "admin_staff", organisation: { id: "SRA", code: "SRA", name: "SRA Demo", type: "institution" } },
      { role: "admin_staff", organisation: { id: "BRS", code: "BRS", name: "BRS Demo", type: "institution" } },
    ] };
  const fetcher = vi.fn().mockResolvedValueOnce(Response.json(session))
    .mockResolvedValueOnce(Response.json({ version: 1, required_standard_fields: [], fields: [] }))
    .mockImplementationOnce(() => new Promise<Response>(resolve => { finish = resolve; }))
    .mockResolvedValueOnce(Response.json(session))
    .mockResolvedValueOnce(Response.json({ version: 1, required_standard_fields: [], fields: [
      { id: "brs", name: "BRS field", type: "date", active: true, required: false, options: [], version: 1 },
    ] }));
  vi.stubGlobal("fetch", fetcher);
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Add custom field" }));
  fireEvent.change(screen.getByLabelText("Field name"), { target: { value: "SRA draft" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
  fireEvent.change(screen.getByLabelText("Institution"), { target: { value: "BRS" } });
  await screen.findByText("BRS field");
  finish(Response.json({ version: 2 }));
  expect(screen.queryByDisplayValue("SRA draft")).toBeNull();
  expect(screen.getByText("BRS field")).toBeTruthy();
  confirm.mockRestore();
});

it("clears the settings draft when the save reports lost access", async () => {
  window.history.replaceState(null, "", "/app/students/fields");
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(Response.json({ authenticated: true,
    user: { id: "staff", email: "staff@example.invalid" }, memberships: [{ role: "admin_staff",
      organisation: { id: "SRA", code: "SRA", name: "SRA Demo", type: "institution" } }] }))
    .mockResolvedValueOnce(Response.json({ version: 1, required_standard_fields: [], fields: [] }))
    .mockResolvedValueOnce(Response.json({ detail: "Forbidden" }, { status: 403 }))
    .mockResolvedValueOnce(Response.json({ authenticated: false, user: null, memberships: [] })));
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Add custom field" }));
  fireEvent.change(screen.getByLabelText("Field name"), { target: { value: "Private draft" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await screen.findByRole("heading", { name: "Sign in" });
  expect(screen.queryByDisplayValue("Private draft")).toBeNull();
});

it("retains a field draft after a network failure", async () => {
  window.history.replaceState(null, "", "/app/students/fields");
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(Response.json({ authenticated: true,
    user: { id: "staff", email: "staff@example.invalid" }, memberships: [{ role: "admin_staff",
      organisation: { id: "SRA", code: "SRA", name: "SRA Demo", type: "institution" } }] }))
    .mockResolvedValueOnce(Response.json({ version: 1, required_standard_fields: [], fields: [] }))
    .mockRejectedValueOnce(new TypeError("Network unavailable")));
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Add custom field" }));
  fireEvent.change(screen.getByLabelText("Field name"), { target: { value: "Draft field" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await screen.findByText(/could not save these settings/i);
  expect((screen.getByLabelText("Field name") as HTMLInputElement).value).toBe("Draft field");
  expect(screen.getByRole("button", { name: "Save" }).matches(":disabled")).toBe(false);
});

it("moves focus into the field form and announces a successful save", async () => {
  window.history.replaceState(null, "", "/app/students/fields");
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(Response.json({ authenticated: true,
    user: { id: "staff", email: "staff@example.invalid" }, memberships: [{ role: "admin_staff",
      organisation: { id: "SRA", code: "SRA", name: "SRA Demo", type: "institution" } }] }))
    .mockResolvedValueOnce(Response.json({ version: 1, required_standard_fields: [], fields: [] }))
    .mockResolvedValueOnce(Response.json({ id: "field" }))
    .mockResolvedValueOnce(Response.json({ version: 2, required_standard_fields: [], fields: [] })));
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Add custom field" }));
  expect(document.activeElement).toBe(screen.getByLabelText("Field name"));
  fireEvent.change(screen.getByLabelText("Field name"), { target: { value: "Synthetic" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await screen.findByText("Student field settings saved.");
  expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Student fields" }));
});
