import { z } from "zod";

export const quizSubmitInputSchema = z.object({
  quizId: z.string().min(1),
  moduleId: z.string().min(1),
  courseId: z.string().min(1),
  selectedOption: z.number().int().min(0),
});

export const completeModuleInputSchema = z.object({
  courseSlug: z.string().min(1),
  moduleSlug: z.string().min(1),
});

export const completeLessonInputSchema = z.object({
  courseSlug: z.string().min(1),
  moduleId: z.string().min(1),
  lessonId: z.string().min(1),
});

export type QuizSubmitInput = z.infer<typeof quizSubmitInputSchema>;
export type CompleteModuleInput = z.infer<typeof completeModuleInputSchema>;
export type CompleteLessonInput = z.infer<typeof completeLessonInputSchema>;
