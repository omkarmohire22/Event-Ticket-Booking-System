import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { api } from "../../api";
import { ForgotPasswordPage } from "./ForgotPasswordPage";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("forgot password page", () => {
  it("requests an email code and resets with the verified code", async () => {
    const requestPasswordReset = vi
      .spyOn(api, "requestPasswordReset")
      .mockResolvedValue({
        message:
          "If a USER account exists for this email, a verification code has been sent.",
      });
    const resetPassword = vi
      .spyOn(api, "resetPassword")
      .mockResolvedValue({
        message: "Password updated successfully. You can now log in.",
      });

    render(
      <MemoryRouter>
        <ForgotPasswordPage />
      </MemoryRouter>,
    );
    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "user@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send verification code" }));

    await waitFor(() => {
      expect(requestPasswordReset).toHaveBeenCalledWith("user@example.com");
    });
    fireEvent.change(screen.getByLabelText("Email verification code"), {
      target: { value: "123456" },
    });
    fireEvent.change(screen.getByLabelText("New password"), {
      target: { value: "NewPassword@456" },
    });
    fireEvent.change(screen.getByLabelText("Confirm new password"), {
      target: { value: "NewPassword@456" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Update password" }));

    await waitFor(() => {
      expect(resetPassword).toHaveBeenCalledWith(
        "user@example.com",
        "123456",
        "NewPassword@456",
      );
    });
    expect(
      await screen.findByRole("heading", { name: "Password updated" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to login" })).toHaveAttribute(
      "href",
      "/login",
    );
  });

  it("does not submit when the new passwords do not match", async () => {
    vi.spyOn(api, "requestPasswordReset").mockResolvedValue({
      message: "A verification code has been sent.",
    });
    const resetPassword = vi.spyOn(api, "resetPassword");

    render(
      <MemoryRouter>
        <ForgotPasswordPage />
      </MemoryRouter>,
    );
    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "user@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send verification code" }));
    await screen.findByLabelText("Email verification code");

    fireEvent.change(screen.getByLabelText("Email verification code"), {
      target: { value: "123456" },
    });
    fireEvent.change(screen.getByLabelText("New password"), {
      target: { value: "NewPassword@456" },
    });
    fireEvent.change(screen.getByLabelText("Confirm new password"), {
      target: { value: "DifferentPassword@789" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Update password" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "New passwords do not match",
    );
    expect(resetPassword).not.toHaveBeenCalled();
  });
});
