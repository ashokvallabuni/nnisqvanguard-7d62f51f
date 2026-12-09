/**
 * Server-side quiz scoring function.
 *
 * Security contract:
 * - Browser submits ONLY: quizId, moduleId, courseId, selectedOption (number)
 * - Server fetches answer keys server-side via service-role (supabaseAdmin)
 *   because column-level GRANTs revoke correct_option / explanation from authenticated clients
 * - is_correct, score, and status are calculated strictly server-side
 * - correct_option is never returned to the browser
 * - Supports both Cybersecurity & Defence (courses / quizzes) and AI & Emerging (academy_courses / academy_quizzes)
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const quizSubmitInput = z.object({
  quizId: z.string().min(1),
  moduleId: z.string().min(1),
  courseId: z.string().min(1),
  selectedOption: z.number().int().min(0),
});

export const submitQuizAnswer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((value: unknown) => quizSubmitInput.parse(value))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    let supabaseAdmin: typeof import("@/integrations/supabase/client.server").supabaseAdmin;
    try {
      const serverClient = await import("@/integrations/supabase/client.server");
      supabaseAdmin = serverClient.supabaseAdmin;
    } catch (adminErr: any) {
      console.error("[submitQuizAnswer] Server Supabase client unavailable:", adminErr);
      return {
        error: "SERVER_CONFIG_ERROR",
        is_correct: false,
        score: 0,
        status: "FAILED" as const,
        attempt_number: 0,
        explanation:
          "Assessment verification service is temporarily misconfigured on the server. Please contact support.",
      };
    }

    // ── 1. Fetch answer key server-side (never trust the client) ──────────────
    let correctOption: number | null = null;
    let quizExplanation: string | null = null;
    let academyQuizId: string | null = null;
    let passingScore = 70;
    let resolvedCourseSlug: string | null = null;

    // 1a. Legacy Cybersecurity & Defence quizzes table (uses supabaseAdmin because
    //     correct_option & explanation are column-revoked from authenticated JWTs)
    try {
      const { data: dbQuiz, error: dbQuizError } = await supabaseAdmin
        .from("quizzes")
        .select("id, module_id, question, correct_option, explanation")
        .eq("id", data.quizId)
        .maybeSingle();

      if (dbQuizError) {
        console.warn("[submitQuizAnswer] Legacy quizzes lookup warning:", dbQuizError.message);
      }

      if (dbQuiz) {
        if (dbQuiz.module_id !== data.moduleId) {
          return {
            error: "QUIZ_INVALID",
            is_correct: false,
            score: 0,
            status: "FAILED" as const,
            attempt_number: 0,
            explanation: "This quiz question does not belong to the specified module.",
          };
        }
        correctOption = dbQuiz.correct_option;
        quizExplanation = dbQuiz.explanation;
      }
    } catch (dbErr: any) {
      const msg: string = dbErr?.message ?? "";
      if (
        msg.includes("JWT expired") ||
        msg.includes("invalid JWT") ||
        msg.includes("token is expired") ||
        msg.includes("Unauthorized")
      ) {
        return {
          error: "SESSION_EXPIRED",
          is_correct: false,
          score: 0,
          status: "FAILED" as const,
          attempt_number: 0,
          explanation: "Your session has expired. Please sign in again to continue.",
        };
      }
      console.warn("[submitQuizAnswer] Legacy quiz lookup exception:", dbErr);
    }

    // 1b. AI & Emerging Technologies academy_quiz_questions / academy_quizzes
    if (correctOption === null) {
      try {
        const { data: academyQuestion, error: academyQuestionError } = await supabaseAdmin
          .from("academy_quiz_questions")
          .select("id, quiz_id, correct_answer, explanation")
          .eq("id", data.quizId)
          .maybeSingle();

        if (academyQuestionError) {
          console.warn(
            "[submitQuizAnswer] Academy question lookup warning:",
            academyQuestionError.message,
          );
        }

        if (academyQuestion) {
          const { data: academyQuiz, error: academyQuizError } = await supabaseAdmin
            .from("academy_quizzes")
            .select("id, module_id, course_id, passing_score")
            .eq("id", academyQuestion.quiz_id)
            .maybeSingle();

          if (academyQuizError) {
            console.warn(
              "[submitQuizAnswer] Academy quiz lookup warning:",
              academyQuizError.message,
            );
          }

          if (
            !academyQuiz ||
            academyQuiz.module_id !== data.moduleId ||
            academyQuiz.course_id !== data.courseId
          ) {
            return {
              error: "QUIZ_INVALID",
              is_correct: false,
              score: 0,
              status: "FAILED" as const,
              attempt_number: 0,
              explanation: "This quiz question does not belong to the specified course module.",
            };
          }

          correctOption = academyQuestion.correct_answer;
          quizExplanation = academyQuestion.explanation;
          academyQuizId = academyQuiz.id;
          passingScore = academyQuiz.passing_score ?? 70;
        }
      } catch (academyErr: any) {
        console.warn("[submitQuizAnswer] Academy quiz lookup exception:", academyErr);
      }
    }

    // ── 2. Canonical static curriculum fallback (for static curriculum fallback IDs)
    if (correctOption === null) {
      try {
        const { AVAILABLE_COURSES } = await import("@/data/courses-curriculum");
        outer: for (const course of AVAILABLE_COURSES) {
          for (const mod of course.modules) {
            const foundQuiz = mod.quizzes.find(
              (q) => q.id === data.quizId || data.quizId.startsWith(`q-${mod.slug}-`),
            );
            if (foundQuiz) {
              correctOption = foundQuiz.correct_option;
              quizExplanation = foundQuiz.explanation;
              break outer;
            }
          }
        }
      } catch {
        // Non-fatal fallback
      }
    }

    if (correctOption === null) {
      return {
        error: "QUIZ_NOT_FOUND",
        is_correct: false,
        score: 0,
        status: "FAILED" as const,
        attempt_number: 0,
        explanation: `Quiz assessment not found for ID '${data.quizId}'. Please refresh your browser to load the latest curriculum questions.`,
      };
    }

    // ── 3. Count existing attempts (preserve full attempt history) ────────────
    let attemptNumber = 1;
    try {
      if (academyQuizId) {
        const { count: existingAttempts } = await supabaseAdmin
          .from("academy_quiz_attempts")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId)
          .eq("quiz_id", academyQuizId);
        attemptNumber = (existingAttempts ?? 0) + 1;
      } else {
        const { count: existingAttempts } = await supabaseAdmin
          .from("quiz_attempts")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId)
          .eq("quiz_id", data.quizId);
        attemptNumber = (existingAttempts ?? 0) + 1;
      }
    } catch {
      attemptNumber = 1;
    }

    // ── 4. Server-side correctness evaluation ─────────────────────────────────
    const isCorrect = data.selectedOption === correctOption;
    const score = isCorrect ? 100 : 0;
    const passed = isCorrect && score >= passingScore;
    const status = passed ? ("PASSED" as const) : ("FAILED" as const);

    // ── 5. Persist verified quiz attempt & progress ───────────────────────────
    try {
      const nowIso = new Date().toISOString();
      if (academyQuizId) {
        const { error: attemptInsertErr } = await supabaseAdmin
          .from("academy_quiz_attempts")
          .insert({
            user_id: userId,
            quiz_id: academyQuizId,
            score,
            passed,
            answers: {
              question_id: data.quizId,
              selected_option: data.selectedOption,
              attempt_number: attemptNumber,
            },
            attempted_at: nowIso,
          });
        if (attemptInsertErr) {
          console.error("[submitQuizAnswer] Failed to save academy_quiz_attempts:", attemptInsertErr);
        }
      } else {
        const { error: attemptInsertErr } = await supabaseAdmin.from("quiz_attempts").insert({
          user_id: userId,
          quiz_id: data.quizId,
          selected_option: data.selectedOption,
          is_correct: isCorrect,
          score,
          attempt_number: attemptNumber,
        });
        if (attemptInsertErr) {
          console.error("[submitQuizAnswer] Failed to save quiz_attempts:", attemptInsertErr);
        }

        // Upsert user_course_progress (idempotent)
        await supabaseAdmin.from("user_course_progress").upsert(
          {
            user_id: userId,
            course_id: data.courseId,
            module_id: data.moduleId,
            quiz_id: data.quizId,
            progress_type: "quiz",
            completed: passed,
            score,
            response: String(data.selectedOption),
            completed_at: passed ? nowIso : null,
            updated_at: nowIso,
          },
          { onConflict: "user_id,module_id,quiz_id,assignment_id,progress_type" },
        );

        // Track best score in module_progress without overwriting completion status
        const { data: existingModProgress } = await supabaseAdmin
          .from("module_progress")
          .select("quiz_score, completed")
          .eq("user_id", userId)
          .eq("module_id", data.moduleId)
          .maybeSingle();

        const previousBest = existingModProgress?.quiz_score ?? 0;
        const bestScore = Math.max(previousBest, score);

        await supabaseAdmin.from("module_progress").upsert(
          {
            user_id: userId,
            module_id: data.moduleId,
            quiz_score: bestScore,
            completed: existingModProgress?.completed ?? false,
            updated_at: nowIso,
          },
          { onConflict: "user_id,module_id" },
        );
      }
    } catch (dbErr: any) {
      const msg: string = dbErr?.message ?? "";
      if (
        msg.includes("JWT expired") ||
        msg.includes("token is expired") ||
        msg.includes("Unauthorized")
      ) {
        return {
          is_correct: isCorrect,
          score,
          status,
          attempt_number: attemptNumber,
          explanation: isCorrect
            ? (quizExplanation ??
              "Correct! However, your session has expired. Please sign in again to save your progress.")
            : quizExplanation
              ? `Incorrect. ${quizExplanation}`
              : "Incorrect. Review the lesson and try again.",
          warning: "SESSION_EXPIRED",
        };
      }
      console.warn("[submitQuizAnswer] Warning saving progress to DB:", dbErr);
    }

    // ── 6. Check for course completion & automated certificate issuance ───────
    let certificateNumber: string | null = null;
    if (passed) {
      try {
        if (academyQuizId) {
          const { data: acRow } = await supabaseAdmin
            .from("academy_courses")
            .select("slug")
            .eq("id", data.courseId)
            .maybeSingle();
          resolvedCourseSlug = acRow?.slug ?? null;
        } else {
          const { data: courseRow } = await supabaseAdmin
            .from("courses")
            .select("slug")
            .eq("id", data.courseId)
            .maybeSingle();
          resolvedCourseSlug = courseRow?.slug ?? null;
        }

        if (resolvedCourseSlug) {
          const { evaluateAndIssueCertificateInternal } = await import(
            "@/lib/certificate.functions"
          );
          const certResult = await evaluateAndIssueCertificateInternal({
            userId,
            courseSlug: resolvedCourseSlug,
          });
          if (certResult?.certificateNumber) {
            certificateNumber = certResult.certificateNumber;
          }
        }
      } catch (certErr) {
        console.warn("[submitQuizAnswer] Auto-certificate check warning:", certErr);
      }
    }

    // ── 7. Return verified result — correct_option is NEVER included ──────────
    return {
      is_correct: isCorrect,
      score,
      status,
      attempt_number: attemptNumber,
      explanation: isCorrect
        ? (quizExplanation ?? "Correct! Excellent work.")
        : quizExplanation
          ? `Incorrect. ${quizExplanation}`
          : "Incorrect. Review the lesson and try again.",
      certificateNumber,
    };
  });
