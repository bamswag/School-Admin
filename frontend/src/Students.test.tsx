import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import App from "./App";

const route = "/app/students";
const list = "/api/v1/students/";
const student = {
  id: "00000000-0000-4000-8000-000000000001",
  student_number: "DEMO-001",
  legal_first_name: "Avery",
  legal_last_name: "Example",
  status: "active",
};
const southStudent = { ...student, id: "00000000-0000-4000-8000-000000000002", legal_first_name: "Robin" };
const north = {
  role: "admin_staff",
  organisation: { id: "north", code: "NORTH", name: "North Demo School", type: "institution" },
};
const south = {
  role: "read_only",
  organisation: { id: "south", code: "SOUTH", name: "South Demo School", type: "institution" },
};
const session = (memberships = [north, south]) => Response.json({
  authenticated: true, user: { id: "staff", email: "staff@example.invalid" }, memberships,
});
const page = (results = [student], more = {}) =>
  Response.json({ count: results.length, next: null, previous: null, results, ...more });
const fetchMock = vi.fn<typeof fetch>();
function wasRequested(path: string, code: string) {
  return fetchMock.mock.calls.some(([url, init]) =>
    url === path && new Headers(init?.headers).get("X-Organisation-Code") === code);
}

beforeEach(() => {
  window.history.replaceState(null, "", route);
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it.each(["institution_admin", "admin_staff"])("offers field settings in student results for %s", async role => {
  fetchMock.mockResolvedValueOnce(session([{ ...north, role }])).mockResolvedValueOnce(page())
    .mockResolvedValueOnce(Response.json({ version: 1, required_standard_fields: [], fields: [] }));
  render(<App />);
  await screen.findByRole("link", { name: "Avery Example" });
  const results = screen.getByRole("region", { name: "Student search results" });
  const link = within(results).getByRole("link", { name: "Edit fields" });
  expect(link.getAttribute("href")).toBe("/app/students/fields");
  expect(within(screen.getByRole("navigation", { name: "Institution navigation" }))
    .queryByRole("link", { name: "Student fields" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Card view" }));
  expect(within(results).getByRole("link", { name: "Edit fields" })).toBeTruthy();
  fireEvent.click(link);
  await screen.findByRole("heading", { name: "Student fields" });
});

it("keeps field settings reachable while results load or are empty, but hides them from readers", async () => {
  let finish!: (response: Response) => void;
  fetchMock.mockResolvedValueOnce(session([north]))
    .mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
  const rendered = render(<App />);
  await screen.findByText("Loading students…");
  expect(within(screen.getByRole("region", { name: "Student search results" }))
    .getByRole("link", { name: "Edit fields" })).toBeTruthy();
  await act(async () => finish(page([])));
  await screen.findByText("No students to display for this institution.");
  expect(screen.getByRole("link", { name: "Edit fields" })).toBeTruthy();
  rendered.unmount();
  window.history.replaceState(null, "", route);
  fetchMock.mockReset();
  fetchMock.mockResolvedValueOnce(session([south])).mockResolvedValueOnce(page([]));
  render(<App />);
  await screen.findByText("No students to display for this institution.");
  expect(screen.queryByRole("link", { name: "Edit fields" })).toBeNull();
});

it("shares scoped status, search and pagination between table and card views", async () => {
  fetchMock.mockResolvedValueOnce(session())
    .mockResolvedValueOnce(page([student], { count: 26, next: "?page=2" }))
    .mockResolvedValueOnce(page([student], { count: 26, next: "?page=2" }))
    .mockResolvedValueOnce(page([student], { count: 26, next: "?page=2" }))
    .mockResolvedValueOnce(page([southStudent], { count: 26, previous: "?page=1" }));
  render(<App />);
  await screen.findByRole("link", { name: "Avery Example" });
  fireEvent.change(screen.getByLabelText("Student status"), { target: { value: "active" } });
  await screen.findByRole("link", { name: "Avery Example" });
  fireEvent.change(screen.getByLabelText("Search students"), { target: { value: "Avery" } });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  await screen.findByRole("link", { name: "Avery Example" });
  fireEvent.click(screen.getByRole("button", { name: "Card view" }));
  expect(screen.queryByRole("table", { name: "Students" })).toBeNull();
  expect(screen.getByRole("link", { name: "Avery Example" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  await screen.findByRole("link", { name: "Robin Example" });
  expect(wasRequested(list + "?page=2&page_size=25&q=Avery&status=active", "NORTH")).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Table view" }));
  expect(screen.getByRole("table", { name: "Students" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Robin Example" })).toBeTruthy();
});

it("submits partial name words to the selected school and shares results across views", async () => {
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(page())
    .mockResolvedValueOnce(page([{ ...student, legal_first_name: "Morgan", legal_last_name: "Sample" }]));
  render(<App />);
  await screen.findByRole("link", { name: "Avery Example" });
  fireEvent.change(screen.getByLabelText("Search students"), { target: { value: "  Sam   Mor  " } });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  await screen.findByRole("link", { name: "Morgan Sample" });
  expect(wasRequested(list + "?page=1&page_size=25&q=Sam+++Mor", "NORTH")).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Card view" }));
  expect(screen.getByRole("link", { name: "Morgan Sample" })).toBeTruthy();
});

it("searches as staff type and does not restore a slower previous response", async () => {
  let finish!: (response: Response) => void;
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(page())
    .mockReturnValueOnce(new Promise(resolve => { finish = resolve; }))
    .mockResolvedValueOnce(page([southStudent]));
  render(<App />);
  await screen.findByRole("link", { name: "Avery Example" });
  const input = screen.getByLabelText("Search students");
  fireEvent.change(input, { target: { value: "Rob" } });
  expect(screen.queryByRole("link", { name: "Avery Example" })).toBeNull();
  await screen.findByText("Loading students…");
  await vi.waitFor(() => expect(wasRequested(list + "?page=1&page_size=25&q=Rob", "NORTH")).toBe(true));
  fireEvent.change(input, { target: { value: "Robin" } });
  await screen.findByRole("link", { name: "Robin Example" });
  await act(async () => finish(page([student])));
  expect(screen.queryByRole("link", { name: "Avery Example" })).toBeNull();
  expect(wasRequested(list + "?page=1&page_size=25&q=Robin", "NORTH")).toBe(true);
});

it("clears the search and returns to page one without a submit", async () => {
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(page([student], { count: 26, next: "?page=2" }))
    .mockResolvedValueOnce(page([student], { count: 26, previous: "?page=1" }))
    .mockResolvedValueOnce(page([southStudent]))
    .mockResolvedValueOnce(page([student]));
  render(<App />);
  await screen.findByRole("link", { name: "Avery Example" });
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  await vi.waitFor(() => expect(wasRequested(list + "?page=2&page_size=25", "NORTH")).toBe(true));
  const input = screen.getByLabelText("Search students");
  fireEvent.change(input, { target: { value: "Robin" } });
  await screen.findByRole("link", { name: "Robin Example" });
  expect(wasRequested(list + "?page=1&page_size=25&q=Robin", "NORTH")).toBe(true);
  fireEvent.change(input, { target: { value: "" } });
  await screen.findByRole("link", { name: "Avery Example" });
});

it("explains a search length error and retains the search for correction", async () => {
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(page())
    .mockResolvedValueOnce(Response.json({ q: "Search is too long." }, { status: 400 }));
  render(<App />);
  await screen.findByRole("link", { name: "Avery Example" });
  const input = screen.getByLabelText("Search students") as HTMLInputElement;
  fireEvent.change(input, { target: { value: "long query" } });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  expect((await screen.findByRole("alert")).textContent).toContain("Search is too long.");
  expect(input.value).toBe("long query");
});

it.each(["institution_admin", "admin_staff", "read_only"])("shows authorised student contact details in the profile for %s", async role => {
  window.history.replaceState(null, "", route + "/" + student.id);
  fetchMock.mockResolvedValueOnce(session([{ ...north, role }]))
    .mockResolvedValueOnce(Response.json({ ...student, version: 1, email: "student@example.invalid", phone: "+440000000001" }));
  render(<App />);
  await screen.findByRole("heading", { name: "Avery Example" });
  expect(screen.getByText("student@example.invalid")).toBeTruthy();
  expect(screen.getByText("+440000000001")).toBeTruthy();
  if (role === "read_only") expect(screen.queryByRole("link", { name: "Edit student" })).toBeNull();
  expect(wasRequested(list + student.id + "/", "NORTH")).toBe(true);
});

it("groups the full student profile and writer actions into labelled sections", async () => {
  window.history.replaceState(null, "", route + "/" + student.id);
  fetchMock.mockResolvedValueOnce(session([north])).mockResolvedValueOnce(Response.json({
    ...student, legal_middle_names: "Morgan", date_of_birth: "2004-01-02", version: 3,
    email: "student@example.invalid", city: "Exampletown", gender: null, emergency_contacts: [],
  }));
  render(<App />);
  await screen.findByRole("heading", { name: "Avery Morgan Example" });
  const information = screen.getByRole("region", { name: "Student information" });
  expect(information.textContent).toContain("Morgan");
  expect(information.textContent).toContain("Exampletown");
  expect(information.textContent).toContain("Gender");
  expect(information.textContent).toContain("Not provided");
  expect(screen.getByRole("region", { name: "Record activity" }).textContent).toContain("History");
  expect(screen.getByRole("region", { name: "Emergency contacts" })).toBeTruthy();
});

it("displays saved active and inactive custom values separately on profiles", async () => {
  window.history.replaceState(null, "", route + "/" + student.id);
  fetchMock.mockResolvedValueOnce(session([{ ...north, role: "read_only" }]))
    .mockResolvedValueOnce(Response.json({ ...student, version: 1, custom_field_values: [
      { id: "a", name: "Current level", type: "short_text", active: true, value: "Fictional" },
      { id: "b", name: "Former level", type: "short_text", active: false, value: "Historic" },
    ] }));
  render(<App />);
  const active = await screen.findByRole("region", { name: "Custom fields" });
  const inactive = screen.getByRole("region", { name: "Inactive fields" });
  expect(active.textContent).toContain("Fictional");
  expect(inactive.textContent).toContain("Historic");
  expect(screen.queryByRole("link", { name: "Edit student" })).toBeNull();
});

it("resets to page one when status changes and keeps the other filters", async () => {
  fetchMock.mockResolvedValueOnce(session())
    .mockResolvedValueOnce(page([student], { count: 26, next: "?page=2" }))
    .mockResolvedValueOnce(page([southStudent], { count: 26, previous: "?page=1" }))
    .mockResolvedValueOnce(page([], { count: 0 }));
  render(<App />);
  await screen.findByRole("link", { name: "Avery Example" });
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  await screen.findByRole("link", { name: "Robin Example" });
  fireEvent.change(screen.getByLabelText("Student status"), { target: { value: "withdrawn" } });
  await screen.findByText("No students match your filters.");
  expect(wasRequested(list + "?page=1&page_size=25&status=withdrawn", "NORTH")).toBe(true);
});

it("discards a delayed filtered card response when changing institutions", async () => {
  let finish!: (response: Response) => void;
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(page())
    .mockReturnValueOnce(new Promise(resolve => { finish = resolve; }))
    .mockResolvedValueOnce(session()).mockResolvedValueOnce(page([southStudent]));
  render(<App />);
  await screen.findByRole("link", { name: "Avery Example" });
  fireEvent.click(screen.getByRole("button", { name: "Card view" }));
  fireEvent.change(screen.getByLabelText("Student status"), { target: { value: "completed" } });
  await screen.findByText("Loading students…");
  fireEvent.change(screen.getByLabelText("Institution"), { target: { value: "SOUTH" } });
  await screen.findByRole("link", { name: "Robin Example" });
  await act(async () => finish(page([student])));
  expect(screen.queryByText("Avery Example")).toBeNull();
  expect(fetchMock.mock.calls[2][1]?.signal?.aborted).toBe(true);
  expect((screen.getByLabelText("Student status") as HTMLSelectElement).value).toBe("");
  expect(screen.queryByRole("link", { name: "New student" })).toBeNull();
});

it("changes page size, returns to page one, and preserves search and archive filters", async () => {
  fetchMock.mockResolvedValueOnce(session())
    .mockResolvedValueOnce(page([student], { count: 76, next: "?page=2&page_size=25" }))
    .mockResolvedValueOnce(page([student], { count: 76, next: "?page=2&page_size=25" }))
    .mockResolvedValueOnce(page([student], { count: 76, next: "?page=2&page_size=25" }))
    .mockResolvedValueOnce(page([southStudent], { count: 76, previous: "?page=1&page_size=25" }))
    .mockResolvedValueOnce(page([student], { count: 76, next: "?page=2&page_size=25" }));
  render(<App />);
  await screen.findByRole("link", { name: "Avery Example" });
  const size = screen.getByLabelText("Students per page") as HTMLSelectElement;
  expect(size.value).toBe("25");
  fireEvent.click(screen.getByLabelText("Include archived students"));
  await screen.findByRole("link", { name: "Avery Example" });
  fireEvent.change(screen.getByLabelText("Search students"), { target: { value: "Avery" } });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  await screen.findByRole("link", { name: "Avery Example" });
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  await screen.findByRole("link", { name: "Robin Example" });
  fireEvent.change(size, { target: { value: "50" } });
  await screen.findByRole("link", { name: "Avery Example" });
  expect(wasRequested(list + "?page=1&page_size=50&q=Avery&include_archived=true", "NORTH")).toBe(true);
  expect(screen.getByText("Page 1 of 2")).toBeTruthy();
});

it("ignores a delayed page-size response after changing schools", async () => {
  let complete!: (value: Response) => void;
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(page())
    .mockReturnValueOnce(new Promise(resolve => { complete = resolve; }))
    .mockResolvedValueOnce(session()).mockResolvedValueOnce(page([southStudent]));
  render(<App />);
  await screen.findByRole("link", { name: "Avery Example" });
  fireEvent.change(screen.getByLabelText("Students per page"), { target: { value: "50" } });
  await screen.findByText("Loading students…");
  fireEvent.change(screen.getByLabelText("Institution"), { target: { value: "SOUTH" } });
  await screen.findByRole("link", { name: "Robin Example" });
  await act(async () => { complete(page([student])); });
  expect(screen.queryByText("Avery Example")).toBeNull();
  expect((screen.getByLabelText("Students per page") as HTMLSelectElement).value).toBe("25");
  expect(wasRequested(list + "?page=1&page_size=25", "SOUTH")).toBe(true);
  expect(fetchMock.mock.calls[2][1]?.signal?.aborted).toBe(true);
});

it("navigates to the Students table from the authenticated dashboard", async () => {
  window.history.replaceState(null, "", "/app/dashboard");
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(page()).mockResolvedValueOnce(page()).mockResolvedValueOnce(page());
  render(<App />);
  fireEvent.click(await screen.findByRole("link", { name: "Students" }));
  await screen.findByRole("table", { name: "Students" });
  expect(window.location.pathname).toBe(route);
  expect(wasRequested(list + "?page=1&page_size=25", "NORTH")).toBe(true);
});

it("loads pages through the scope, resets for search, and opens read-only detail", async () => {
  fetchMock.mockResolvedValueOnce(session())
    .mockResolvedValueOnce(page([student], { count: 26, next: "https://ignored.invalid/" }))
    .mockResolvedValueOnce(page([southStudent], { count: 26, previous: "?page=1&page_size=25" }))
    .mockResolvedValueOnce(page())
    .mockResolvedValueOnce(Response.json({ ...student, email: "avery@example.invalid" }))
    .mockResolvedValueOnce(page());
  render(<App />);
  await screen.findByRole("link", { name: "Avery Example" });
  expect(screen.getByRole("columnheader", { name: "Student number" })).toBeTruthy();
  expect(screen.getByText("Page 1 of 2")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  await screen.findByRole("link", { name: "Robin Example" });
  expect(wasRequested(list + "?page=2&page_size=25", "NORTH")).toBe(true);
  fireEvent.change(screen.getByLabelText("Search students"), { target: { value: " Avery & Co " } });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  fireEvent.click(await screen.findByRole("link", { name: "Avery Example" }));
  await screen.findByRole("heading", { name: "Avery Example" });
  expect(screen.getByText("avery@example.invalid")).toBeTruthy();
  expect(screen.queryByText("Date of birth")).toBeNull();
  expect(wasRequested(list + "?page=1&page_size=25&q=Avery+%26+Co", "NORTH")).toBe(true);
  expect(wasRequested(list + student.id + "/", "NORTH")).toBe(true);
  fireEvent.click(screen.getByRole("link", { name: "Back to students" }));
  await screen.findByRole("table", { name: "Students" });
  expect(screen.getByText("Page 1 of 1")).toBeTruthy();
});

it("distinguishes loading, an empty institution, no search results and retry", async () => {
  let complete!: (value: Response) => void;
  fetchMock.mockResolvedValueOnce(session()).mockReturnValueOnce(new Promise((resolve) => { complete = resolve; }))
    .mockRejectedValueOnce(new TypeError("offline"))
    .mockResolvedValueOnce(page([]));
  render(<App />);
  await screen.findByText("Loading students…");
  await act(async () => { complete(page([])); });
  await screen.findByText("No students to display for this institution.");
  fireEvent.change(screen.getByLabelText("Search students"), { target: { value: "fictional" } });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  await screen.findByText("Could not load students. Try again.");
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  await screen.findByText("No students match your search.");
});

it("uses a generic unavailable state for a direct detail lookup", async () => {
  window.history.replaceState(null, "", route + "/" + student.id);
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(new Response(null, { status: 404 }));
  render(<App />);
  await screen.findByText("This student record is unavailable.");
  expect(screen.getByRole("link", { name: "Back to students" })).toBeTruthy();
  expect(screen.queryByText("Avery Example")).toBeNull();
});

it("does not send a request for a malformed student link", async () => {
  window.history.replaceState(null, "", route + "/invalid%2Fhistory");
  fetchMock.mockResolvedValueOnce(session());
  render(<App />);
  await screen.findByText("This student record is unavailable.");
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it("clears rows on school switch, rejects delayed old-school pages, and resets pagination", async () => {
  let complete!: (value: Response) => void;
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(page([student], { count: 26, next: "?page=2&page_size=25" }))
    .mockReturnValueOnce(new Promise((resolve) => { complete = resolve; }))
    .mockResolvedValueOnce(session()).mockResolvedValueOnce(page([southStudent]));
  render(<App />);
  await screen.findByRole("link", { name: "Avery Example" });
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  await screen.findByText("Loading students…");
  fireEvent.change(screen.getByLabelText("Institution"), { target: { value: "SOUTH" } });
  await screen.findByRole("link", { name: "Robin Example" });
  await act(async () => { complete(page([student])); });
  expect(screen.queryByText("Avery Example")).toBeNull();
  expect(screen.getByText("Page 1 of 1")).toBeTruthy();
  expect(wasRequested(list + "?page=1&page_size=25", "SOUTH")).toBe(true);
  expect(fetchMock.mock.calls[2][1]?.signal?.aborted).toBe(true);
});

it("clears a denied detail on revocation and starts a fresh list for the remaining school", async () => {
  window.history.replaceState(null, "", route + "/" + student.id);
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(new Response(null, { status: 403 }))
    .mockResolvedValueOnce(session([south])).mockResolvedValueOnce(page([southStudent]));
  render(<App />);
  await screen.findByRole("link", { name: "Robin Example" });
  expect(window.location.pathname).toBe(route);
  expect(screen.queryByRole("option", { name: "North Demo School" })).toBeNull();
  expect(screen.queryByText("Avery Example")).toBeNull();
  expect(wasRequested(list + student.id + "/", "SOUTH")).toBe(false);
});

it("shows a permission state without automatically retrying a denied request in the same school", async () => {
  fetchMock.mockResolvedValueOnce(session()).mockResolvedValueOnce(new Response(null, { status: 403 }))
    .mockResolvedValueOnce(session());
  render(<App />);
  await screen.findByText("You do not have permission for that action.");
  expect(fetchMock).toHaveBeenCalledTimes(3);
  expect(screen.queryByRole("table")).toBeNull();
});

it("drops a delayed detail response when switching institutions", async () => {
  let complete!: (value: Response) => void;
  window.history.replaceState(null, "", route + "/" + student.id);
  fetchMock.mockResolvedValueOnce(session()).mockReturnValueOnce(new Promise((resolve) => { complete = resolve; }))
    .mockResolvedValueOnce(session()).mockResolvedValueOnce(page([southStudent]));
  render(<App />);
  await screen.findByText("Loading student record…");
  fireEvent.change(screen.getByLabelText("Institution"), { target: { value: "SOUTH" } });
  await screen.findByRole("link", { name: "Robin Example" });
  await act(async () => { complete(Response.json(student)); });
  expect(window.location.pathname).toBe(route);
  expect(screen.queryByText("Avery Example")).toBeNull();
  expect(wasRequested(list + student.id + "/", "SOUTH")).toBe(false);
});

it("does not restore a detail URL from an expired session after a different user signs in", async () => {
  window.history.replaceState(null, "", route + "/" + student.id);
  fetchMock.mockResolvedValueOnce(session())
    .mockResolvedValueOnce(new Response(null, { status: 403 }))
    .mockResolvedValueOnce(Response.json({ authenticated: false, user: null, memberships: [] }))
    .mockResolvedValueOnce(Response.json({
      authenticated: true, user: { id: "other", email: "other@example.invalid" }, memberships: [south],
    }));
  render(<App />);
  await screen.findByText("Your session expired. Sign in again.");
  fireEvent.change(screen.getByLabelText("Email address"), { target: { value: "other@example.invalid" } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: "synthetic" } });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
  await screen.findByRole("heading", { name: "South Demo School" });
  expect(window.location.pathname).toBe("/app/dashboard");
  expect(wasRequested(list + student.id + "/", "SOUTH")).toBe(false);
});
