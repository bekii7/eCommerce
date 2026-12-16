import { AxiosError } from "axios";
import { ADMIN_TOKEN_KEY, api } from ".";
import { setAuthRefreshInterceptor } from "@/api/interceptors/authInterceptor";

setAuthRefreshInterceptor();

<<<<<<< HEAD
export interface User {
  id: string;
  email: string;
  role: "admin" | string;
  [key: string]: any;
}

=======
// --- Helpers ---
>>>>>>> 40a510bb83e370e9570320c42887622f16cd2a1f
const parseError = (error: unknown, fallback: string): string => {
  const err = error as AxiosError<{ message?: string }>;
  if (err.response?.data?.message) {
    return err.response.data.message;
  }
  if (err.response?.status === 404) {
    return "Admin endpoint not found (404). Please restart the backend server (npm start in backend/).";
  }
  if (!err.response && err.message) {
    return `Cannot reach backend server (${err.message}). Make sure backend is running on port 5000.`;
  }
  return fallback;
};

<<<<<<< HEAD
export const getCurrentUser = async (): Promise<User | null> => {
=======
// --- Auth Functions ---

export const getCurrentUser = async (): Promise<string | null> => {
>>>>>>> 40a510bb83e370e9570320c42887622f16cd2a1f
  try {
    const { data } = await api.get<{ user: string | null }>(
      "/api/admin/auth/user"
    );
    return data.user;
  } catch {
    return null;
  }
};

export const refreshToken = async (): Promise<{
  message?: string;
  error?: string;
}> => {
  try {
<<<<<<< HEAD
    const { data } = await api.post<{ message?: string; accessToken?: string }>(
      "/api/admin/auth/refresh"
    );
    if (data.accessToken) {
      localStorage.setItem(ADMIN_TOKEN_KEY, data.accessToken);
    }
=======
    const { data } = await api.post<{ message?: string }>(
      "/api/admin/auth/refresh"
    );
>>>>>>> 40a510bb83e370e9570320c42887622f16cd2a1f
    return { message: data.message };
  } catch (error) {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    return { error: parseError(error, "Token refresh failed!") };
  }
};

export const signInUser = async (
  email: string,
  password: string
): Promise<{ user?: string; error?: string }> => {
  try {
<<<<<<< HEAD
    const { data } = await api.post<{ user: User; accessToken?: string }>(
=======
    const { data } = await api.post<{ user: string }>(
>>>>>>> 40a510bb83e370e9570320c42887622f16cd2a1f
      "/api/admin/auth/sign-in",
      {
        email,
        password,
      }
    );
<<<<<<< HEAD
    if (data.accessToken) {
      localStorage.setItem(ADMIN_TOKEN_KEY, data.accessToken);
    }
=======
>>>>>>> 40a510bb83e370e9570320c42887622f16cd2a1f
    return { user: data.user };
  } catch (error) {
    return { error: parseError(error, "Sign in failed! Please try again.") };
  }
};

export const signOutUser = async (): Promise<{
  message?: string;
  error?: string;
}> => {
  try {
    const { data } = await api.post<{ message: string }>(
      "/api/admin/auth/logout"
    );
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    return { message: data.message };
  } catch (error) {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    return { error: parseError(error, "Sign out failed! Please try again.") };
  }
};
