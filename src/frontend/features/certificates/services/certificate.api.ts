import { supabase } from "@/integrations/supabase/client";
import {
  getCourseCertificateStatus,
  issueCertificate,
  getCertificateDownloadUrl,
} from "@/lib/certificate.functions";
import { DEFAULT_PASSING_SCORE } from "@/shared/constants/academy.constants";
import type { CourseCertificateStatusResult } from "@/shared/contracts/api.contracts";

/**
 * Fetches course certificate status via the server function, with a resilient
 * read-only RLS fallback using the authenticated student's Supabase session
 * if the serverless runtime experiences a transient error.
 */
export async function fetchCourseCertificateStatus(
  courseSlug: string,
  userId: string,
): Promise<CourseCertificateStatusResult> {
  try {
    return await getCourseCertificateStatus({ data: { courseSlug } });
  } catch (serverErr) {
    console.warn("[certificate.client] Server status check failed, using RLS read fallback:", serverErr);
    return await evaluateCertificateStatusViaClientRls(courseSlug, userId);
  }
}

async function evaluateCertificateStatusViaClientRls(
  courseSlug: string,
  userId: string,
): Promise<CourseCertificateStatusResult> {
  // 1. Check AI & Emerging Technologies course
  const { data: acCourse } = await supabase
    .from("academy_courses")
    .select("id, slug, title")
    .eq("slug", courseSlug)
    .eq("is_published", true)
    .eq("is_available", true)
    .maybeSingle();

  if (acCourse) {
    const { data: cert } = await supabase
      .from("certificates")
      .select(
        "certificate_number, issued_at, final_score, blockchain_status, blockchain_tx_hash, revoked, revoked_reason",
      )
      .eq("user_id", userId)
      .eq("course_title", acCourse.title)
      .maybeSingle();

    if (cert) {
      if (cert.revoked) {
        return {
          status: "REVOKED",
          certificateNumber: cert.certificate_number,
          revokedReason: cert.revoked_reason,
          message: "Certificate has been revoked by administration.",
        };
      }
      return {
        status: "ISSUED",
        certificateNumber: cert.certificate_number,
        finalScore: cert.final_score,
        issuedAt: cert.issued_at,
        blockchainStatus: cert.blockchain_status || "NOT_CONFIGURED",
        blockchainTxHash: cert.blockchain_tx_hash,
        verificationUrl: `/verify-certificate/${cert.certificate_number}`,
      };
    }

    const { data: mods } = await supabase
      .from("academy_modules")
      .select("id")
      .eq("course_id", acCourse.id);
    const modIds = (mods ?? []).map((m) => m.id);
    if (modIds.length === 0) {
      return { status: "NOT_COMPLETE", canClaim: false, missingReason: "No modules configured" };
    }

    const [{ data: lessons }, { data: quizzes }] = await Promise.all([
      supabase
        .from("academy_lessons")
        .select("id")
        .in("module_id", modIds)
        .eq("is_published", true),
      supabase
        .from("academy_quizzes")
        .select("id, passing_score")
        .in("module_id", modIds)
        .eq("is_published", true),
    ]);

    const lessonIds = (lessons ?? []).map((l) => l.id);
    const quizIds = (quizzes ?? []).map((q) => q.id);

    const [{ count: doneLessons }, { data: attempts }] = await Promise.all([
      lessonIds.length > 0
        ? supabase
            .from("academy_learning_progress")
            .select("id", { count: "exact", head: true })
            .eq("user_id", userId)
            .eq("completion_status", "completed")
            .in("lesson_id", lessonIds)
        : Promise.resolve({ count: 0 }),
      quizIds.length > 0
        ? supabase
            .from("academy_quiz_attempts")
            .select("quiz_id, passed, score")
            .eq("user_id", userId)
            .in("quiz_id", quizIds)
        : Promise.resolve({ data: [] }),
    ]);

    const completedLessons = doneLessons ?? 0;
    const totalLessons = lessonIds.length;
    const passedSet = new Set(
      (attempts ?? [])
        .filter((a) => {
          const cfg = (quizzes ?? []).find((q) => q.id === a.quiz_id);
          return a.passed || (a.score ?? 0) >= (cfg?.passing_score ?? DEFAULT_PASSING_SCORE);
        })
        .map((a) => a.quiz_id),
    );

    const lessonsOk = totalLessons === 0 || completedLessons >= totalLessons;
    const quizzesOk = quizIds.length === 0 || passedSet.size >= quizIds.length;

    if (lessonsOk && quizzesOk) {
      return {
        status: "READY_TO_CLAIM",
        canClaim: true,
        completedModules: completedLessons,
        totalModules: totalLessons,
        passedQuizzes: passedSet.size,
        totalQuizzes: quizIds.length,
      };
    }

    const parts: string[] = [];
    if (!lessonsOk) parts.push(`${completedLessons} of ${totalLessons} lessons done`);
    if (!quizzesOk) parts.push(`${passedSet.size} of ${quizIds.length} quizzes passed`);
    return {
      status: "NOT_COMPLETE",
      canClaim: false,
      completedModules: completedLessons,
      totalModules: totalLessons,
      passedQuizzes: passedSet.size,
      totalQuizzes: quizIds.length,
      missingReason: parts.join(", "),
    };
  }

  // 2. Check Cybersecurity & Defence course
  const { data: course } = await supabase
    .from("courses")
    .select("id, slug, title, is_test")
    .eq("slug", courseSlug)
    .maybeSingle();

  if (!course) {
    return { status: "NOT_FOUND", error: "COURSE_NOT_FOUND" };
  }

  const { data: cert } = await supabase
    .from("certificates")
    .select(
      "certificate_number, issued_at, final_score, blockchain_status, blockchain_tx_hash, revoked, revoked_reason",
    )
    .eq("user_id", userId)
    .eq("course_id", course.id)
    .maybeSingle();

  if (cert) {
    if (cert.revoked) {
      return {
        status: "REVOKED",
        certificateNumber: cert.certificate_number,
        revokedReason: cert.revoked_reason,
      };
    }
    return {
      status: "ISSUED",
      certificateNumber: cert.certificate_number,
      finalScore: cert.final_score,
      issuedAt: cert.issued_at,
      blockchainStatus: cert.blockchain_status || "NOT_CONFIGURED",
      blockchainTxHash: cert.blockchain_tx_hash,
      verificationUrl: `/verify-certificate/${cert.certificate_number}`,
    };
  }

  const { data: mods } = await supabase
    .from("modules")
    .select("id")
    .eq("course_id", course.id);
  const modIds = (mods ?? []).map((m) => m.id);
  if (modIds.length === 0) {
    return { status: "NOT_COMPLETE", canClaim: false, missingReason: "No modules configured" };
  }

  const { count: doneMods } = await supabase
    .from("module_progress")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("completed", true)
    .in("module_id", modIds);

  const completedModules = doneMods ?? 0;
  const totalModules = modIds.length;
  const isTest = Boolean(course.is_test || course.slug.startsWith("zz-"));

  let totalQuizzes = 0;
  let passedQuizzes = 0;
  if (!isTest) {
    const { data: quizzes } = await supabase
      .from("quizzes")
      .select("id")
      .in("module_id", modIds);
    const quizIds = (quizzes ?? []).map((q) => q.id);
    totalQuizzes = quizIds.length;
    if (totalQuizzes > 0) {
      const { data: attempts } = await supabase
        .from("quiz_attempts")
        .select("quiz_id, is_correct, score")
        .eq("user_id", userId)
        .in("quiz_id", quizIds);
      passedQuizzes = new Set(
        (attempts ?? [])
          .filter((a) => a.is_correct || (a.score ?? 0) >= DEFAULT_PASSING_SCORE)
          .map((a) => a.quiz_id),
      ).size;
    }
  }

  const modsOk = completedModules >= totalModules;
  const quizzesOk = isTest || passedQuizzes >= totalQuizzes;

  if (modsOk && quizzesOk) {
    return {
      status: "READY_TO_CLAIM",
      canClaim: true,
      completedModules,
      totalModules,
      passedQuizzes,
      totalQuizzes,
    };
  }

  const parts: string[] = [];
  if (!modsOk) parts.push(`${completedModules} of ${totalModules} modules done`);
  if (!quizzesOk) parts.push(`${passedQuizzes} of ${totalQuizzes} quizzes passed`);
  return {
    status: "NOT_COMPLETE",
    canClaim: false,
    completedModules,
    totalModules,
    passedQuizzes,
    totalQuizzes,
    missingReason: parts.join(", "),
  };
}

export async function claimCourseCertificate(courseSlug: string) {
  return await issueCertificate({ data: { courseSlug } });
}

export async function requestCertificateDownloadUrl(certificateNumber: string) {
  return await getCertificateDownloadUrl({ data: { certificateNumber } });
}
