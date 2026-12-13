/**
 * Provision a user email with full all-course access across both NISQ Vanguard Academy divisions
 * and store the verified records cleanly in Supabase tables (auth.users, profiles, user_roles, academy_enrollments).
 *
 * Usage: node scripts/maintenance/provision-user-all-courses.cjs saimadisetty777@gmail.com "Sai Madisetty"
 */
const fs = require("fs");
const path = require("path");
const { createClient } = require("@supabase/supabase-js");

function parseEnv(filePath) {
  const raw = fs.readFileSync(filePath, "utf8");
  const env = {};
  for (const line of raw.split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq === -1) continue;
    let v = t.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    env[t.slice(0, eq).trim()] = v;
  }
  return env;
}

async function findUserByEmail(admin, targetEmail) {
  let page = 1;
  while (true) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const match = (data.users || []).find(
      (u) => (u.email || "").trim().toLowerCase() === targetEmail,
    );
    if (match) return match;
    if (!data.users || data.users.length < 200) return null;
    page++;
  }
}

async function main() {
  const emailArg = (process.argv[2] || "saimadisetty777@gmail.com").trim().toLowerCase();
  const fullName = process.argv[3] || "Sai Madisetty";

  const repoRoot = path.resolve(__dirname, "../..");
  const env = parseEnv(path.join(repoRoot, ".env"));
  const admin = createClient(
    env.VITE_SUPABASE_URL || env.SUPABASE_URL,
    env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } },
  );

  // 1. Ensure user exists in auth.users with email confirmed & all_course_access in app_metadata
  let authUser = await findUserByEmail(admin, emailArg);
  if (!authUser) {
    const { data, error } = await admin.auth.admin.createUser({
      email: emailArg,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        account_type: "STUDENT",
      },
      app_metadata: {
        all_course_access: true,
        password_setup_required: true,
      },
    });
    if (error) throw error;
    authUser = data.user;
  } else {
    const existingAppMeta = authUser.app_metadata || {};
    const { data, error } = await admin.auth.admin.updateUserById(authUser.id, {
      email_confirm: true,
      app_metadata: {
        ...existingAppMeta,
        all_course_access: true,
      },
    });
    if (error) throw error;
    authUser = data.user;
  }

  const userId = authUser.id;
  const nowIso = new Date().toISOString();

  // 2. Sync public.profiles row
  const { error: profileErr } = await admin.from("profiles").upsert(
    {
      id: userId,
      auth_user_id: userId,
      email: emailArg,
      full_name: fullName,
      role: "user",
      account_type: "STUDENT",
      updated_at: nowIso,
    },
    { onConflict: "id" },
  );
  if (profileErr) throw profileErr;

  // 3. Grant immutable DB roles in public.user_roles (SELECT-only for users, writes restricted to service_role)
  for (const roleName of ["STUDENT", "CLIENT"]) {
    const { error: roleErr } = await admin
      .from("user_roles")
      .upsert({ user_id: userId, role: roleName }, { onConflict: "user_id,role" });
    if (roleErr) throw roleErr;
  }

  // 4. Enroll user across ALL published & available AI Academy courses in public.academy_enrollments
  const { data: aiCourses, error: acErr } = await admin
    .from("academy_courses")
    .select("id, slug, title")
    .eq("is_published", true)
    .eq("is_available", true);
  if (acErr) throw acErr;

  let enrolledCount = 0;
  for (const course of aiCourses || []) {
    const { data: existing } = await admin
      .from("academy_enrollments")
      .select("id")
      .eq("user_id", userId)
      .eq("course_id", course.id)
      .maybeSingle();

    if (!existing) {
      const { error: insErr } = await admin.from("academy_enrollments").insert({
        user_id: userId,
        course_id: course.id,
        status: "active",
        enrolled_at: nowIso,
      });
      if (insErr) throw insErr;
    }
    enrolledCount++;
  }

  // 5. Upsert public.user_course_access row if migration has been applied
  let userCourseAccessSynced = false;
  try {
    const { data: existingGrant, error: grantCheckErr } = await admin
      .from("user_course_access")
      .select("id")
      .eq("email", emailArg)
      .maybeSingle();

    if (!grantCheckErr) {
      if (existingGrant) {
        await admin
          .from("user_course_access")
          .update({
            user_id: userId,
            grant_all_courses: true,
            updated_at: nowIso,
          })
          .eq("id", existingGrant.id);
      } else {
        await admin.from("user_course_access").insert({
          email: emailArg,
          user_id: userId,
          grant_all_courses: true,
          password_status: "PENDING_SETUP",
          granted_by: "admin_script",
        });
      }
      userCourseAccessSynced = true;
    }
  } catch {
    userCourseAccessSynced = false;
  }

  // Verify final persisted rows
  const [{ data: finalProfile }, { data: finalRoles }, { count: finalEnrollments }] =
    await Promise.all([
      admin.from("profiles").select("id,email,full_name,role,account_type").eq("id", userId).single(),
      admin.from("user_roles").select("role").eq("user_id", userId),
      admin.from("academy_enrollments").select("id", { count: "exact", head: true }).eq("user_id", userId),
    ]);

  console.log(
    JSON.stringify(
      {
        email: emailArg,
        userId,
        emailConfirmed: Boolean(authUser.email_confirmed_at),
        appMetadata: authUser.app_metadata,
        profile: finalProfile,
        userRoles: (finalRoles || []).map((r) => r.role),
        academyEnrollmentsCount: finalEnrollments,
        processedAiCourses: enrolledCount,
        userCourseAccessTableSynced: userCourseAccessSynced,
      },
      null,
      2,
    ),
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
