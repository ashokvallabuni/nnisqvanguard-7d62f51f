import { submitQuizAnswer } from "@/lib/quiz.functions";
import type { QuizSubmitInput } from "@/shared/schemas/assessment.schema";
import type { QuizVerificationResult } from "@/shared/contracts/api.contracts";

export async function submitModuleQuizAnswer(
  input: QuizSubmitInput,
): Promise<QuizVerificationResult> {
  return await submitQuizAnswer({ data: input });
}
