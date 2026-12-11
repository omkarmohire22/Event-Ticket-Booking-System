import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";

import type { AuthState } from "../types/auth";

type AdminRouteProps = Readonly<{
  auth: AuthState;
  children: ReactNode;
}>;

export function AdminRoute({ auth, children }: AdminRouteProps) {
  if (!auth) return <Navigate to="/login" replace />;
  return auth.user.role === "ADMIN" ? (
    <>{children}</>
  ) : (
    <Navigate to="/forbidden" replace />
  );
}
