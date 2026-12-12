import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { api, ApiError, type User } from "../api";
import { AuthProvider, useAuth } from "./AuthContext";

const user: User = {
  id: 1,
  name: "Alex User",
  email: "alex@example.com",
  role: "USER",
};

function AuthControls() {
  const { auth, setAuth, logout, sessionExpired } = useAuth();

  return (
    <div>
      <output>{auth?.user.name ?? "Signed out"}</output>
      {sessionExpired && (
        <p role="status">Your session expired. Please log in again.</p>
      )}
      <button
        type="button"
        onClick={() => setAuth({ token: "new-token", user })}
      >
        Sign in
      </button>
      <button type="button" onClick={logout}>
        Logout
      </button>
    </div>
  );
}

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("authentication persistence", () => {
  it("rehydrates, refreshes, stores, and clears the authenticated session", async () => {
    localStorage.setItem("gather.access-token", "saved-token");
    localStorage.setItem("gather.user", JSON.stringify(user));
    const refreshedUser = { ...user, name: "Verified Alex" };
    const currentUser = vi
      .spyOn(api, "currentUser")
      .mockResolvedValue(refreshedUser);

    render(
      <AuthProvider>
        <AuthControls />
      </AuthProvider>,
    );

    expect(await screen.findByText("Verified Alex")).toBeVisible();
    expect(currentUser).toHaveBeenCalledWith("saved-token");
    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem("gather.user") ?? "{}")).toEqual(
        refreshedUser,
      );
    });

    fireEvent.click(screen.getByRole("button", { name: "Logout" }));
    expect(screen.getByText("Signed out")).toBeVisible();
    expect(localStorage.getItem("gather.access-token")).toBeNull();
    expect(localStorage.getItem("gather.user")).toBeNull();
  });

  it("clears an expired JWT after the backend rejects it with 401", async () => {
    localStorage.setItem("gather.access-token", "expired-token");
    localStorage.setItem("gather.user", JSON.stringify(user));
    vi.spyOn(api, "currentUser").mockRejectedValue(
      new ApiError("Authentication required", 401),
    );

    render(
      <AuthProvider>
        <AuthControls />
      </AuthProvider>,
    );

    expect(await screen.findByText("Signed out")).toBeVisible();
    await waitFor(() => {
      expect(localStorage.getItem("gather.access-token")).toBeNull();
      expect(localStorage.getItem("gather.user")).toBeNull();
    });
  });

  it("announces an expired session after clearing the JWT", async () => {
    localStorage.setItem("gather.access-token", "expired-token");
    localStorage.setItem("gather.user", JSON.stringify(user));
    vi.spyOn(api, "currentUser").mockRejectedValue(
      new ApiError("Authentication required", 401),
    );

    render(
      <AuthProvider>
        <AuthControls />
      </AuthProvider>,
    );

    expect(
      await screen.findByText("Your session expired. Please log in again."),
    ).toBeVisible();
  });
});
