import type { TypedSupabaseClient } from "../clients/supabase.server";
import { DEFAULT_PASSING_SCORE } from "@/shared/constants/academy.constants";

export async function verifyAcademyQuizIdsPassed(params: {
  db: TypedSupabaseClient;
  userId: string;
  quizzes: Array<{ id: string; passing_score: number | null }>;
}): Promise<{ ok: boolean; passedCount: number; requiredCount: number }> {
  const { db, userId, quizzes } = params;
  if (!quizzes || quizzes.length === 0) {
    return { ok: true, passedCount: 0, requiredCount: 0 };
  }

  const quizIds = quizzes.map((q) => q.id);
  const [{ data: questions }, { data: attempts }] = await Promise.all([
    db.from("academy_quiz_questions").select("id, quiz_id").in("quiz_id", quizIds),
    db
      .from("academy_quiz_attempts")
      .select("quiz_id, passed, score, answers")
      .eq("user_id", userId)
      .in("quiz_id", quizIds),
  ]);

  const qCountByQuiz = new Map<string, number>();
  for (const qq of questions ?? []) {
    qCountByQuiz.set(qq.quiz_id, (qCountByQuiz.get(qq.quiz_id) ?? 0) + 1);
  }

  const passedQuestionIdsByQuiz = new Map<string, Set<string>>();
  for (const a of attempts ?? []) {
    if (!a.passed && (a.score ?? 0) < DEFAULT_PASSING_SCORE) continue;
    const set = passedQuestionIdsByQuiz.get(a.quiz_id) ?? new Set<string>();
    const qid = (a.answers as any)?.question_id;
    set.add(typeof qid === "string" && qid ? qid : a.quiz_id);
    passedQuestionIdsByQuiz.set(a.quiz_id, set);
  }

  let passedQuizCount = 0;
  for (const cfg of quizzes) {
    const totalQ = qCountByQuiz.get(cfg.id) ?? 1;
    const passPct = cfg.passing_score ?? DEFAULT_PASSING_SCORE;
    const requiredQ = Math.max(1, Math.ceil((totalQ * passPct) / 100));
    const solvedQ = passedQuestionIdsByQuiz.get(cfg.id)?.size ?? 0;
    if (solvedQ >= requiredQ) {
      passedQuizCount++;
    }
  }

  return {
    ok: passedQuizCount >= quizzes.length,
    passedCount: passedQuizCount,
    requiredCount: quizzes.length,
  };
}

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

  return verifyAcademyQuizIdsPassed({
    db,
    userId,
    quizzes: modQuizzes ?? [],
  });
}

export async function verifyAcademyLessonQuizzesPassed(params: {
  db: TypedSupabaseClient;
  userId: string;
  moduleId: string;
  lessonSlug: string;
}): Promise<{ ok: boolean; passedCount: number; requiredCount: number }> {
  const { db, userId, moduleId, lessonSlug } = params;
  const { data: modQuizzes } = await db
    .from("academy_quizzes")
    .select("id, title, passing_score")
    .eq("module_id", moduleId)
    .eq("is_published", true);

  const matching = (modQuizzes ?? []).filter((q) =>
    q.title.startsWith(`[${lessonSlug}]`),
  );
  const target = matching.length > 0 ? matching : (modQuizzes ?? []);

  return verifyAcademyQuizIdsPassed({
    db,
    userId,
    quizzes: target,
  });
}

export async function markAcademyLessonCompleted(params: {
  db: TypedSupabaseClient;
  userId: string;
  courseId: string;
  lessonId: string;
}): Promise<void> {
  const { db, userId, courseId, lessonId } = params;
  const timestamp = new Date().toISOString();
  const { error } = await db.from("academy_learning_progress").upsert(
    {
      user_id: userId,
      course_id: courseId,
      lesson_id: lessonId,
      completion_status: "completed",
      completed_at: timestamp,
      updated_at: timestamp,
    },
    { onConflict: "user_id,lesson_id" },
  );
  if (error) throw new Error(error.message);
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
