import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { AuthChangeEvent, Session, User } from "@supabase/supabase-js";
import { supabase, warmUpSupabaseSession } from "@/lib/supabase";
import { sanitizeRedirectPath } from "@/lib/utils";
import { hasAllCourseAccessFromSignals } from "@/backend/policies/access-control.policy";

export type Profile = {
 id: string;
 email: string | null;
 phone: string | null;
 full_name: string | null;
 avatar_url: string | null;
 organization: string | null;
 designation: string | null;
 college: string | null;
 bio: string | null;
 country: string | null;
 role: "user" | "admin";
 account_type?: "STUDENT" | "ORGANIZATION" | "COLLEGE" | null;
};

export async function ensureUserProfile(user: User): Promise<Profile | null> {
 const metadata = user.user_metadata ?? {};
 const intent = typeof window !== "undefined" ? sessionStorage.getItem("nisq:intent") : null;
 const profile = {
 id: user.id,
 email: user.email ?? null,
 phone: user.phone ?? null,
 full_name: (metadata.full_name ?? metadata.name ?? null) as string | null,
 avatar_url: (metadata.avatar_url ?? metadata.picture ?? null) as string | null,
 ...(intent ? { account_type: intent } : {}),
 };

 let lastError: unknown = null;
 for (let attempt = 0; attempt < 2; attempt++) {
 try {
 const { error } = await supabase
 .from("profiles")
 .upsert(profile as any, { onConflict: "id" });
 if (error) {
 lastError = error;
 if (error.code === "PGRST301" || /Invalid|JWT|token/i.test(error.message)) {
 const refreshed = await supabase.auth.refreshSession().catch(() => ({ error: true }));
 if (!refreshed.error) continue;
 }
 break;
 }
 const { data, error: readError } = await supabase
 .from("profiles")
 .select(
 "id,email,phone,full_name,avatar_url,organization,designation,college,bio,country,role,account_type",
 )
 .eq("id", user.id)
 .maybeSingle();
 if (readError) {
 lastError = readError;
 continue;
 }
 return (data as Profile | null) ?? null;
 } catch (err) {
 lastError = err;
 }
 }
 console.error("Unable to create or update the authenticated profile", lastError);
 return null;
}

type AuthCtx = {
 user: User | null;
 session: Session | null;
 profile: Profile | null;
 loading: boolean;
 isAuthenticated: boolean;
 isAdmin: boolean;
 hasAllCourseAccess: boolean;
 allowedCourseSlugs: string[];
 adminView: "ADMIN" | "LEARNER" | "ORGANIZATION";
 setAdminView: (view: "ADMIN" | "LEARNER" | "ORGANIZATION") => void;
 signInWithGoogle: (next?: string) => Promise<{ error?: Error }>;
 signOut: () => Promise<void>;
 getCurrentUser: () => Promise<User | null>;
 getSession: () => Promise<Session | null>;
 refreshProfile: () => Promise<void>;
 refreshSession: () => Promise<Session | null>;
};

const Ctx = createContext<AuthCtx | undefined>(undefined);

