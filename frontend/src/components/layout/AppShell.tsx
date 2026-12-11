import type { ReactNode } from "react";

import type { AuthState } from "../../types/auth";
import { Header } from "./Header";

type AppShellProps = Readonly<{
  auth: AuthState;
  onLogout: () => void;
  children: ReactNode;
}>;

export function AppShell({ auth, onLogout, children }: AppShellProps) {
  return (
    <div className="app-shell">
      <Header auth={auth} onLogout={onLogout} />
      {children}
    </div>
  );
}
