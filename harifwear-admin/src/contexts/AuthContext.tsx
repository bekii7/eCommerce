import React, { createContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ADMIN_TOKEN_KEY } from "@/api";
import { getCurrentUser, signInUser, signOutUser, User } from "@/api/auth";
import { addTokenRefreshFailCallback } from "@/api/interceptors/authInterceptor";

export interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: Error | null;
  authenticated: boolean;
  signIn: (
    email: string,
    password: string,
    from?: string
  ) => Promise<{ user?: User; error?: string }>;
  signOut: () => Promise<{ error?: string }>;
  refreshUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);

const AUTH_FLAG = "__admin_auth_pulse";

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [authenticated, setAuthenticated] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const shouldFetchUser = localStorage.getItem(AUTH_FLAG) === "1";

  const {
    data,
    isLoading: isUserLoading,
    isSuccess: isUserSuccess,
    isError: isUserError,
    error: userError,
  } = useQuery({
    queryKey: ["auth", "user"],
    queryFn: getCurrentUser,
    enabled: shouldFetchUser,
    retry: false,
  });

  useEffect(() => {
    if (isUserError) {
      setUser(null);
      setAuthenticated(false);
      setError(userError as Error);
      localStorage.removeItem(AUTH_FLAG);
      localStorage.removeItem(ADMIN_TOKEN_KEY);
      queryClient.removeQueries({ queryKey: ["auth", "user"] });
    }

    if (isUserSuccess) {
      if (data) {
        setUser(data);
        setAuthenticated(true);
      } else {
        setUser(null);
        setAuthenticated(false);
        localStorage.removeItem(AUTH_FLAG);
        localStorage.removeItem(ADMIN_TOKEN_KEY);
        queryClient.removeQueries({ queryKey: ["auth", "user"] });
      }
    }
  }, [isUserError, isUserSuccess, data, userError, queryClient]);

  const signIn = async (email: string, password: string, from?: string) => {
    const { user, error } = await signInUser(email, password);

    if (user) {
      queryClient.setQueryData(["auth", "user"], user);
      setUser(user);
      setAuthenticated(true);
      localStorage.setItem(AUTH_FLAG, "1");
      navigate(from ?? "/", { replace: true });
    }
    return { user, error };
  };

  const signOut = async () => {
    const { error } = await signOutUser();
    if (!error) {
      setUser(null);
      setAuthenticated(false);
      localStorage.removeItem(AUTH_FLAG);
      localStorage.removeItem(ADMIN_TOKEN_KEY);
      queryClient.removeQueries({ queryKey: ["auth", "user"] });
    }
    return { error };
  };

  const refreshUser = async () => {
    try {
      const current = await getCurrentUser();
      setUser(current);
      setAuthenticated(Boolean(current));
    } catch (err) {
      console.error("Failed to refresh user:", err);
    }
  };

  const contextValue: AuthContextType = {
    user,
    loading: shouldFetchUser && isUserLoading,
    error,
    authenticated,
    signIn,
    signOut,
    refreshUser,
  };

  useEffect(() => {
    addTokenRefreshFailCallback(async () => {
      const errorMessage = encodeURI("Invalid or expired session!");

      try {
        setUser(null);
        setAuthenticated(false);
        localStorage.removeItem(AUTH_FLAG);
        localStorage.removeItem(ADMIN_TOKEN_KEY);
        queryClient.removeQueries({ queryKey: ["auth", "user"] });
      } catch {
        console.error("Error signing out!");
      }
      navigate(`/sign-in#error=${errorMessage}`);
    });
  }, [navigate, queryClient]);

  return (
    <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
  );
};