async function resolveUserCourseAccess(
  currentUser: User,
  loadedProfile: Profile | null,
): Promise<{ hasAllCourseAccess: boolean; allowedCourseSlugs: string[] }> {
  const isAdmin = loadedProfile?.role === "admin";
  let roles: string[] = [];
  let grantAllCourses = false;
  let allowedSlugs: string[] = [];

  try {
    const { data: roleRows } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", currentUser.id);
    if (roleRows) {
      roles = roleRows.map((r) => r.role);
    }
  } catch {
    // Non-fatal
  }

  try {
    const { data: accessRow, error } = await supabase
      .from("user_course_access")
      .select("grant_all_courses, allowed_course_slugs")
      .or(
        currentUser.email
          ? `user_id.eq.${currentUser.id},email.eq.${currentUser.email.toLowerCase()}`
          : `user_id.eq.${currentUser.id}`,
      )
      .maybeSingle();
    if (!error && accessRow) {
      grantAllCourses = Boolean(accessRow.grant_all_courses);
      allowedSlugs = Array.isArray(accessRow.allowed_course_slugs)
        ? accessRow.allowed_course_slugs
        : [];
    }
  } catch {
    // Non-fatal if migration hasn't been applied yet
  }

  return {
    hasAllCourseAccess: hasAllCourseAccessFromSignals({
      isAdmin,
      appMetadata: (currentUser.app_metadata ?? {}) as Record<string, unknown>,
      roles,
      grantAllCourses,
    }),
    allowedCourseSlugs: allowedSlugs,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
 const [session, setSession] = useState<Session | null>(null);
 const [user, setUser] = useState<User | null>(null);
 const [profile, setProfile] = useState<Profile | null>(null);
 const [hasAllCourseAccess, setHasAllCourseAccess] = useState(false);
 const [allowedCourseSlugs, setAllowedCourseSlugs] = useState<string[]>([]);
 const [loading, setLoading] = useState(true);
 const [adminView, setAdminView] = useState<"ADMIN" | "LEARNER" | "ORGANIZATION">("ADMIN");
 const mountedRef = useRef(true);

 const loadProfile = async (currentUser: User | null) => {
 if (!currentUser) {
 setProfile(null);
 setHasAllCourseAccess(false);
 setAllowedCourseSlugs([]);
 return;
 }
 const nextProfile = await ensureUserProfile(currentUser);
 const access = await resolveUserCourseAccess(currentUser, nextProfile);
 if (mountedRef.current) {
 setProfile(nextProfile);
 setHasAllCourseAccess(access.hasAllCourseAccess);
 setAllowedCourseSlugs(access.allowedCourseSlugs);
 }
 };

 useEffect(() => {
 mountedRef.current = true;
 let refreshTimer: number | undefined;

 const scheduleRefresh = (s: Session | null) => {
 if (refreshTimer) window.clearTimeout(refreshTimer);
 if (!s?.expires_at) return;
 const refreshMs = Math.max(
 30 * 1000,
 Math.min((s.expires_at * 1000 - Date.now()) / 2, 10 * 60 * 1000),
 );
 refreshTimer = window.setTimeout(() => {
 void supabase.auth.refreshSession().catch(() => null);
 }, refreshMs);
 };

 const handleAuthChange = async (event: AuthChangeEvent, nextSession: Session | null) => {
 if (!mountedRef.current) return;
 if (event === "SIGNED_OUT") {
 setSession(null);
 setUser(null);
 setProfile(null);
 setHasAllCourseAccess(false);
 setAllowedCourseSlugs([]);
 return;
 }
 if (event === "TOKEN_REFRESHED") {
 try {
 const { data: userData } = await supabase.auth.getUser();
 if (!mountedRef.current) return;
 setSession(nextSession);
 setUser(userData.user ?? nextSession?.user ?? null);
 void loadProfile(userData.user ?? nextSession?.user ?? null);
 scheduleRefresh(nextSession);
 return;
 } catch {
 // Fall through and treat like SIGNED_IN
 }
 }
 setSession(nextSession);
 setUser(nextSession?.user ?? null);
 void loadProfile(nextSession?.user ?? null);
 scheduleRefresh(nextSession);
 };

 const { data: subscription } = supabase.auth.onAuthStateChange(handleAuthChange);

 void (async () => {
 const initial = await warmUpSupabaseSession();
 if (!mountedRef.current) return;
 setSession(initial);
 setUser(initial?.user ?? null);
 await loadProfile(initial?.user ?? null);
 scheduleRefresh(initial);
 if (mountedRef.current) setLoading(false);
 })();

 return () => {
 mountedRef.current = false;
 subscription.subscription.unsubscribe();
 if (refreshTimer) window.clearTimeout(refreshTimer);
 };
 }, []);

 const signInWithGoogle = async (next = "/dashboard") => {
 const safeNext = sanitizeRedirectPath(next, "/dashboard");
 if (typeof window !== "undefined") sessionStorage.setItem("nisq:auth-next", safeNext);
 const { error } = await supabase.auth.signInWithOAuth({
 provider: "google",
 options: { redirectTo: `${window.location.origin}/auth/callback` },
 });
 return error
 ? { error: new Error("Unable to complete authentication. Please try again.") }
 : {};
 };

 const signOut = async () => {
 const { error } = await supabase.auth.signOut();
 if (error) throw error;
 };

 return (
 <Ctx.Provider
 value={{
 user,
 session,
 profile,
 loading,
 isAuthenticated: Boolean(user),
 isAdmin: profile?.role === "admin",
 hasAllCourseAccess,
 allowedCourseSlugs,
 adminView,
 setAdminView,
 signInWithGoogle,
 signOut,
 getCurrentUser: async () => {
 const { data, error } = await supabase.auth.getUser();
 if (error) {
 const refreshed = await supabase.auth.refreshSession().catch(() => ({ error: true }));
 if (!refreshed.error) {
 return (await supabase.auth.getUser()).data.user ?? null;
 }
 }
 return data.user ?? null;
 },
 getSession: async () => {
 const { data } = await supabase.auth.getSession();
 return data.session ?? null;
 },
 refreshProfile: async () => {
 if (user) setProfile(await ensureUserProfile(user));
 },
 refreshSession: async () => {
 const { data } = await supabase.auth.refreshSession();
 return data.session ?? null;
 },
 }}
 >
 {children}
 </Ctx.Provider>
 );
}

export function useAuth() {
 const context = useContext(Ctx);
 if (!context) throw new Error("useAuth must be used inside AuthProvider");
 return context;
}
