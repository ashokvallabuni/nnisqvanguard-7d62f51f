/**
 * TanStack Start Server Function Adapter — Password Setup & Course Access Sync
 */
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { getAdminSupabaseOrNull } from "@/backend/clients/supabase.server";
import { hasAllCourseAccessFromSignals } from "@/backend/policies/access-control.policy";

export const completePasswordSetup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { userId, supabase } = context;
    const adminDb = await getAdminSupabaseOrNull();
    const nowIso = new Date().toISOString();

    if (!adminDb) {
      // Fallback: mark via RPC if user_course_access migration was applied
      try {
        await supabase.rpc("mark_my_password_created");
      } catch {
        // Non-fatal
      }
      return { ok: true, syncedAdmin: false };
    }

    const { data: userRes } = await adminDb.auth.admin.getUserById(userId);
    const authUser = userRes?.user;
    const email = (authUser?.email || "").trim().toLowerCase();

    // Update app_metadata to record verified password setup timestamp
    const existingAppMeta = (authUser?.app_metadata ?? {}) as Record<string, unknown>;
    await adminDb.auth.admin.updateUserById(userId, {
      app_metadata: {
        ...existingAppMeta,
        password_setup_required: false,
        password_set_at: nowIso,
      },
    });

    // Ensure profile row exists in public.profiles
    const fullName =
      (authUser?.user_metadata?.full_name as string | undefined) ||
      (authUser?.user_metadata?.name as string | undefined) ||
      (email ? email.split("@")[0] : "Learner");

    if (email) {
      await adminDb.from("profiles").upsert(
        {
          id: userId,
          auth_user_id: userId,
          email,
          full_name: fullName,
          account_type: "STUDENT",
        } as any,
        { onConflict: "id" },
      );
    }

    // Check roles & full-course access grant
    const { data: roleRows } = await adminDb
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);

    const roles = (roleRows ?? []).map((r) => r.role);
    const grantAll = hasAllCourseAccessFromSignals({
      appMetadata: existingAppMeta,
      roles,
    });

    if (grantAll) {
      // Ensure active enrollment across all published AI Academy courses
      const { data: aiCourses } = await adminDb
        .from("academy_courses")
        .select("id")
        .eq("is_published", true)
        .eq("is_available", true);

      for (const course of aiCourses ?? []) {
        const { data: existingEnrollment } = await adminDb
          .from("academy_enrollments")
          .select("id")
          .eq("user_id", userId)
          .eq("course_id", course.id)
          .maybeSingle();

        if (!existingEnrollment) {
          await adminDb.from("academy_enrollments").insert({
            user_id: userId,
            course_id: course.id,
            status: "active",
            enrolled_at: nowIso,
          });
        }
      }
    }

    // Also update user_course_access table if migration is applied
    try {
      await adminDb
        .from("user_course_access")
        .update({
          user_id: userId,
          password_status: "ACTIVE",
          password_set_at: nowIso,
          updated_at: nowIso,
        })
        .eq("email", email);
    } catch {
      // Non-fatal if migration hasn't run in SQL Editor yet
    }

    return { ok: true, syncedAdmin: true, hasAllCourseAccess: grantAll };
  });
