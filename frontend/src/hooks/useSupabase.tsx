import { useState, useEffect } from "react";
import { type Session } from "@supabase/supabase-js";
import { supabaseProjectId, supabaseUrl, supabase } from "../config";

export const getToken = () => {
  const derivedProjectId = (() => {
    if (supabaseProjectId) return supabaseProjectId;
    try {
      return new URL(supabaseUrl).hostname.split(".")[0];
    } catch {
      return "";
    }
  })();

  const storageKey = `sb-${derivedProjectId}-auth-token`;
  let sessionDataString = localStorage.getItem(storageKey);

  if (!sessionDataString) {
    const fallbackKey = Object.keys(localStorage).find(
      (key) => key.startsWith("sb-") && key.endsWith("-auth-token")
    );
    if (fallbackKey) {
      sessionDataString = localStorage.getItem(fallbackKey);
    }
  }

  const sessionData = JSON.parse(sessionDataString || "null");
  return sessionData?.access_token;
};

export function useSupabase() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        setSession(session);
        setLoading(false);
        setError(null);
      })
      .catch((error) => {
        setLoading(false);
        setError(error);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  return {
    session,
    supabase,
    loading,
    error,
    getToken,
    authenticated: session !== null,
  };
}
