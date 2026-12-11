import type { User } from "../api";

export type AuthState = { token: string; user: User } | null;
