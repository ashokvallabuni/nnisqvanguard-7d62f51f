import type { TypedSupabaseClient } from "../clients/supabase.server";
import type { ResolvedCourseRecord } from "@/shared/contracts/api.contracts";
import { isTestOrDemoCourse } from "../policies/access-control.policy";

/**
 * Resolves a course by slug across both Academy divisions:
 *  1. AI & Emerging Technologies (`academy_courses` where `is_published = true` and `is_available = true`)
 *  2. Cybersecurity & Defence Technologies (`courses`)
 */
export async function findCourseBySlug(
  db: TypedSupabaseClient,
  courseSlug: string,
): Promise<ResolvedCourseRecord | null> {
  const { data: academyCourse } = await db
    .from("academy_courses")
    .select("id, slug, title, level")
    .eq("slug", courseSlug)
    .eq("is_published", true)
    .eq("is_available", true)
    .maybeSingle();

  if (academyCourse) {
    return {
      id: academyCourse.id,
      slug: academyCourse.slug,
      title: academyCourse.title,
      level: academyCourse.level || "Beginner",
      tier: "free",
      isTest: false,
      division: "ai",
    };
  }

  const { data: legacyCourse } = await db
    .from("courses")
    .select("id, slug, title, level, tier, is_test")
    .eq("slug", courseSlug)
    .maybeSingle();

  if (legacyCourse) {
    return {
      id: legacyCourse.id,
      slug: legacyCourse.slug,
      title: legacyCourse.title,
      level: legacyCourse.level || "Beginner",
      tier: legacyCourse.tier || "free",
      isTest: isTestOrDemoCourse(legacyCourse.slug, legacyCourse.is_test),
      division: "cybersecurity",
    };
  }

  return null;
}

export async function findCourseSlugById(
  db: TypedSupabaseClient,
  courseId: string,
  division: "ai" | "cybersecurity",
): Promise<string | null> {
  if (division === "ai") {
    const { data } = await db
      .from("academy_courses")
      .select("slug")
      .eq("id", courseId)
      .maybeSingle();
    return data?.slug ?? null;
  }

  const { data } = await db
    .from("courses")
    .select("slug")
    .eq("id", courseId)
    .maybeSingle();
  return data?.slug ?? null;
}
