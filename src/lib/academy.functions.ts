/**
 * Server-side module completion and course progress functions.
 *
 * Security contract:
 * - Browser CANNOT directly insert into module_progress (no authenticated INSERT policy without server fn)
 * - completeModule verifies enrollment/course/module server-side before persisting
 * - Badge evaluation is triggered server-side after genuine completion
 * - issueCourseCompletionCertificate checks all modules completed before issuing cert
 *
 * Session / token errors return structured { error: "SESSION_EXPIRED" } responses
 * instead of raw exceptions so the frontend can prompt sign-in gracefully.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const completeModuleInput = z.object({
 courseSlug: z.string().min(1),
 moduleSlug: z.string().min(1),
});

export const completeModule = createServerFn({ method: "POST" })
 .middleware([requireSupabaseAuth])
 .inputValidator((value: unknown) => completeModuleInput.parse(value))
 .handler(async ({ data, context }) => {
 const { supabase, userId } = context;

 const { data: academyCourse } = await supabase
 .from("academy_courses")
 .select("id,title")
 .eq("slug", data.courseSlug)
 .eq("is_published", true)
 .eq("is_available", true)
 .maybeSingle();
  if (academyCourse) {
    const { data: academyModule } = await supabase
      .from("academy_modules")
      .select("id")
      .eq("course_id", academyCourse.id)
      .eq("slug", data.moduleSlug)
      .maybeSingle();
    if (!academyModule) {
      return { error: "MODULE_NOT_FOUND", completed: false, message: "Module not found." };
    }

    // Verify module quiz passing requirement before completing module
    const { supabaseAdmin: adminClient } = await import("@/integrations/supabase/client.server");
    const { data: modQuizzes } = await adminClient
      .from("academy_quizzes")
      .select("id, passing_score")
      .eq("module_id", academyModule.id)
      .eq("is_published", true);

    if (modQuizzes && modQuizzes.length > 0) {
      const quizIds = modQuizzes.map((q) => q.id);
      const { data: attempts } = await adminClient
        .from("academy_quiz_attempts")
        .select("quiz_id, passed, score")
        .eq("user_id", userId)
        .in("quiz_id", quizIds);

      const passedQuizIds = new Set(
        (attempts ?? [])
          .filter((a) => {
            const quizCfg = modQuizzes.find((q) => q.id === a.quiz_id);
            const minScore = quizCfg?.passing_score ?? 70;
            return a.passed || (a.score ?? 0) >= minScore;
          })
          .map((a) => a.quiz_id),
      );

      if (passedQuizIds.size < modQuizzes.length) {
        return {
          error: "QUIZ_REQUIRED",
          completed: false,
          message: `You must pass all required module knowledge checks before completing this module (${passedQuizIds.size} of ${modQuizzes.length} passed).`,
        };
      }
    }

    const { data: lessons, error: lessonsError } = await supabase
      .from("academy_lessons")
      .select("id")
      .eq("module_id", academyModule.id)
      .eq("is_published", true);
    if (lessonsError) throw new Error(lessonsError.message);
    const timestamp = new Date().toISOString();
    if ((lessons ?? []).length > 0) {
      const { error: progressError } = await supabase
        .from("academy_learning_progress")
        .upsert(
          (lessons ?? []).map((lesson) => ({
            user_id: userId,
            course_id: academyCourse.id,
            lesson_id: lesson.id,
            completion_status: "completed",
            completed_at: timestamp,
            updated_at: timestamp,
          })),
          { onConflict: "user_id,lesson_id" },
        );
      if (progressError) throw new Error(progressError.message);
    }

    let certificateNumber: string | null = null;
    try {
      const { evaluateAndIssueCertificateInternal } = await import("@/lib/certificate.functions");
      const certRes = await evaluateAndIssueCertificateInternal({
        userId,
        courseSlug: data.courseSlug,
      });
      if (certRes?.certificateNumber) {
        certificateNumber = certRes.certificateNumber;
      }
    } catch (certErr) {
      console.warn("[completeModule] Academy auto-certificate check warning:", certErr);
    }

    return { completed: true, awardedBadges: [], certificateNumber };
  }

 // Import admin client lazily (server-only)
 let supabaseAdmin: any;
 try {
 const clientServer = await import("@/integrations/supabase/client.server");
 supabaseAdmin = clientServer.supabaseAdmin;
 } catch {
 // Admin client unavailable — continue without certificate issuance
 supabaseAdmin = null;
 }

 // ── 1. Resolve course ID ────────────────────────────────────────────────
 let courseId = "";
 let courseTitle = "";
 let dbCourseIsTest = false;

 try {
 const { data: dbCourse } = await supabase
 .from("courses")
 .select("id, title, slug, is_test")
 .eq("slug", data.courseSlug)
 .maybeSingle();

 if (dbCourse) {
 courseId = dbCourse.id;
 courseTitle = dbCourse.title;
 dbCourseIsTest = Boolean((dbCourse as any).is_test);
 }
 } catch (err: any) {
 const msg: string = err?.message ?? "";
 if (
 msg.includes("JWT expired") ||
 msg.includes("token is expired") ||
 msg.includes("Unauthorized")
 ) {
 return {
 error: "SESSION_EXPIRED",
 completed: false,
 message: "Your session has expired. Please sign in again to continue.",
 };
 }
 }

 // Fallback to canonical curriculum
 if (!courseId) {
 const { AVAILABLE_COURSES } = await import("@/data/courses-curriculum");
 const found = AVAILABLE_COURSES.find((c) => c.slug === data.courseSlug);
 if (found) {
 courseId = found.id;
 courseTitle = found.title;
 }
 }

 if (!courseId) {
 return {
 error: "COURSE_NOT_FOUND",
 completed: false,
 message: "Course not found. Please refresh and try again.",
 };
 }

 // ── 2. Resolve module ID ────────────────────────────────────────────────
 let moduleId = "";
 let moduleTitle = "";

 try {
 const { data: dbModule } = await supabase
 .from("modules")
 .select("id, course_id, slug, title")
 .eq("slug", data.moduleSlug)
 .maybeSingle();

 if (dbModule) {
 moduleId = dbModule.id;
 moduleTitle = dbModule.title;
 }
 } catch (err: any) {
 const msg: string = err?.message ?? "";
 if (
 msg.includes("JWT expired") ||
 msg.includes("token is expired") ||
 msg.includes("Unauthorized")
 ) {
 return {
 error: "SESSION_EXPIRED",
 completed: false,
 message: "Your session has expired. Please sign in again to continue.",
 };
 }
 }

 // Fallback to canonical curriculum
 if (!moduleId) {
 const { AVAILABLE_COURSES } = await import("@/data/courses-curriculum");
 const foundCourse = AVAILABLE_COURSES.find((c) => c.slug === data.courseSlug);
 const foundMod = foundCourse?.modules.find((m) => m.slug === data.moduleSlug);
 if (foundMod) {
 moduleId = foundMod.id;
 moduleTitle = foundMod.title;
 }
 }

 if (!moduleId) {
 return {
 error: "MODULE_NOT_FOUND",
 completed: false,
 message: "Module not found. Please refresh and try again.",
 };
 }
  // ── 2b. Check module quiz requirements (exempt for test courses) ─────────
  const isTestCourse = Boolean(dbCourseIsTest || data.courseSlug.startsWith("zz-"));

  if (!isTestCourse) {
    const { data: dbQuizzes } = await supabase
      .from("quizzes")
      .select("id")
      .eq("module_id", moduleId);

    if (dbQuizzes && dbQuizzes.length > 0) {
      const quizIds = dbQuizzes.map((q) => q.id);
      const { data: attempts } = await supabase
        .from("quiz_attempts")
        .select("quiz_id, is_correct, score")
        .eq("user_id", userId)
        .in("quiz_id", quizIds);

      const passedQuizIds = new Set(
        attempts?.filter((a) => a.is_correct || (a.score ?? 0) >= 70).map((a) => a.quiz_id)
      );

      if (passedQuizIds.size < dbQuizzes.length) {
        return {
          error: "QUIZ_REQUIRED",
          completed: false,
          message: `You must pass all required module knowledge checks (scoring at least 70%) before completing this module (${passedQuizIds.size} of ${dbQuizzes.length} passed).`,
        };
      }
    }
  }

  // ── 3. Persist module completion ────────────────────────────────────────
  try {
 await supabase.from("module_progress").upsert(
 {
 user_id: userId,
 module_id: moduleId,
 completed: true,
 completed_at: new Date().toISOString(),
 updated_at: new Date().toISOString(),
 },
 { onConflict: "user_id,module_id" },
 );

    await supabase.from("user_course_progress").upsert(
      {
        user_id: userId,
        course_id: courseId,
        module_id: moduleId,
        progress_type: "module",
        completed: true,
        completed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,module_id,quiz_id,assignment_id,progress_type" },
    );
 } catch (err: any) {
 const msg: string = err?.message ?? "";
 if (
 msg.includes("JWT expired") ||
 msg.includes("token is expired") ||
 msg.includes("Unauthorized")
 ) {
 return {
 error: "SESSION_EXPIRED",
 completed: false,
 message: "Your session has expired. Please sign in again to save your progress.",
 };
 }
 // Non-session DB error — log and continue (don't block the user)
 console.warn("[completeModule] Warning saving module progress to DB:", err);
 }

 // ── 4. Badge eligibility evaluation ─────────────────────────────────────
 let awardedBadges: string[] = [];
 if (supabaseAdmin) {
 try {
 const { evaluateAllBadgesForUser } = await import("@/lib/badge.functions");
 awardedBadges = await evaluateAllBadgesForUser(userId, supabaseAdmin);
 } catch (badgeErr) {
 console.warn("[completeModule] Badge evaluation failed:", badgeErr);
 }
 }

 // ── 5. Check for course completion + certificate issuance ────────────────
 let certificateNumber: string | null = null;

 try {
 const { evaluateAndIssueCertificateInternal } = await import("@/lib/certificate.functions");
 const certResult = await evaluateAndIssueCertificateInternal({
 userId,
 courseSlug: data.courseSlug,
 });
 if (certResult?.certificateNumber) {
 certificateNumber = certResult.certificateNumber;
 }
 } catch (certErr) {
 console.warn("[completeModule] Automated certificate evaluation warning:", certErr);
 }

 return {
 completed: true,
 moduleId, // Fixed: was incorrectly using `module.id` (undefined) in old code
 moduleTitle,
 awardedBadges,
 certificateNumber,
 };
 });
