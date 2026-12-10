import type { TypedSupabaseClient } from "../clients/supabase.server";
import { getAdminSupabaseOrNull, getServerDbClient } from "../clients/supabase.server";
import {
  countPreviousQuizAttempts,
  findAssessmentAnswerKey,
  recordVerifiedQuizAttempt,
} from "../repositories/assessment.repository";
import { findCourseSlugById } from "../repositories/course.repository";
import { evaluateAndIssueCertificateService } from "./certificate-lifecycle.service";
import type { QuizSubmitInput } from "@/shared/schemas/assessment.schema";
import type { QuizVerificationResult } from "@/shared/contracts/api.contracts";

function isSessionExpiredMessage(msg: string): boolean {
  return (
    msg.includes("JWT expired") ||
    msg.includes("invalid JWT") ||
    msg.includes("token is expired") ||
    msg.includes("Unauthorized")
  );
}

/**
 * Authoritative server-side assessment verification service across both Academy divisions.
 * Never returns `correct_option` / `correct_answer` to the client.
 */
export async function verifyQuizAnswerService(params: {
  userId: string;
  userSupabase: TypedSupabaseClient;
  input: QuizSubmitInput;
}): Promise<QuizVerificationResult> {
  const { userId, userSupabase, input } = params;
  const adminDb = await getAdminSupabaseOrNull();
  const { db } = await getServerDbClient(userSupabase);

  // 1. Resolve answer key securely on the server
  let resolved;
  try {
    resolved = await findAssessmentAnswerKey({
      adminDb,
      userDb: userSupabase,
      quizId: input.quizId,
      moduleId: input.moduleId,
      courseId: input.courseId,
    });
  } catch (err: any) {
    const msg = err?.message ?? "";
    if (isSessionExpiredMessage(msg)) {
      return {
        error: "SESSION_EXPIRED",
        is_correct: false,
        score: 0,
        status: "FAILED",
        attempt_number: 0,
        explanation: "Your session has expired. Please sign in again to continue.",
      };
    }
    console.error("[assessment-verification.service] Lookup error:", err);
    return {
      error: "ASSESSMENT_LOOKUP_FAILED",
      is_correct: false,
      score: 0,
      status: "FAILED",
      attempt_number: 0,
      explanation: "Unable to load assessment metadata right now. Please try again.",
    };
  }

  if (resolved.validationError) {
    return {
      error: "QUIZ_INVALID",
      is_correct: false,
      score: 0,
      status: "FAILED",
      attempt_number: 0,
      explanation: resolved.validationError,
    };
  }

  if (!resolved.answerKey) {
    // Fallback to PostgreSQL SECURITY DEFINER RPC when service-role key is absent
    if (!adminDb) {
      try {
        const { data: rpcRes, error: rpcErr } = await (userSupabase as any).rpc(
          "verify_quiz_answer_secure",
          {
            p_quiz_id: input.quizId,
            p_module_id: input.moduleId,
            p_course_id: input.courseId,
            p_selected_option: input.selectedOption,
          },
        );
        if (!rpcErr && rpcRes && typeof rpcRes === "object") {
          return rpcRes as QuizVerificationResult;
        }
      } catch {
        // RPC not yet deployed — fall through to config error
      }
      return {
        error: "SERVER_CONFIG_ERROR",
        is_correct: false,
        score: 0,
        status: "FAILED",
        attempt_number: 0,
        explanation:
          "Server assessment verification requires SUPABASE_SERVICE_ROLE_KEY or the verify_quiz_answer_secure RPC in the deployment environment.",
      };
    }
    return {
      error: "QUIZ_NOT_FOUND",
      is_correct: false,
      score: 0,
      status: "FAILED",
      attempt_number: 0,
      explanation: `Quiz assessment not found for ID '${input.quizId}'. Please refresh your browser to load the latest curriculum questions.`,
    };
  }

  const { correctOption, explanation, division, academyQuizId, passingScore } = resolved.answerKey;

  // 2. Compute attempt number (preserving full attempt history)
  const previousCount = await countPreviousQuizAttempts({
    db,
    userId,
    quizId: input.quizId,
    academyQuizId,
  });
  const attemptNumber = previousCount + 1;

  // 3. Server-side evaluation
  const isCorrect = input.selectedOption === correctOption;
  const score = isCorrect ? 100 : 0;
  const passed = isCorrect && score >= passingScore;
  const status = passed ? "PASSED" : "FAILED";

  // 4. Persist verified attempt & progress
  try {
    await recordVerifiedQuizAttempt({
      db,
      userId,
      courseId: input.courseId,
      moduleId: input.moduleId,
      quizId: input.quizId,
      academyQuizId,
      selectedOption: input.selectedOption,
      isCorrect,
      passed,
      score,
      attemptNumber,
    });
  } catch (dbErr: any) {
    const msg = dbErr?.message ?? "";
    if (isSessionExpiredMessage(msg)) {
      return {
        is_correct: isCorrect,
        score,
        status,
        attempt_number: attemptNumber,
        explanation: isCorrect
          ? (explanation ??
            "Correct! However, your session has expired. Please sign in again to save your progress.")
          : explanation
            ? `Incorrect. ${explanation}`
            : "Incorrect. Review the lesson and try again.",
        warning: "SESSION_EXPIRED",
      };
    }
    console.warn("[assessment-verification.service] Progress persistence warning:", dbErr);
  }

  // 5. Trigger automated certificate issuance if eligible
  let certificateNumber: string | null = null;
  if (passed && adminDb) {
    try {
      const courseSlug = await findCourseSlugById(adminDb, input.courseId, division);
      if (courseSlug) {
        const certResult = await evaluateAndIssueCertificateService({
          userId,
          courseSlug,
        });
        if (certResult?.certificateNumber) {
          certificateNumber = certResult.certificateNumber;
        }
      }
    } catch (certErr) {
      console.warn("[assessment-verification.service] Auto-certificate check warning:", certErr);
    }
  }

  return {
    is_correct: isCorrect,
    score,
    status,
    attempt_number: attemptNumber,
    explanation: isCorrect
      ? (explanation ?? "Correct! Excellent work.")
      : explanation
        ? `Incorrect. ${explanation}`
        : "Incorrect. Review the lesson and try again.",
    certificateNumber,
  };
}
