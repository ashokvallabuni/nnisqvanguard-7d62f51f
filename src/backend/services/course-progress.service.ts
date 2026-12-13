import type { TypedSupabaseClient } from "../clients/supabase.server";
import { getAdminSupabaseOrNull, getServerDbClient } from "../clients/supabase.server";
import { findCourseBySlug } from "../repositories/course.repository";
import {
  markAcademyLessonCompleted,
  markAcademyModuleLessonsCompleted,
  markLegacyModuleCompleted,
  verifyAcademyLessonQuizzesPassed,
  verifyAcademyModuleQuizzesPassed,
  verifyLegacyModuleQuizzesPassed,
} from "../repositories/progress.repository";
import { evaluateAndIssueCertificateService } from "./certificate-lifecycle.service";
import type { CompleteLessonInput, CompleteModuleInput } from "@/shared/schemas/assessment.schema";
import type { ModuleCompletionResult } from "@/shared/contracts/api.contracts";

/**
 * Authoritative server-side per-lesson completion service for AI Academy courses.
 * Unlocks `academy_learning_progress` ONLY after verified passing quiz attempts.
 */
export async function completeAcademyLessonService(params: {
  userId: string;
  userSupabase: TypedSupabaseClient;
  input: CompleteLessonInput;
}): Promise<ModuleCompletionResult> {
  const { userId, userSupabase, input } = params;
  const adminDb = await getAdminSupabaseOrNull();
  const { db } = await getServerDbClient(userSupabase);

  const resolvedCourse = await findCourseBySlug(db, input.courseSlug);
  if (!resolvedCourse || resolvedCourse.division !== "ai") {
    return {
      error: "COURSE_NOT_FOUND",
      completed: false,
      message: "Academy course not found.",
    };
  }

  const { data: lessonRow } = await db
    .from("academy_lessons")
    .select("id, slug, module_id")
    .eq("id", input.lessonId)
    .eq("module_id", input.moduleId)
    .maybeSingle();

  if (!lessonRow) {
    return {
      error: "LESSON_NOT_FOUND",
      completed: false,
      message: "Lesson not found inside this module.",
    };
  }

  const quizGate = await verifyAcademyLessonQuizzesPassed({
    db,
    userId,
    moduleId: input.moduleId,
    lessonSlug: lessonRow.slug,
  });

  if (!quizGate.ok) {
    return {
      error: "QUIZ_REQUIRED",
      completed: false,
      message: "Pass the lesson mastery check questions before marking this lesson complete.",
    };
  }

  await markAcademyLessonCompleted({
    db: userSupabase,
    userId,
    courseId: resolvedCourse.id,
    lessonId: lessonRow.id,
  });

  let certificateNumber: string | null = null;
  if (adminDb) {
    try {
      const certRes = await evaluateAndIssueCertificateService({
        userId,
        courseSlug: input.courseSlug,
      });
      if (certRes?.certificateNumber) {
        certificateNumber = certRes.certificateNumber;
      }
    } catch (certErr) {
      console.warn("[course-progress.service] Academy lesson auto-certificate warning:", certErr);
    }
  }

  return { completed: true, awardedBadges: [], certificateNumber };
}

/**
 * Authoritative server-side module completion service.
 * Enforces mandatory module quiz checks (except designated test courses),
 * persists verified completion, evaluates badges, and triggers certificate issuance.
 */
