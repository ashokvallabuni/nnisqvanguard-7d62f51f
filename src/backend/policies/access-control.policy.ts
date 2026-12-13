import {
  RESTRICTED_AGENTIC_COURSE_SLUG,
  RESTRICTED_AGENTIC_EMAIL,
  TEST_COURSE_SLUG_PREFIX,
} from "@/shared/constants/academy.constants";

/**
 * Preserves the mandatory Agentic AI restriction for `mslalith95@gmail.com`.
 */
export function isRestrictedAgenticAccess(
  courseSlug: string,
  userEmail?: string | null,
): boolean {
  if (!courseSlug || !userEmail) return false;
  return (
    courseSlug.trim().toLowerCase() === RESTRICTED_AGENTIC_COURSE_SLUG &&
    userEmail.trim().toLowerCase() === RESTRICTED_AGENTIC_EMAIL
  );
}

/**
 * Determines whether a course is designated as an internal test/demo course
 * (exempt from student-facing quiz sections and production quiz requirements).
 */
export function isTestOrDemoCourse(
  courseSlug: string,
  isTestFlag?: boolean | null,
): boolean {
  return Boolean(
    isTestFlag ||
      courseSlug.trim().toLowerCase().startsWith(TEST_COURSE_SLUG_PREFIX),
  );
}

const ALL_COURSE_ROLE_TOKENS = new Set(["SUPER_ADMIN", "ADMIN", "INSTRUCTOR", "CLIENT"]);

export function hasAllCourseAccessFromSignals(params: {
  isAdmin?: boolean;
  appMetadata?: Record<string, unknown> | null;
  roles?: string[];
  grantAllCourses?: boolean;
}): boolean {
  if (params.isAdmin) return true;
  if (params.grantAllCourses) return true;
  if (params.appMetadata?.all_course_access === true) return true;
  return (params.roles ?? []).some((r) => ALL_COURSE_ROLE_TOKENS.has(r.toUpperCase()));
}
