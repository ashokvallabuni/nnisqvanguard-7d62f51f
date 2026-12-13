/**
 * TanStack Start Server Function Adapter — Module Completion & Academy Progress
 * Delegates all business logic to `src/backend/services/course-progress.service.ts`.
 */
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { completeLessonInputSchema, completeModuleInputSchema } from "@/backend/validators/request.validators";
import {
  completeAcademyLessonService,
  completeCourseModuleService,
} from "@/backend/services/course-progress.service";

export const completeModule = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((value: unknown) => completeModuleInputSchema.parse(value))
  .handler(async ({ data, context }) => {
    return await completeCourseModuleService({
      userId: context.userId,
      userSupabase: context.supabase as any,
      input: data,
    });
  });

export const completeAcademyLesson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((value: unknown) => completeLessonInputSchema.parse(value))
  .handler(async ({ data, context }) => {
    return await completeAcademyLessonService({
      userId: context.userId,
      userSupabase: context.supabase as any,
      input: data,
    });
  });
