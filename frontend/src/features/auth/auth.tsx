import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api/client";
import { API_MODE } from "@/lib/api/config";

export type AuthStatus = "loading" | "anonymous" | "authenticated" | "unavailable" | "demo";

type AuthValue = {
  status: AuthStatus;
  ownerId: string | null;
  aiMode: string | null;
  login: (password: string) => Promise<void>;
  logout: () => Promise<void>;
  clearSession: () => void;
  retrySession: () => void;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [mounted, setMounted] = useState(false);
  const [signedOut, setSignedOut] = useState(false);

  useEffect(() => setMounted(true), []);

  const live = API_MODE === "live";
  const me = useQuery({
    queryKey: ["auth", "me"],
    queryFn: api.me,
    enabled: live && mounted && !signedOut,
    retry: false,
    networkMode: "always",
    staleTime: 5 * 60_000,
  });

  const clearSession = useCallback(() => {
    setSignedOut(true);
    queryClient.removeQueries({ queryKey: ["tasks"] });
    queryClient.removeQueries({ queryKey: ["focus"] });
    queryClient.removeQueries({ queryKey: ["auth", "me"] });
  }, [queryClient]);

  useEffect(() => {
    const onUnauthorized = () => clearSession();
    window.addEventListener("campusflow:unauthorized", onUnauthorized);
    return () => window.removeEventListener("campusflow:unauthorized", onUnauthorized);
  }, [clearSession]);

  const login = useCallback(
    async (password: string) => {
      const result = await api.login(password);
      queryClient.setQueryData(["auth", "me"], result);
      setSignedOut(false);
      await queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch (error) {
      // A dead session still has to clear local state.
      if (!(error instanceof ApiError) || error.status !== 401) throw error;
    } finally {
      setSignedOut(true);
      queryClient.removeQueries({ queryKey: ["auth", "me"] });
      queryClient.removeQueries({ queryKey: ["tasks"] });
      queryClient.removeQueries({ queryKey: ["focus"] });
    }
  }, [queryClient]);

  const status: AuthStatus = !live
    ? "demo"
    : signedOut
      ? "anonymous"
      : !mounted || me.isPending
        ? "loading"
        : me.data
          ? "authenticated"
          : me.error instanceof ApiError && me.error.status === 401
            ? "anonymous"
            : "unavailable";

  const value = useMemo<AuthValue>(
    () => ({
      status,
      ownerId: status === "authenticated" ? (me.data?.owner_id ?? null) : null,
      aiMode: !live ? "demo" : (me.data?.ai_mode ?? null),
      login,
      logout,
      clearSession,
      retrySession: () => void me.refetch(),
    }),
    [status, me.data, me.refetch, login, logout, clearSession, live],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("AuthProvider required");
  return value;
}
