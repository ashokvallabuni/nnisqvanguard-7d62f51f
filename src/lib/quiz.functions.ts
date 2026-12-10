/**
 * TanStack Start Server Function Adapter — Quiz Verification
 * Delegates all business logic and repository operations to `src/backend/services/assessment-verification.service.ts`.
 */
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { quizSubmitInputSchema } from "@/backend/validators/request.validators";
import { verifyQuizAnswerService } from "@/backend/services/assessment-verification.service";

export const submitQuizAnswer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((value: unknown) => quizSubmitInputSchema.parse(value))
  .handler(async ({ data, context }) => {
    return await verifyQuizAnswerService({
      userId: context.userId,
      userSupabase: context.supabase as any,
      input: data,
    });
  });
