import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { createRef } from "react";
import { Dashboard } from "./Dashboard";
import { InstitutionScope } from "./session";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const page = (count: number) => Response.json({ count, next: null, previous: null, results: [] });
const renderDashboard = (scope: InstitutionScope) => render(<Dashboard scope={scope} institution="Demo School"
  heading={createRef<HTMLHeadingElement>()} follow={event => event.preventDefault()} />);

it("shows school-scoped total and active counts with student navigation", async () => {
  const fetcher = vi.fn().mockResolvedValueOnce(page(5)).mockResolvedValueOnce(page(2));
  vi.stubGlobal("fetch", fetcher);
  renderDashboard(new InstitutionScope("BRS", () => {}, () => {}));
  await screen.findByText("5");
  expect(screen.getByText("2")).toBeTruthy();
  expect(screen.getByRole("link", { name: "Student records" }).getAttribute("href")).toBe("/app/students");
  expect(new Headers(fetcher.mock.calls[0][1].headers).get("X-Organisation-Code")).toBe("BRS");
  expect(fetcher.mock.calls[1][0]).toContain("status=active");
});

it("clears both counts on failure and retries together", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(page(5)).mockRejectedValueOnce(new TypeError("offline"))
    .mockResolvedValueOnce(page(0)).mockResolvedValueOnce(page(0)));
  renderDashboard(new InstitutionScope("BRS", () => {}, () => {}));
  await screen.findByRole("alert");
  expect(screen.queryByText("5")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  await screen.findByText("No students to display for this institution.");
});

it("discards delayed counts when the institution changes", async () => {
  let finish!: (response: Response) => void;
  vi.stubGlobal("fetch", vi.fn().mockReturnValueOnce(new Promise(resolve => { finish = resolve; }))
    .mockResolvedValueOnce(page(1)).mockResolvedValueOnce(page(3)).mockResolvedValueOnce(page(2)));
  const oldScope = new InstitutionScope("BRS", () => {}, () => {});
  const { rerender } = renderDashboard(oldScope);
  oldScope.clear();
  rerender(<Dashboard scope={new InstitutionScope("SRA", () => {}, () => {})} institution="Other School"
    heading={createRef<HTMLHeadingElement>()} follow={event => event.preventDefault()} />);
  await screen.findByText("3");
  await act(async () => finish(page(99)));
  expect(screen.queryByText("99")).toBeNull();
});

it("does not show inconsistent counts and retries both requests", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(page(1)).mockResolvedValueOnce(page(2))
    .mockResolvedValueOnce(page(3)).mockResolvedValueOnce(page(2)));
  renderDashboard(new InstitutionScope("BRS", () => {}, () => {}));
  await screen.findByRole("alert");
  expect(screen.queryByText("2")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  await screen.findByText("3");
});

it.each([401, 403])("clears the scope on access loss (%s)", async status => {
  const denied = vi.fn();
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(new Response(null, { status }))
    .mockResolvedValueOnce(page(2)));
  const scope = new InstitutionScope("BRS", denied, () => {});
  renderDashboard(scope);
  await act(async () => { await vi.waitFor(() => expect(denied).toHaveBeenCalled()); });
  expect(scope.signal.aborted).toBe(true);
  expect(screen.queryByText("2")).toBeNull();
});
