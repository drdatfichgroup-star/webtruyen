import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type Role = "admin" | "contributor" | "user";

export type AuthProfile = {
  display_name: string | null;
  avatar_url: string | null;
  bio: string;
  email: string | null;
};

export type AuthState = {
  loading: boolean;
  session: Session | null;
  user: User | null;
  roles: Role[];
  profile: AuthProfile | null;
  isAdmin: boolean;
  isContributor: boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthCtx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadUserData(u: User) {
    try {
      const [rolesRes, profileRes, emailRes] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", u.id),
        supabase
          .from("profiles")
          .select("display_name, avatar_url, bio")
          .eq("id", u.id)
          .maybeSingle(),
        supabase.rpc("get_my_email"),
      ]);

      const fetchedRoles = (rolesRes.data ?? []).map((r) => r.role as Role);
      setRoles(fetchedRoles);

      const fallbackName =
        (u.user_metadata?.full_name as string | undefined) ||
        (u.user_metadata?.name as string | undefined) ||
        (u.email ? u.email.split("@")[0] : "Độc giả");

      setProfile({
        display_name: profileRes.data?.display_name ?? fallbackName,
        avatar_url: profileRes.data?.avatar_url ?? (u.user_metadata?.avatar_url as string | null) ?? null,
        bio: profileRes.data?.bio ?? "",
        email: (emailRes.data as string | null) ?? u.email ?? null,
      });
    } catch {
      setProfile({
        display_name: u.email ? u.email.split("@")[0] : "Độc giả",
        avatar_url: null,
        bio: "",
        email: u.email ?? null,
      });
    }
  }

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      if (s?.user) {
        setTimeout(() => {
          loadUserData(s.user);
        }, 0);
      } else {
        setRoles([]);
        setProfile(null);
      }
    });

    supabase.auth
      .getSession()
      .then(({ data }) => {
        setSession(data.session);
        if (data.session?.user) {
          loadUserData(data.session.user).finally(() => setLoading(false));
        } else {
          setLoading(false);
        }
      })
      .catch(() => setLoading(false));

    return () => sub.subscription.unsubscribe();
  }, []);

  const value: AuthState = {
    loading,
    session,
    user: session?.user ?? null,
    roles,
    profile,
    isAdmin: roles.includes("admin"),
    isContributor: roles.includes("contributor") || roles.includes("admin"),
    refresh: async () => {
      if (session?.user) await loadUserData(session.user);
    },
    signOut: async () => {
      await supabase.auth.signOut();
    },
  };

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("useAuth phải được sử dụng bên trong AuthProvider");
  return ctx;
}
