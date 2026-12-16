import React, { createContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
<<<<<<< HEAD
import { ADMIN_TOKEN_KEY } from "@/api";
=======
>>>>>>> 40a510bb83e370e9570320c42887622f16cd2a1f

import { getCurrentUser, signInUser, signOutUser } from "@/api/auth";
import { addTokenRefreshFailCallback } from "@/api/interceptors/authInterceptor";

import Cookies from "js-cookie";

export interface User {
  id: string;
  email: string;
  role: "admin";
}

export interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: Error | null;
  authenticated: boolean;
  verifying: boolean;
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

<<<<<<< HEAD
const AUTH_FLAG = "__admin_auth_pulse";
=======
const AUTH_FLAG = "hw_admin_pulse";
const AUTH_USER = "hw_admin";

const setAuthCookie = (userData: User) => {
  Cookies.set(AUTH_USER, btoa(JSON.stringify(userData)), {
    secure: true,
    sameSite: "Strict",
    expires: 1 / 24, // 1 hour
  });
  Cookies.set(AUTH_FLAG, "1", {
    secure: true,
    sameSite: "Strict",
  });
};

const clearAuthCookie = () => {
  Cookies.remove(AUTH_FLAG);
  Cookies.remove(AUTH_USER);
};

const decodeUser = (userStr: string) => JSON.parse(atob(userStr)) as User;
>>>>>>> 40a510bb83e370e9570320c42887622f16cd2a1f

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
<<<<<<< HEAD
  const [user, setUser] = useState<User | null>(null);
  const [authenticated, setAuthenticated] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const shouldFetchUser = localStorage.getItem(AUTH_FLAG) === "1";
=======
  const cachedUser = (() => {
    try {
      const raw = Cookies.get(AUTH_USER);
      return raw ? decodeUser(raw) : null;
    } catch {
      return null;
    }
  })();

  const [shouldFetchUser, setShouldFetchUser] = useState(
    Cookies.get(AUTH_FLAG) == "1"
  );
  const [user, setUser] = useState<User | null>(cachedUser);
  const [loading, setLoading] = useState(!cachedUser && shouldFetchUser);
  const [verifying, setVerifying] = useState(!cachedUser);
  const [error, setError] = useState<Error | null>(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
>>>>>>> 40a510bb83e370e9570320c42887622f16cd2a1f

  const {
    data: userData,
    isPending: userPending,
    isError: isUserError,
    error: userError,
  } = useQuery({
    queryKey: ["auth", "user"],
    queryFn: getCurrentUser,
    enabled: shouldFetchUser,
    retry: false,
  });

  useEffect(() => {
    if (!shouldFetchUser) {
      setVerifying(false);
      setLoading(false);
      return;
    }

<<<<<<< HEAD
    if (isUserSuccess) {
      if (data) {
        setUser(data);
        setAuthenticated(true);
      } else {
        setUser(null);
        setAuthenticated(false);
        localStorage.removeItem(AUTH_FLAG);
      }
    }
  }, [isUserError, isUserSuccess, data, userError]);
=======
    if (!userPending) {
      if (userData) {
        setUser(decodeUser(userData));
        setAuthCookie(decodeUser(userData));
        setError(null);
      } else {
        setUser(null);
        setError(isUserError ? userError : null);
        Cookies.remove(AUTH_USER);
      }
      setVerifying(false);
      setLoading(false);
    }
  }, [shouldFetchUser, userPending, userData, isUserError, userError]);
>>>>>>> 40a510bb83e370e9570320c42887622f16cd2a1f

  const signIn = async (email: string, password: string, from?: string) => {
    const { user, error } = await signInUser(email, password);
    let parsedUser: User | undefined;
    if (user) {
<<<<<<< HEAD
      queryClient.setQueryData(["auth", "user"], user);
      setUser(user);
      setAuthenticated(true);
      localStorage.setItem(AUTH_FLAG, "1");
=======
      parsedUser = JSON.parse(atob(user));
      setUser(parsedUser ?? null);
      if (parsedUser) setAuthCookie(parsedUser);
>>>>>>> 40a510bb83e370e9570320c42887622f16cd2a1f
      navigate(from ?? "/", { replace: true });
    }
    return { user: parsedUser, error };
  };

  const signOut = async () => {
    const { error } = await signOutUser();
    if (!error) {
      setUser(null);
<<<<<<< HEAD
      setAuthenticated(false);
      localStorage.removeItem(AUTH_FLAG);
      localStorage.removeItem(ADMIN_TOKEN_KEY);
      queryClient.removeQueries({ queryKey: ["auth", "user"] });
=======
      setShouldFetchUser(false);
      clearAuthCookie();
>>>>>>> 40a510bb83e370e9570320c42887622f16cd2a1f
    }
    return { error };
  };

  const refreshUser = async () => {
<<<<<<< HEAD
    try {
      const current = await getCurrentUser();
      setUser(current);
      setAuthenticated(Boolean(current));
    } catch (err) {
      console.error("Failed to refresh user:", err);
    }
=======
    queryClient.invalidateQueries({
      queryKey: ["auth", "user"],
      refetchType: "active",
    });
>>>>>>> 40a510bb83e370e9570320c42887622f16cd2a1f
  };

  const contextValue: AuthContextType = {
    user,
<<<<<<< HEAD
    loading: shouldFetchUser && isUserLoading,
=======
    loading: loading && userPending,
>>>>>>> 40a510bb83e370e9570320c42887622f16cd2a1f
    error,
    authenticated: !!user,
    verifying,
    signIn,
    signOut,
    refreshUser,
  };

  useEffect(() => {
    addTokenRefreshFailCallback(async () => {
      const errorMessage = encodeURI("Invalid or expired session!");

      try {
        setUser(null);
<<<<<<< HEAD
        setAuthenticated(false);
        localStorage.removeItem(AUTH_FLAG);
      } catch {
=======
        clearAuthCookie();
      } catch (error) {
>>>>>>> 40a510bb83e370e9570320c42887622f16cd2a1f
        console.error("Error signing out!");
      }
      navigate(`/sign-in#error=${errorMessage}`, {
        state: { from: location.pathname },
      });
    });
  }, [navigate]);

  return (
    <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
  );
};