export async function completeCourseModuleService(params: {
  userId: string;
  userSupabase: TypedSupabaseClient;
  input: CompleteModuleInput;
}): Promise<ModuleCompletionResult> {
  const { userId, userSupabase, input } = params;
  const adminDb = await getAdminSupabaseOrNull();
  const { db } = await getServerDbClient(userSupabase);

  // 1. Resolve course across AI & Cybersecurity divisions
  const resolvedCourse = await findCourseBySlug(db, input.courseSlug);

  if (resolvedCourse?.division === "ai") {
    const { data: academyModule } = await db
      .from("academy_modules")
      .select("id")
      .eq("course_id", resolvedCourse.id)
      .eq("slug", input.moduleSlug)
      .maybeSingle();

    if (!academyModule) {
      return { error: "MODULE_NOT_FOUND", completed: false, message: "Module not found." };
    }

    const quizGate = await verifyAcademyModuleQuizzesPassed({
      db,
      userId,
      moduleId: academyModule.id,
    });

    if (!quizGate.ok) {
      return {
        error: "QUIZ_REQUIRED",
        completed: false,
        message: `You must pass all required module knowledge checks before completing this module (${quizGate.passedCount} of ${quizGate.requiredCount} passed).`,
      };
    }

    await markAcademyModuleLessonsCompleted({
      db: userSupabase,
      userId,
      courseId: resolvedCourse.id,
      moduleId: academyModule.id,
    });

    let certificateNumber: string | null = null;
    if (adminDb) {
      try {
        const certRes = await evaluateAndIssueCertificateService({
          userId,
          courseSlug: input.courseSlug,
        });
        if (certRes?.certificateNumber) {
          certificateNumber = certRes.certificateNumber;
        }
      } catch (certErr) {
        console.warn("[course-progress.service] Academy auto-certificate warning:", certErr);
      }
    }

    return { completed: true, awardedBadges: [], certificateNumber };
  }

  // 2. Cybersecurity & Defence course resolution (with static curriculum fallback)
  let courseId = resolvedCourse?.id ?? "";
  const isTestCourse = resolvedCourse?.isTest ?? input.courseSlug.startsWith("zz-");

  if (!courseId) {
    const { AVAILABLE_COURSES } = await import("@/data/courses-curriculum");
    const found = AVAILABLE_COURSES.find((c) => c.slug === input.courseSlug);
    if (found) {
      courseId = found.id;
    }
  }

  if (!courseId) {
    return {
      error: "COURSE_NOT_FOUND",
      completed: false,
      message: "Course not found. Please refresh and try again.",
    };
  }

  let moduleId = "";
  const { data: dbModule } = await db
    .from("modules")
    .select("id, course_id, slug")
    .eq("course_id", courseId)
    .eq("slug", input.moduleSlug)
    .maybeSingle();

  if (dbModule) {
    moduleId = dbModule.id;
  } else {
    const { data: fallbackMod } = await db
      .from("modules")
      .select("id")
      .eq("slug", input.moduleSlug)
      .maybeSingle();
    if (fallbackMod) {
      moduleId = fallbackMod.id;
    } else {
      const { AVAILABLE_COURSES } = await import("@/data/courses-curriculum");
      const foundCourse = AVAILABLE_COURSES.find((c) => c.slug === input.courseSlug);
      const foundMod = foundCourse?.modules.find((m) => m.slug === input.moduleSlug);
      if (foundMod) moduleId = foundMod.id;
    }
  }

  if (!moduleId) {
    return {
      error: "MODULE_NOT_FOUND",
      completed: false,
      message: "Module not found. Please refresh and try again.",
    };
  }

  if (!isTestCourse) {
    const quizGate = await verifyLegacyModuleQuizzesPassed({
      db,
      userId,
      moduleId,
    });
    if (!quizGate.ok) {
      return {
        error: "QUIZ_REQUIRED",
        completed: false,
        message: `You must pass all required module knowledge checks (scoring at least 70%) before completing this module (${quizGate.passedCount} of ${quizGate.requiredCount} passed).`,
      };
    }
  }

  await markLegacyModuleCompleted({
    db,
    userId,
    courseId,
    moduleId,
  });

  let awardedBadges: string[] = [];
  if (adminDb) {
    try {
      const { evaluateAllBadgesForUser } = await import("@/lib/badge.functions");
      awardedBadges = await evaluateAllBadgesForUser(userId, adminDb);
    } catch (badgeErr) {
      console.warn("[course-progress.service] Badge evaluation warning:", badgeErr);
    }
  }

  let certificateNumber: string | null = null;
  if (adminDb) {
    try {
      const certRes = await evaluateAndIssueCertificateService({
        userId,
        courseSlug: input.courseSlug,
      });
      if (certRes?.certificateNumber) {
        certificateNumber = certRes.certificateNumber;
      }
    } catch (certErr) {
      console.warn("[course-progress.service] Legacy auto-certificate warning:", certErr);
    }
  }

  return {
    completed: true,
    awardedBadges,
    certificateNumber,
  };
}
