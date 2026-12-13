import { useEffect, useState } from "react";
import { CheckCircle2, Clock, BookOpen } from "lucide-react";

interface LessonProgressBarProps {
  lessonTitle: string;
  lessonIndex: number;
  totalLessons: number;
  estimatedMinutes: number;
  isCompleted: boolean;
}

export function LessonProgressBar({
  lessonTitle,
  lessonIndex,
  totalLessons,
  estimatedMinutes,
  isCompleted,
}: LessonProgressBarProps) {
  const [scrollPercent, setScrollPercent] = useState(0);

  useEffect(() => {
    const updateScroll = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      if (docHeight <= 0) {
        setScrollPercent(100);
        return;
      }
      setScrollPercent(Math.min(100, Math.max(0, Math.round((scrollTop / docHeight) * 100))));
    };

    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    return () => window.removeEventListener("scroll", updateScroll);
  }, [lessonTitle]);

  return (
    <div
      className="sticky top-16 z-20 rounded-xl border border-[#E2E8F0] dark:border-border bg-white/95 dark:bg-card/95 backdrop-blur-sm px-4 py-3 shadow-xs transition-all"
      role="region"
      aria-label="Lesson reading progress"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1 font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#EFF6FF] text-[#1E3A5F] border border-[#BFDBFE] shrink-0">
            <BookOpen className="w-3 h-3" />
            Lesson {lessonIndex} of {totalLessons}
          </span>
          <span className="font-semibold text-[#0F172A] dark:text-foreground truncate">
            {lessonTitle}
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span className="inline-flex items-center gap-1 font-mono text-[#475569] dark:text-muted-foreground bg-[#F8FAFC] dark:bg-muted px-2 py-0.5 rounded border border-[#E2E8F0] dark:border-border">
            <Clock className="w-3 h-3 text-[#1E3A5F] dark:text-primary" />
            {estimatedMinutes} min read
          </span>

          {isCompleted ? (
            <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#15803D] bg-[#F0FDF4] px-2 py-0.5 rounded border border-[#BBF7D0]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Verified
            </span>
          ) : (
            <span className="font-mono text-[#475569] dark:text-muted-foreground">
              {scrollPercent}% read
            </span>
          )}
        </div>
      </div>

      <div className="mt-2 h-1.5 w-full rounded-full bg-[#E2E8F0] dark:bg-muted overflow-hidden">
        <div
          className={`h-full transition-all duration-150 ${
            isCompleted ? "bg-[#15803D]" : "bg-[#1E3A5F] dark:bg-primary"
          }`}
          style={{ width: `${isCompleted ? 100 : scrollPercent}%` }}
        />
      </div>
    </div>
  );
}
