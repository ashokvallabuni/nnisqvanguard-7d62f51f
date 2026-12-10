import type { TypedSupabaseClient } from "../clients/supabase.server";
import { DEFAULT_PASSING_SCORE } from "@/shared/constants/academy.constants";

export interface ResolvedAnswerKey {
  correctOption: number;
  explanation: string | null;
  division: "ai" | "cybersecurity";
  academyQuizId: string | null;
  passingScore: number;
}

/**
 * Resolves the authoritative answer key for a quiz question ID strictly on the server.
 * Supports:
 *  1. Service-role direct lookup on `public.quizzes` (Cybersecurity division)
 *  2. Service-role direct lookup on `public.academy_quiz_questions` + `public.academy_quizzes` (AI division)
 *  3. Canonical server-side curriculum fallback matched by ID or authenticated question text
 */
export async function findAssessmentAnswerKey(params: {
  adminDb: TypedSupabaseClient | null;
  userDb: TypedSupabaseClient;
  quizId: string;
  moduleId: string;
  courseId: string;
}): Promise<{ answerKey: ResolvedAnswerKey | null; validationError?: string }> {
  const { adminDb, userDb, quizId, moduleId, courseId } = params;

  // 1. Privileged lookup via service-role client (primary path)
  if (adminDb) {
    const { data: legacyQuiz } = await adminDb
      .from("quizzes")
      .select("id, module_id, question, correct_option, explanation")
      .eq("id", quizId)
      .maybeSingle();

    if (legacyQuiz) {
      if (legacyQuiz.module_id !== moduleId) {
        return {
          answerKey: null,
          validationError: "This quiz question does not belong to the specified module.",
        };
      }
      return {
        answerKey: {
          correctOption: legacyQuiz.correct_option,
          explanation: legacyQuiz.explanation,
          division: "cybersecurity",
          academyQuizId: null,
          passingScore: DEFAULT_PASSING_SCORE,
        },
      };
    }

    const { data: academyQuestion } = await adminDb
      .from("academy_quiz_questions")
      .select("id, quiz_id, correct_answer, explanation")
      .eq("id", quizId)
      .maybeSingle();

    if (academyQuestion) {
      const { data: academyQuiz } = await adminDb
        .from("academy_quizzes")
        .select("id, module_id, course_id, passing_score")
        .eq("id", academyQuestion.quiz_id)
        .maybeSingle();

      if (
        !academyQuiz ||
        academyQuiz.module_id !== moduleId ||
        academyQuiz.course_id !== courseId
      ) {
        return {
          answerKey: null,
          validationError: "This quiz question does not belong to the specified course module.",
        };
      }

      return {
        answerKey: {
          correctOption: academyQuestion.correct_answer,
          explanation: academyQuestion.explanation,
          division: "ai",
          academyQuizId: academyQuiz.id,
          passingScore: academyQuiz.passing_score ?? DEFAULT_PASSING_SCORE,
        },
      };
    }
  }

  // 2. Resilient fallback when service-role env var is absent:
  //    Read public question text (allowed by column-level GRANT) and match server-side curriculum
  let publicQuestionText: string | null = null;
  try {
    const { data: pubQuiz } = await userDb
      .from("quizzes")
      .select("id, module_id, question")
      .eq("id", quizId)
      .maybeSingle();
    if (pubQuiz) {
      if (pubQuiz.module_id !== moduleId) {
        return {
          answerKey: null,
          validationError: "This quiz question does not belong to the specified module.",
        };
      }
      publicQuestionText = pubQuiz.question.trim().toLowerCase();
    }
  } catch {
    // Non-fatal
  }

  try {
    const { AVAILABLE_COURSES } = await import("@/data/courses-curriculum");
    for (const course of AVAILABLE_COURSES) {
      for (const mod of course.modules) {
        const foundQuiz = mod.quizzes.find(
          (q) =>
            q.id === quizId ||
            quizId.startsWith(`q-${mod.slug}-`) ||
            (publicQuestionText !== null &&
              q.question.trim().toLowerCase() === publicQuestionText),
        );
        if (foundQuiz) {
          return {
            answerKey: {
              correctOption: foundQuiz.correct_option,
              explanation: foundQuiz.explanation ?? null,
              division: "cybersecurity",
              academyQuizId: null,
              passingScore: DEFAULT_PASSING_SCORE,
            },
          };
        }
      }
    }
  } catch {
    // Non-fatal
  }

  return { answerKey: null };
}

export async function countPreviousQuizAttempts(params: {
  db: TypedSupabaseClient;
  userId: string;
  quizId: string;
  academyQuizId: string | null;
}): Promise<number> {
  const { db, userId, quizId, academyQuizId } = params;
  try {
    if (academyQuizId) {
      const { count } = await db
        .from("academy_quiz_attempts")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("quiz_id", academyQuizId);
      return count ?? 0;
    }
    const { count } = await db
      .from("quiz_attempts")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("quiz_id", quizId);
    return count ?? 0;
  } catch {
    return 0;
  }
}

export async function recordVerifiedQuizAttempt(params: {
  db: TypedSupabaseClient;
  userId: string;
  courseId: string;
  moduleId: string;
  quizId: string;
  academyQuizId: string | null;
  selectedOption: number;
  isCorrect: boolean;
  passed: boolean;
  score: number;
  attemptNumber: number;
}): Promise<void> {
  const {
    db,
    userId,
    courseId,
    moduleId,
    quizId,
    academyQuizId,
    selectedOption,
    isCorrect,
    passed,
    score,
    attemptNumber,
  } = params;

  const nowIso = new Date().toISOString();

  if (academyQuizId) {
    const { error } = await db.from("academy_quiz_attempts").insert({
      user_id: userId,
      quiz_id: academyQuizId,
      score,
      passed,
      answers: {
        question_id: quizId,
        selected_option: selectedOption,
        attempt_number: attemptNumber,
      },
      attempted_at: nowIso,
    });
    if (error) {
      console.error("[assessment.repository] Failed inserting academy_quiz_attempts:", error);
    }
    return;
  }

  const { error } = await db.from("quiz_attempts").insert({
    user_id: userId,
    quiz_id: quizId,
    selected_option: selectedOption,
    is_correct: isCorrect,
    score,
    attempt_number: attemptNumber,
  });
  if (error) {
    console.error("[assessment.repository] Failed inserting quiz_attempts:", error);
  }

  await db.from("user_course_progress").upsert(
    {
      user_id: userId,
      course_id: courseId,
      module_id: moduleId,
      quiz_id: quizId,
      progress_type: "quiz",
      completed: passed,
      score,
      response: String(selectedOption),
      completed_at: passed ? nowIso : null,
      updated_at: nowIso,
    },
    { onConflict: "user_id,module_id,quiz_id,assignment_id,progress_type" },
  );

  const { data: existingModProgress } = await db
    .from("module_progress")
    .select("quiz_score, completed")
    .eq("user_id", userId)
    .eq("module_id", moduleId)
    .maybeSingle();

  const bestScore = Math.max(existingModProgress?.quiz_score ?? 0, score);

  await db.from("module_progress").upsert(
    {
      user_id: userId,
      module_id: moduleId,
      quiz_score: bestScore,
      completed: existingModProgress?.completed ?? false,
      updated_at: nowIso,
    },
    { onConflict: "user_id,module_id" },
  );
}
