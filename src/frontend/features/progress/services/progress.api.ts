import { completeModule } from "@/lib/academy.functions";
import type { CompleteModuleInput } from "@/shared/schemas/assessment.schema";
import type { ModuleCompletionResult } from "@/shared/contracts/api.contracts";

export async function completeCourseModule(
  input: CompleteModuleInput,
): Promise<ModuleCompletionResult> {
  return await completeModule({ data: input });
}
