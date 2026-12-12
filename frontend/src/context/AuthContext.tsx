import {
  createContext,
  useContext,
  useEffect,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";

import { api, ApiError, type User } from "../api";
import type { AuthState } from "../types/auth";

const TOKEN_KEY = "gather.access-token";
const USER_KEY = "gather.user";

type AuthContextValue = {
  auth: AuthState;
  sessionExpired: boolean;
  setAuth: Dispatch<SetStateAction<AuthState>>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function readSavedAuth(): AuthState {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const user = localStorage.getItem(USER_KEY);
    return token && user ? { token, user: JSON.parse(user) as User } : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [auth, setAuth] = useState<AuthState>(readSavedAuth);
  const [sessionExpired, setSessionExpired] = useState(false);

  useEffect(() => {
    if (auth) {
      localStorage.setItem(TOKEN_KEY, auth.token);
      localStorage.setItem(USER_KEY, JSON.stringify(auth.user));
    } else {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
  }, [auth]);

  useEffect(() => {
    if (!auth) return;
    setSessionExpired(false);
    let active = true;
    api.currentUser(auth.token)
      .then((user) => {
        if (active) setAuth((current) => current ? { ...current, user } : current);
      })
      .catch((caught) => {
        if (active && caught instanceof ApiError && caught.status === 401) {
          setSessionExpired(true);
          setAuth(null);
        }
      });
    return () => {
      active = false;
    };
  }, [auth?.token]);

  function logout() {
    setAuth(null);
  }

  return (
    <AuthContext.Provider
      value={{ auth, sessionExpired, setAuth, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const auth = useContext(AuthContext);
  if (!auth) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return auth;
}
