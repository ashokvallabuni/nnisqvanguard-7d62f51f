import { Link } from "@tanstack/react-router";
import {
  BookOpen,
  Clock,
  Award,
  ArrowRight,
  ShieldCheck,
  Database,
  Lock,
  Sparkles,
} from "lucide-react";
import { CourseSticker } from "./CourseSticker";
import { getCourseSticker } from "@/data/course-images";

export interface CourseData {
  id: string;
  title: string;
  slug: string;
  summary: string;
  description?: string;
  level: "beginner" | "intermediate" | "advanced" | string;
  category?: string;
  duration_hours?: number;
  tags?: string[];
  module_count?: number;
  has_real_dataset?: boolean;
  progress_percent?: number;
  isLocked?: boolean;
  comingSoon?: boolean;
  lesson_count?: number;
  assessment_status?: string;
  imageUrl?: string;
}

interface CourseCardProps {
  course: CourseData;
  progress?: number;
}

export function CourseCard({ course, progress }: CourseCardProps) {
  const currentProgress = progress ?? course.progress_percent ?? 0;
  const isCompleted = currentProgress >= 100;

  const isLocked = !!course.isLocked;
  const isComingSoon = !!course.comingSoon;
  const notAccessible = isLocked || isComingSoon;

  const sticker = getCourseSticker(course.slug || course.id, course.title);

  return (
    <div
      className={`group h-full flex flex-col justify-between overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_6px_16px_rgba(15,23,42,0.08)] active:scale-[0.99] ${
        notAccessible ? "opacity-75" : ""
      }`}
      style={{
        backgroundColor: "var(--course-card-bg)",
        borderColor: "var(--course-card-border)",
        borderWidth: "1px",
        borderRadius: "8px",
        boxShadow: "0 1px 3px rgba(15, 23, 42, 0.06)",
      }}
      aria-label={`${course.title} ${notAccessible ? "locked course" : "course"}`}
    >
      {/* Thumbnail Area with Topic Sticker */}
      <div className="w-full relative overflow-hidden bg-[#0F172A] border-b border-[var(--course-card-border)] flex items-center justify-center nv-media">
        <CourseSticker
          courseSlug={course.slug}
          courseId={course.id}
          title={course.title}
          className="w-full h-44 sm:h-48"
        />
        
        {/* Badges Overlay on Thumbnail */}
        <div className="absolute top-3 left-3 flex gap-2 z-10">
          {isComingSoon && (
            <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase font-bold tracking-wider px-2 py-1 rounded-[6px] border bg-[#EFF6FF] text-[#1E3A5F] border-[#E2E8F0] shadow-xs">
              <Sparkles className="w-3 h-3 text-[#2B5B84]" />
              <span>Coming Soon</span>
            </span>
          )}
          {isLocked && !isComingSoon && (
            <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase font-bold tracking-wider px-2 py-1 rounded-[6px] border bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA] shadow-xs">
              <Lock className="w-3 h-3 text-[#B91C1C]" />
              <span>Locked</span>
            </span>
          )}
        </div>

        {/* 2D Cybersecurity Course Sticker (Top-Right Corner) */}
        {sticker && (
          <div
            className="absolute top-2.5 right-2.5 z-20 pointer-events-none transition-transform duration-300 group-hover:scale-105"
            title={`${sticker.name} Official Sticker`}
          >
            <img
              src={sticker.stickerPath}
              alt={sticker.altText}
              loading="lazy"
              decoding="async"
              className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 object-contain bg-transparent drop-shadow-[0_4px_12px_rgba(0,0,0,0.65)] filter select-none"
            />
          </div>
        )}
      </div>

      <div className="p-6 flex flex-col flex-1 justify-between">
        <div className="space-y-2 flex-1">
          <h3
            className="font-bold text-lg leading-snug line-clamp-2"
            style={{ color: "var(--course-title)" }}
          >
            {course.title}
          </h3>
          <p
            className="text-sm line-clamp-3 leading-relaxed"
            style={{ color: "var(--course-text)" }}
          >
            {course.summary}
          </p>
        </div>

        {/* Meta Row */}
        <div className="mt-6 flex flex-wrap items-center gap-4 text-xs font-medium" style={{ color: "var(--course-text)" }}>
          <span className="flex items-center gap-1.5 capitalize">
            <ShieldCheck className="w-4 h-4" />
            {course.level}
          </span>
          {course.duration_hours && (
            <span className="flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              {course.duration_hours}H
            </span>
          )}
          <span className="flex items-center gap-1.5">
            <BookOpen className="w-4 h-4" />
            {course.lesson_count || (course.module_count || 5) * 3} Lessons
          </span>
        </div>

        {currentProgress > 0 && !notAccessible && (
          <div className="mt-5 space-y-1.5">
            <div className="flex justify-between text-xs font-semibold" style={{ color: "var(--course-title)" }}>
              <span>Progress</span>
              <span>{Math.round(currentProgress)}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[var(--course-card-border)] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(100, currentProgress)}%`,
                  backgroundColor: isCompleted ? "#10B981" : "var(--course-btn-bg)"
                }}
              />
            </div>
          </div>
        )}

        <div className="mt-6 pt-2">
          {notAccessible ? (
            <button
              type="button"
              disabled
              aria-disabled="true"
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 font-semibold text-sm rounded-[6px] bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] text-[#475569] dark:text-[#94A3B8] cursor-not-allowed opacity-80 select-none transition-all duration-200"
            >
              <Lock className="w-4 h-4" />
              <span>{isComingSoon ? "COMING SOON" : "LOCKED"}</span>
            </button>
          ) : (
            <Link
              to="/learn/$slug"
              params={{ slug: course.slug }}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 font-semibold text-sm rounded-[6px] bg-[var(--course-btn-bg)] text-[var(--course-btn-text)] shadow-xs hover:bg-[var(--course-btn-hover)] active:scale-[0.98] transition-all duration-200 cursor-pointer select-none"
            >
              <span className="font-bold tracking-wide">{currentProgress >= 100 ? "VIEW COURSE DETAILS" : currentProgress > 0 ? "CONTINUE LEARNING" : "START LEARNING"}</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
