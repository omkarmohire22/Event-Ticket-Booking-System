import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";

import type { AuthState } from "../types/auth";

type ProtectedRouteProps = Readonly<{
  auth: AuthState;
  children: ReactNode;
}>;

export function ProtectedRoute({ auth, children }: ProtectedRouteProps) {
  return auth ? <>{children}</> : <Navigate to="/login" replace />;
}
