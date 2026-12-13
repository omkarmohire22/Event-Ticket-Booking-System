import { render, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { RouteDocumentTitle } from "./RouteDocumentTitle";

describe("route document titles", () => {
  it("uses a forgot-password title instead of the not-found title", async () => {
    render(
      <MemoryRouter initialEntries={["/forgot-password"]}>
        <RouteDocumentTitle />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(document.title).toBe("Forgot password | TicketNest");
    });
  });

  it("sets a distinct title for the current route", async () => {
    render(
      <MemoryRouter initialEntries={["/admin/bookings"]}>
        <RouteDocumentTitle />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(document.title).toBe("Admin bookings | TicketNest");
    });
  });
});
