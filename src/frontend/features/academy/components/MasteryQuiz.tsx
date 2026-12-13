import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Check, HelpCircle, X, ShieldCheck, Loader2, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { submitQuizAnswer } from "@/lib/quiz.functions";
import { completeAcademyLesson } from "@/lib/academy.functions";

export interface MasteryQuestionItem {
  id: string;
  question: string;
  options: string[];
  sort_order: number;
}

interface QuestionFeedback {
  is_correct: boolean;
  explanation: string;
}

interface MasteryQuizProps {
  courseId: string;
  courseSlug: string;
  moduleId: string;
  lessonId: string;
  lessonTitle: string;
  questions: MasteryQuestionItem[];
  initiallyPassedQuestionIds?: string[];
  isLessonCompleted?: boolean;
  onLessonCompleted?: () => void;
}

export function MasteryQuiz({
  courseId,
  courseSlug,
  moduleId,
  lessonId,
  lessonTitle,
  questions,
  initiallyPassedQuestionIds = [],
  isLessonCompleted = false,
  onLessonCompleted,
}: MasteryQuizProps) {
  const queryClient = useQueryClient();
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [feedbackByQ, setFeedbackByQ] = useState<Record<string, QuestionFeedback>>({});
  const [submittingQId, setSubmittingQId] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);
  const [unlockConfirmed, setUnlockConfirmed] = useState(false);

  // Reset selections ONLY when navigating to a different lesson
  useEffect(() => {
    setSelectedAnswers({});
    setFeedbackByQ({});
    setUnlockConfirmed(false);
  }, [lessonId]);

  // Preserve & merge verified passed questions across refreshes without wiping active selections
  useEffect(() => {
    setFeedbackByQ((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const q of questions) {
        if (initiallyPassedQuestionIds.includes(q.id) && !next[q.id]?.is_correct) {
          next[q.id] = {
            is_correct: true,
            explanation: "Verified in Supabase from your prior passing submission.",
          };
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [lessonId, initiallyPassedQuestionIds.join(","), questions.map((q) => q.id).join(",")]);

  if (questions.length === 0) return null;

  const passedCount = questions.filter((q) => feedbackByQ[q.id]?.is_correct).length;

  const handleCheckAnswer = async (questionId: string) => {
    const selectedOption = selectedAnswers[questionId];
    if (selectedOption === undefined) {
      toast.error("Please select an option before checking your answer.");
      return;
    }

    setSubmittingQId(questionId);
    try {
      const result = await submitQuizAnswer({
        data: {
          quizId: questionId,
          moduleId,
          courseId,
          selectedOption,
        },
      });

      if (result.error) {
        toast.error(result.explanation || "Unable to verify answer. Please try again.");
        return;
      }

      const nextFeedback: Record<string, QuestionFeedback> = {
        ...feedbackByQ,
        [questionId]: {
          is_correct: result.is_correct,
          explanation: result.explanation ?? "",
        },
      };
      setFeedbackByQ(nextFeedback);

      if (result.is_correct) {
        toast.success("Verified! Concept explanation unlocked.");
        queryClient.invalidateQueries({ queryKey: ["academy-lesson-attempts"] });
        queryClient.invalidateQueries({ queryKey: ["module-user-progress"] });

        const nowPassedCount = questions.filter((q) => nextFeedback[q.id]?.is_correct).length;
        if (nowPassedCount === questions.length && !isLessonCompleted && !unlockConfirmed) {
          setUnlocking(true);
          try {
            const unlockRes = await completeAcademyLesson({
              data: { courseSlug, moduleId, lessonId },
            });
            if (unlockRes.completed) {
              setUnlockConfirmed(true);
              toast.success(
                unlockRes.certificateNumber
                  ? `Lesson verified & Course Complete! Certificate issued: ${unlockRes.certificateNumber}`
                  : "All 3 mastery questions passed! Lesson completion recorded in Supabase.",
                { duration: 6000 },
              );
              queryClient.invalidateQueries({ queryKey: ["module-user-progress"] });
              queryClient.invalidateQueries({ queryKey: ["course-user-progress"] });
              queryClient.invalidateQueries({ queryKey: ["academy-ai-progress"] });
              queryClient.invalidateQueries({ queryKey: ["course-certificate-status", courseSlug] });
              onLessonCompleted?.();
            } else {
              toast.error(unlockRes.message || "Quiz passed, but lesson completion could not be saved yet.");
            }
          } catch (unlockErr: any) {
            toast.error(unlockErr?.message || "Failed saving lesson completion in Supabase.");
          } finally {
            setUnlocking(false);
          }
        }
      } else {
        toast.error("Not quite—review the explanation and retry when ready.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Verification failed. Your selection is preserved.");
    } finally {
      setSubmittingQId(null);
    }
  };

  return (
    <section
      className="rounded-xl border border-[#E2E8F0] dark:border-border bg-white dark:bg-card overflow-hidden shadow-xs"
      aria-label="Active Recall and Mastery Check"
    >
      <div className="bg-[#0F172A] text-white px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <HelpCircle className="w-5 h-5 text-amber-400 shrink-0" />
          <div>
            <span className="text-[10px] font-mono uppercase tracking-widest text-amber-300 font-semibold block">
              STEP 3 · ACTIVE RECALL & MASTERY CHECK
            </span>
            <h3 className="font-display font-bold text-base sm:text-lg text-white">
              {lessonTitle} ({questions.length} Questions · Pass {passedCount}/{questions.length})
            </h3>
          </div>
        </div>

        {unlocking && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-mono font-semibold">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Saving Verified Completion…
          </span>
        )}
        {!unlocking && (isLessonCompleted || unlockConfirmed) && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-mono font-semibold">
            <ShieldCheck className="w-4 h-4" />
            Lesson Verified in Supabase
          </span>
        )}
      </div>

      <div className="p-5 sm:p-6 space-y-6 max-w-3xl">
        {questions.map((q, qIdx) => {
          const selected = selectedAnswers[q.id];
          const fb = feedbackByQ[q.id];
          const isSubmitting = submittingQId === q.id;

          return (
            <div
              key={q.id}
              className="p-4 sm:p-5 rounded-xl border border-[#E2E8F0] dark:border-border bg-[#F8FAFC] dark:bg-muted/20 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <h4 className="font-semibold text-sm sm:text-base text-[#0F172A] dark:text-foreground leading-snug">
                  <span className="font-mono text-xs text-[#1E3A5F] dark:text-primary mr-2">
                    Q{qIdx + 1}.
                  </span>
                  {q.question}
                </h4>

                {fb?.is_correct && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F0FDF4] text-[#15803D] border border-[#BBF7D0] text-[11px] font-mono font-semibold shrink-0">
                    <Check className="w-3 h-3" /> Passed
                  </span>
                )}
              </div>

              <div className="space-y-2">
                {q.options.map((opt, optIdx) => {
                  const isChosen = selected === optIdx;
                  let btnStyle =
                    "border-[#CBD5E1] dark:border-border bg-white dark:bg-card hover:border-[#1E3A5F] text-[#0F172A] dark:text-foreground";

                  if (fb && isChosen) {
                    btnStyle = fb.is_correct
                      ? "border-[#15803D] bg-[#F0FDF4] text-[#15803D] font-medium"
                      : "border-[#B91C1C] bg-[#FEF2F2] text-[#B91C1C]";
                  } else if (isChosen) {
                    btnStyle =
                      "border-[#1E3A5F] bg-[#EFF6FF] text-[#1E3A5F] dark:border-primary dark:bg-primary/10 dark:text-primary font-medium";
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => {
                        setSelectedAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                        if (fb && !fb.is_correct) {
                          setFeedbackByQ((prev) => {
                            const next = { ...prev };
                            delete next[q.id];
                            return next;
                          });
                        }
                      }}
                      className={`w-full text-left p-3.5 min-h-[48px] rounded-lg border text-xs sm:text-sm flex items-center justify-between gap-3 transition-colors cursor-pointer ${btnStyle}`}
                    >
                      <span className="leading-relaxed">{opt}</span>
                      {fb && isChosen && fb.is_correct && (
                        <Check className="w-4 h-4 text-[#15803D] shrink-0" />
                      )}
                      {fb && isChosen && !fb.is_correct && (
                        <X className="w-4 h-4 text-[#B91C1C] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  disabled={selected === undefined || isSubmitting || unlocking}
                  onClick={() => handleCheckAnswer(q.id)}
                  className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-lg bg-[#1E3A5F] hover:bg-[#152C4A] text-white text-xs font-mono font-semibold disabled:opacity-40 transition-colors cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>VERIFYING…</span>
                    </>
                  ) : fb && !fb.is_correct ? (
                    <>
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Retry Check Answer</span>
                    </>
                  ) : (
                    <span>Check Answer</span>
                  )}
                </button>

                {fb && (
                  <span
                    className={`text-xs font-mono font-semibold ${
                      fb.is_correct ? "text-[#15803D]" : "text-[#B91C1C]"
                    }`}
                  >
                    {fb.is_correct
                      ? "Correct! Server Verified."
                      : "Incorrect. Select the right option and retry."}
                  </span>
                )}
              </div>

              {fb?.explanation && (
                <div
                  className={`p-3.5 rounded-lg border-l-4 text-xs sm:text-sm leading-relaxed ${
                    fb.is_correct
                      ? "border-[#15803D] bg-[#F0FDF4]/80 dark:bg-success/10 text-[#14532D] dark:text-foreground"
                      : "border-[#B91C1C] bg-[#FEF2F2]/80 dark:bg-destructive/10 text-[#7F1D1D] dark:text-foreground"
                  }`}
                >
                  <span className="font-semibold">Step-by-Step Explanation: </span>
                  {fb.explanation}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
