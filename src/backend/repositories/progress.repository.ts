import type { TypedSupabaseClient } from "../clients/supabase.server";
import { DEFAULT_PASSING_SCORE } from "@/shared/constants/academy.constants";

export async function verifyAcademyModuleQuizzesPassed(params: {
  db: TypedSupabaseClient;
  userId: string;
  moduleId: string;
}): Promise<{ ok: boolean; passedCount: number; requiredCount: number }> {
  const { db, userId, moduleId } = params;
  const { data: modQuizzes } = await db
    .from("academy_quizzes")
    .select("id, passing_score")
    .eq("module_id", moduleId)
    .eq("is_published", true);

  if (!modQuizzes || modQuizzes.length === 0) {
    return { ok: true, passedCount: 0, requiredCount: 0 };
  }

  const quizIds = modQuizzes.map((q) => q.id);
  const { data: attempts } = await db
    .from("academy_quiz_attempts")
    .select("quiz_id, passed, score")
    .eq("user_id", userId)
    .in("quiz_id", quizIds);

  const passedIds = new Set(
    (attempts ?? [])
      .filter((a) => {
        const cfg = modQuizzes.find((q) => q.id === a.quiz_id);
        return a.passed || (a.score ?? 0) >= (cfg?.passing_score ?? DEFAULT_PASSING_SCORE);
      })
      .map((a) => a.quiz_id),
  );

  return {
    ok: passedIds.size >= modQuizzes.length,
    passedCount: passedIds.size,
    requiredCount: modQuizzes.length,
  };
}

export async function verifyLegacyModuleQuizzesPassed(params: {
  db: TypedSupabaseClient;
  userId: string;
  moduleId: string;
}): Promise<{ ok: boolean; passedCount: number; requiredCount: number }> {
  const { db, userId, moduleId } = params;
  const { data: dbQuizzes } = await db
    .from("quizzes")
    .select("id")
    .eq("module_id", moduleId);

  if (!dbQuizzes || dbQuizzes.length === 0) {
    return { ok: true, passedCount: 0, requiredCount: 0 };
  }

  const quizIds = dbQuizzes.map((q) => q.id);
  const { data: attempts } = await db
    .from("quiz_attempts")
    .select("quiz_id, is_correct, score")
    .eq("user_id", userId)
    .in("quiz_id", quizIds);

  const passedIds = new Set(
    (attempts ?? [])
      .filter((a) => a.is_correct || (a.score ?? 0) >= DEFAULT_PASSING_SCORE)
      .map((a) => a.quiz_id),
  );

  return {
    ok: passedIds.size >= dbQuizzes.length,
    passedCount: passedIds.size,
    requiredCount: dbQuizzes.length,
  };
}

export async function markAcademyModuleLessonsCompleted(params: {
  db: TypedSupabaseClient;
  userId: string;
  courseId: string;
  moduleId: string;
}): Promise<void> {
  const { db, userId, courseId, moduleId } = params;
  const { data: lessons, error: lessonsError } = await db
    .from("academy_lessons")
    .select("id")
    .eq("module_id", moduleId)
    .eq("is_published", true);
  if (lessonsError) throw new Error(lessonsError.message);

  if ((lessons ?? []).length > 0) {
    const timestamp = new Date().toISOString();
    const { error: progressError } = await db.from("academy_learning_progress").upsert(
      (lessons ?? []).map((lesson) => ({
        user_id: userId,
        course_id: courseId,
        lesson_id: lesson.id,
        completion_status: "completed",
        completed_at: timestamp,
        updated_at: timestamp,
      })),
      { onConflict: "user_id,lesson_id" },
    );
    if (progressError) throw new Error(progressError.message);
  }
}

export async function markLegacyModuleCompleted(params: {
  db: TypedSupabaseClient;
  userId: string;
  courseId: string;
  moduleId: string;
}): Promise<void> {
  const { db, userId, courseId, moduleId } = params;
  const nowIso = new Date().toISOString();

  await db.from("module_progress").upsert(
    {
      user_id: userId,
      module_id: moduleId,
      completed: true,
      completed_at: nowIso,
      updated_at: nowIso,
    },
    { onConflict: "user_id,module_id" },
  );

  await db.from("user_course_progress").upsert(
    {
      user_id: userId,
      course_id: courseId,
      module_id: moduleId,
      progress_type: "module",
      completed: true,
      completed_at: nowIso,
      updated_at: nowIso,
    },
    { onConflict: "user_id,module_id,quiz_id,assignment_id,progress_type" },
  );
}
