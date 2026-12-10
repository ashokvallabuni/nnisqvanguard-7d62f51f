import crypto from "crypto";
import type { TypedSupabaseClient } from "../clients/supabase.server";
import {
  getAdminSupabaseOrNull,
  getPublicRpcClient,
  getServerDbClient,
} from "../clients/supabase.server";
import { findCourseBySlug } from "../repositories/course.repository";
import {
  findCertificateByNumber,
  findUserCertificateForCourse,
} from "../repositories/certificate.repository";
import { generateCertificatePdf } from "../integrations/certificate-pdf.integration";
import { retryCertificateEmailJob } from "@/lib/certificates/email.server";
import { DEFAULT_PASSING_SCORE } from "@/shared/constants/academy.constants";
import type {
  CourseCertificateStatusResult,
  PublicCertificateRecord,
} from "@/shared/contracts/api.contracts";

const inFlightEvaluations = new Map<string, Promise<any>>();

/**
 * Evaluates real-time certificate status for a user and course.
 * Works seamlessly BOTH with `supabaseAdmin` and with the user's authenticated JWT client,
 * eliminating HTTP 500 `Failed to load certificate status.` errors when service-role env vars are absent.
 */
export async function evaluateCourseCertificateStatusService(params: {
  userId: string;
  userSupabase: TypedSupabaseClient;
  courseSlug: string;
}): Promise<CourseCertificateStatusResult> {
  const { userId, userSupabase, courseSlug } = params;
  const { db } = await getServerDbClient(userSupabase);

  const course = await findCourseBySlug(db, courseSlug);
  if (!course) {
    return { status: "NOT_FOUND", error: "COURSE_NOT_FOUND" };
  }

  const existingCert = await findUserCertificateForCourse({
    db,
    userId,
    courseId: course.division === "cybersecurity" ? course.id : null,
    courseTitle: course.title,
    division: course.division,
  });

  if (existingCert) {
    if (existingCert.revoked) {
      return {
        status: "REVOKED",
        certificateNumber: existingCert.certificate_number,
        revokedReason: existingCert.revoked_reason,
        message: "Certificate has been revoked by administration.",
      };
    }
    return {
      status: "ISSUED",
      certificateNumber: existingCert.certificate_number,
      finalScore: existingCert.final_score,
      issuedAt: existingCert.issued_at,
      blockchainStatus: existingCert.blockchain_status || "NOT_CONFIGURED",
      blockchainTxHash: existingCert.blockchain_tx_hash,
      verificationUrl: `/verify-certificate/${existingCert.certificate_number}`,
      message: "Certificate issued and available for download.",
    };
  }

  // AI & Emerging Technologies eligibility
  if (course.division === "ai") {
    const { data: acModules } = await db
      .from("academy_modules")
      .select("id")
      .eq("course_id", course.id);
    const acModuleIds = (acModules ?? []).map((m) => m.id);

    if (acModuleIds.length === 0) {
      return {
        status: "NOT_COMPLETE",
        canClaim: false,
        missingReason: "No modules configured for this course.",
        message: "No modules configured for this course.",
      };
    }

    const { data: acLessons } = await db
      .from("academy_lessons")
      .select("id")
      .in("module_id", acModuleIds)
      .eq("is_published", true);
    const totalLessons = acLessons?.length ?? 0;
    const lessonIds = (acLessons ?? []).map((l) => l.id);

    let completedLessons = 0;
    if (totalLessons > 0) {
      const { count } = await db
        .from("academy_learning_progress")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("completion_status", "completed")
        .in("lesson_id", lessonIds);
      completedLessons = count ?? 0;
    }
    const isLessonsComplete = totalLessons === 0 || completedLessons >= totalLessons;

    const { data: acQuizzes } = await db
      .from("academy_quizzes")
      .select("id, passing_score")
      .in("module_id", acModuleIds)
      .eq("is_published", true);
    const totalQuizzes = acQuizzes?.length ?? 0;
    let passedQuizzesCount = 0;
    let isQuizzesComplete = true;

    if (acQuizzes && totalQuizzes > 0) {
      const { data: attempts } = await db
        .from("academy_quiz_attempts")
        .select("quiz_id, passed, score")
        .eq("user_id", userId)
        .in(
          "quiz_id",
          acQuizzes.map((q) => q.id),
        );
      const passedIds = new Set(
        (attempts ?? [])
          .filter((a) => {
            const cfg = acQuizzes.find((q) => q.id === a.quiz_id);
            return a.passed || (a.score ?? 0) >= (cfg?.passing_score ?? DEFAULT_PASSING_SCORE);
          })
          .map((a) => a.quiz_id),
      );
      passedQuizzesCount = passedIds.size;
      isQuizzesComplete = passedQuizzesCount >= totalQuizzes;
    }

    if (isLessonsComplete && isQuizzesComplete) {
      return {
        status: "READY_TO_CLAIM",
        canClaim: true,
        completedModules: completedLessons,
        totalModules: totalLessons,
        passedQuizzes: passedQuizzesCount,
        totalQuizzes,
        message: "All course requirements met! Click below to claim your certificate.",
      };
    }

    const missingParts: string[] = [];
    if (!isLessonsComplete) missingParts.push(`${completedLessons} of ${totalLessons} lessons done`);
    if (!isQuizzesComplete) {
      missingParts.push(`${passedQuizzesCount} of ${totalQuizzes} quizzes passed`);
    }
    const missingReason = missingParts.join(", ");
    return {
      status: "NOT_COMPLETE",
      canClaim: false,
      completedModules: completedLessons,
      totalModules: totalLessons,
      passedQuizzes: passedQuizzesCount,
      totalQuizzes,
      missingReason,
      message: missingReason,
    };
  }

  // Cybersecurity & Defence eligibility
  const { data: modules } = await db
    .from("modules")
    .select("id, sort_order")
    .eq("course_id", course.id)
    .order("sort_order");

  const totalModules = modules?.length ?? 0;
  if (totalModules === 0) {
    return {
      status: "NOT_COMPLETE",
      canClaim: false,
      missingReason: "No modules configured for this course.",
      message: "No modules configured for this course.",
    };
  }

  const moduleIds = (modules ?? []).map((m) => m.id);
  const { count: completedCount } = await db
    .from("module_progress")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("completed", true)
    .in("module_id", moduleIds);

  const completedModules = completedCount ?? 0;
  const isModulesComplete = completedModules >= totalModules;

  let totalQuizzes = 0;
  let passedQuizzesCount = 0;
  let isQuizzesComplete = true;

  if (!course.isTest) {
    const { data: quizzes } = await db
      .from("quizzes")
      .select("id, module_id")
      .in("module_id", moduleIds);
    totalQuizzes = quizzes?.length ?? 0;

    if (quizzes && totalQuizzes > 0) {
      const { data: attempts } = await db
        .from("quiz_attempts")
        .select("quiz_id, is_correct, score")
        .eq("user_id", userId)
        .in(
          "quiz_id",
          quizzes.map((q) => q.id),
        );
      const passedQuizIds = new Set(
        (attempts ?? [])
          .filter((a) => a.is_correct || (a.score ?? 0) >= DEFAULT_PASSING_SCORE)
          .map((a) => a.quiz_id),
      );
      passedQuizzesCount = passedQuizIds.size;
      isQuizzesComplete = passedQuizzesCount >= totalQuizzes;
    }
  }

  if (isModulesComplete && isQuizzesComplete) {
    return {
      status: "READY_TO_CLAIM",
      canClaim: true,
      completedModules,
      totalModules,
      passedQuizzes: passedQuizzesCount,
      totalQuizzes,
      message: "All course requirements met! Click below to claim your certificate.",
    };
  }

  const missingParts: string[] = [];
  if (!isModulesComplete) missingParts.push(`${completedModules} of ${totalModules} modules done`);
  if (!isQuizzesComplete) missingParts.push(`${passedQuizzesCount} of ${totalQuizzes} quizzes passed`);
  const missingReason = missingParts.join(", ");

  return {
    status: "NOT_COMPLETE",
    canClaim: false,
    completedModules,
    totalModules,
    passedQuizzes: passedQuizzesCount,
    totalQuizzes,
    missingReason,
    message: missingReason,
  };
}

/**
 * Single-flight deduplicated certificate issuance service.
 */
export async function evaluateAndIssueCertificateService({
  userId,
  courseSlug,
}: {
  userId: string;
  courseSlug: string;
}) {
  const lockKey = `${userId}:${courseSlug}`;
  const existing = inFlightEvaluations.get(lockKey);
  if (existing) return await existing;

  const promise = (async () => {
    try {
      return await doEvaluateAndIssueCertificate({ userId, courseSlug });
    } finally {
      inFlightEvaluations.delete(lockKey);
    }
  })();

  inFlightEvaluations.set(lockKey, promise);
  return await promise;
}

async function doEvaluateAndIssueCertificate({
  userId,
  courseSlug,
}: {
  userId: string;
  courseSlug: string;
}) {
  const supabaseAdmin = await getAdminSupabaseOrNull();
  if (!supabaseAdmin) {
    return {
      error: "SERVER_CONFIG_ERROR",
      detail:
        "Certificate issuance requires SUPABASE_SERVICE_ROLE_KEY to be configured in the deployment environment.",
      certificateNumber: null,
    };
  }

  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("id, email, full_name, role")
    .eq("id", userId)
    .maybeSingle();

  if (!profile) {
    return { error: "USER_PROFILE_NOT_FOUND", certificateNumber: null };
  }

  const verifiedEmail = profile.email;
  const recipientName = profile.full_name?.trim() || "Verified Security Specialist";

  const course = await findCourseBySlug(supabaseAdmin, courseSlug);
  if (!course) {
    return { error: "COURSE_NOT_FOUND", certificateNumber: null };
  }

  let finalScore = 100;
  let totalUnitCount = 0;
  let completedUnitCount = 0;
  let quizzesCount = 0;

  if (course.division === "ai") {
    const { data: acModules } = await supabaseAdmin
      .from("academy_modules")
      .select("id")
      .eq("course_id", course.id);
    if (!acModules || acModules.length === 0) {
      return { error: "NO_MODULES_CONFIGURED", certificateNumber: null };
    }
    const acModuleIds = acModules.map((m) => m.id);

    const { data: acLessons } = await supabaseAdmin
      .from("academy_lessons")
      .select("id")
      .in("module_id", acModuleIds)
      .eq("is_published", true);
    totalUnitCount = acLessons?.length ?? 0;
    const lessonIds = (acLessons ?? []).map((l) => l.id);

    if (totalUnitCount > 0) {
      const { count } = await supabaseAdmin
        .from("academy_learning_progress")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("completion_status", "completed")
        .in("lesson_id", lessonIds);
      completedUnitCount = count ?? 0;
    }

    if (totalUnitCount > 0 && completedUnitCount < totalUnitCount) {
      await supabaseAdmin.from("certificate_audit_logs").insert({
        user_id: userId,
        actor_id: userId,
        event_type: "COMPLETION_REJECTED_MODULES_INCOMPLETE",
        details: { courseSlug, completed: completedUnitCount, required: totalUnitCount, division: "ai" },
      });
      return {
        error: "REQUIREMENTS_NOT_MET",
        certificateNumber: null,
        detail: `Completed ${completedUnitCount} of ${totalUnitCount} required lessons.`,
      };
    }

    const { data: acQuizzes } = await supabaseAdmin
      .from("academy_quizzes")
      .select("id, passing_score")
      .in("module_id", acModuleIds)
      .eq("is_published", true);
    quizzesCount = acQuizzes?.length ?? 0;

    if (acQuizzes && quizzesCount > 0) {
      const { data: attempts } = await supabaseAdmin
        .from("academy_quiz_attempts")
        .select("quiz_id, passed, score")
        .eq("user_id", userId)
        .in(
          "quiz_id",
          acQuizzes.map((q) => q.id),
        );

      const bestByQuiz = new Map<string, number>();
      const passedQuizIds = new Set<string>();
      for (const a of attempts ?? []) {
        const cfg = acQuizzes.find((q) => q.id === a.quiz_id);
        const minScore = cfg?.passing_score ?? DEFAULT_PASSING_SCORE;
        const sc = a.score ?? 0;
        bestByQuiz.set(a.quiz_id, Math.max(bestByQuiz.get(a.quiz_id) ?? 0, sc));
        if (a.passed || sc >= minScore) passedQuizIds.add(a.quiz_id);
      }

      if (passedQuizIds.size < quizzesCount) {
        await supabaseAdmin.from("certificate_audit_logs").insert({
          user_id: userId,
          actor_id: userId,
          event_type: "COMPLETION_REJECTED_QUIZZES_FAILED",
          details: { courseSlug, passedQuizzes: passedQuizIds.size, requiredQuizzes: quizzesCount, division: "ai" },
        });
        return {
          error: "ASSESSMENT_NOT_PASSED",
          certificateNumber: null,
          detail: `Passed ${passedQuizIds.size} of ${quizzesCount} required assessments.`,
        };
      }

      const scores = Array.from(bestByQuiz.values());
      if (scores.length > 0) {
        finalScore = Math.min(100, Math.round(scores.reduce((acc, s) => acc + s, 0) / scores.length));
      }
    }
  } else {
    const { data: modules } = await supabaseAdmin
      .from("modules")
      .select("id")
      .eq("course_id", course.id);
    if (!modules || modules.length === 0) {
      return { error: "NO_MODULES_CONFIGURED", certificateNumber: null };
    }
    totalUnitCount = modules.length;
    const moduleIds = modules.map((m) => m.id);

    const { count } = await supabaseAdmin
      .from("module_progress")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("completed", true)
      .in("module_id", moduleIds);
    completedUnitCount = count ?? 0;

    if (completedUnitCount < totalUnitCount) {
      await supabaseAdmin.from("certificate_audit_logs").insert({
        user_id: userId,
        actor_id: userId,
        event_type: "COMPLETION_REJECTED_MODULES_INCOMPLETE",
        details: { courseSlug, completed: completedUnitCount, required: totalUnitCount },
      });
      return {
        error: "REQUIREMENTS_NOT_MET",
        certificateNumber: null,
        detail: `Completed ${completedUnitCount} of ${totalUnitCount} required modules.`,
      };
    }

    if (!course.isTest) {
      const { data: quizzes } = await supabaseAdmin
        .from("quizzes")
        .select("id")
        .in("module_id", moduleIds);
      quizzesCount = quizzes?.length ?? 0;

      if (quizzes && quizzesCount > 0) {
        const { data: attempts } = await supabaseAdmin
          .from("quiz_attempts")
          .select("quiz_id, is_correct, score")
          .eq("user_id", userId)
          .in(
            "quiz_id",
            quizzes.map((q) => q.id),
          );

        const bestByQuiz = new Map<string, number>();
        const passedQuizIds = new Set<string>();
        for (const a of attempts ?? []) {
          const sc = a.score ?? 0;
          bestByQuiz.set(a.quiz_id, Math.max(bestByQuiz.get(a.quiz_id) ?? 0, sc));
          if (a.is_correct || sc >= DEFAULT_PASSING_SCORE) passedQuizIds.add(a.quiz_id);
        }

        if (passedQuizIds.size < quizzesCount) {
          await supabaseAdmin.from("certificate_audit_logs").insert({
            user_id: userId,
            actor_id: userId,
            event_type: "COMPLETION_REJECTED_QUIZZES_FAILED",
            details: { courseSlug, passedQuizzes: passedQuizIds.size, requiredQuizzes: quizzesCount },
          });
          return {
            error: "ASSESSMENT_NOT_PASSED",
            certificateNumber: null,
            detail: `Passed ${passedQuizIds.size} of ${quizzesCount} required assessments with minimum 70% score.`,
          };
        }

        const scores = Array.from(bestByQuiz.values());
        if (scores.length > 0) {
          finalScore = Math.min(100, Math.round(scores.reduce((acc, s) => acc + s, 0) / scores.length));
        }
      }
    }
  }

  // Idempotency check
  const existingCert = await findUserCertificateForCourse({
    db: supabaseAdmin,
    userId,
    courseId: course.division === "cybersecurity" ? course.id : null,
    courseTitle: course.title,
    division: course.division,
  });

  if (existingCert) {
    return {
      certificateNumber: existingCert.certificate_number,
      alreadyIssued: true,
      issuedAt: existingCert.issued_at,
      finalScore: existingCert.final_score,
      pdfSha256: existingCert.pdf_sha256,
    };
  }

  // Generate unique certificate identifier & A4 landscape PDF
  const prefix = course.slug.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
  const year = new Date().getFullYear();
  const entropy = crypto.randomBytes(4).toString("hex").toUpperCase();
  const certNumber = `NISQ-CERT-${prefix}-${year}-${entropy}`;
  const verificationToken = crypto.randomUUID();
  const verificationCode = verificationToken.split("-")[0].toUpperCase();
  const baseUrl = process.env.SITE_URL || "https://nisqvanguard.in";
  const verificationUrl = `${baseUrl}/verify-certificate/${certNumber}`;

  const categoryOrTrack =
    course.division === "ai"
      ? `AI & Emerging Technologies • ${course.level}`
      : `Cybersecurity & Defence • ${course.level}`;

  const pdfBytes = await generateCertificatePdf({
    certificateNumber: certNumber,
    verificationCode,
    recipientName,
    courseTitle: course.title,
    categoryOrTrack,
    completionDate: new Date().toISOString(),
    finalScore,
    verificationUrl,
  });

  const pdfBuffer = Buffer.from(pdfBytes);
  const pdfSha256 = crypto.createHash("sha256").update(pdfBuffer).digest("hex");
  const pdfStoragePath = `${userId}/${certNumber}.pdf`;

  const { error: uploadError } = await supabaseAdmin.storage
    .from("certificates")
    .upload(pdfStoragePath, pdfBuffer, {
      contentType: "application/pdf",
      upsert: true,
    });
  if (uploadError) {
    console.error("[certificate-lifecycle.service] Storage upload error:", uploadError);
  }

  const fkCourseId = course.division === "cybersecurity" ? course.id : null;
  const { data: newCert, error: certInsertError } = await supabaseAdmin
    .from("certificates")
    .insert({
      user_id: userId,
      course_id: fkCourseId,
      certificate_number: certNumber,
      recipient_name: recipientName,
      course_title: course.title,
      final_score: finalScore,
      pdf_path: pdfStoragePath,
      pdf_sha256: pdfSha256,
      verification_token: verificationToken,
      blockchain_status: "NOT_CONFIGURED",
      email_status: "PENDING",
    })
    .select("id")
    .single();

  if (certInsertError || !newCert) {
    const retryCert = await findUserCertificateForCourse({
      db: supabaseAdmin,
      userId,
      courseId: fkCourseId,
      courseTitle: course.title,
      division: course.division,
    });
    if (retryCert) {
      return {
        certificateNumber: retryCert.certificate_number,
        alreadyIssued: true,
        issuedAt: retryCert.issued_at,
        finalScore: retryCert.final_score,
        pdfSha256: retryCert.pdf_sha256,
        verificationUrl: `${baseUrl}/verify-certificate/${retryCert.certificate_number}`,
      };
    }
    console.error("[certificate-lifecycle.service] Certificate insert failed:", certInsertError);
    return { error: "CERTIFICATE_INSERT_FAILED", certificateNumber: null };
  }

  const certificateId = newCert.id;

  if (fkCourseId) {
    await supabaseAdmin.from("course_completions").upsert(
      {
        user_id: userId,
        course_id: fkCourseId,
        certificate_id: certificateId,
        total_modules: totalUnitCount,
        completed_modules: completedUnitCount,
        final_score: finalScore,
        requirements_snapshot: {
          courseSlug: course.slug,
          modulesCount: totalUnitCount,
          quizzesCount,
          verifiedAt: new Date().toISOString(),
        },
      },
      { onConflict: "user_id,course_id" },
    );
  }

  const certIdHash = "0x" + crypto.createHash("sha256").update(certNumber).digest("hex");
  await supabaseAdmin.from("blockchain_anchors").upsert(
    {
      certificate_id: certificateId,
      cert_id_hash: certIdHash,
      pdf_sha256: "0x" + pdfSha256,
      network: process.env.BLOCKCHAIN_NETWORK || "polygon_pos",
      status: "NOT_CONFIGURED",
    },
    { onConflict: "certificate_id" },
  );

  let emailStatus: "SENT" | "FAILED" = "FAILED";
  let providerMsgId: string | undefined;

  if (verifiedEmail) {
    const { data: jobRow } = await supabaseAdmin
      .from("certificate_email_jobs")
      .upsert(
        {
          certificate_id: certificateId,
          user_id: userId,
          recipient_email: verifiedEmail,
          recipient_name: recipientName,
          course_title: course.title,
          delivery_status: "PENDING",
          attempts: 0,
        },
        { onConflict: "certificate_id" },
      )
      .select("id")
      .single();

    try {
      if (jobRow?.id) {
        const sendResult = await retryCertificateEmailJob({ jobId: jobRow.id });
        if (sendResult.status === "SENT" || sendResult.status === "ALREADY_SENT") {
          emailStatus = "SENT";
          providerMsgId = sendResult.providerMessageId;
        }
      }
    } catch (emailErr) {
      console.error("[certificate-lifecycle.service] Email dispatch error:", emailErr);
    }
  }

  await supabaseAdmin.from("certificate_audit_logs").insert({
    certificate_id: certificateId,
    user_id: userId,
    actor_id: userId,
    event_type: "CERTIFICATE_ISSUED",
    details: {
      certificateNumber: certNumber,
      courseSlug: course.slug,
      division: course.division,
      finalScore,
      pdfSha256,
      emailStatus,
      providerMsgId,
    },
  });

  return {
    certificateNumber: certNumber,
    alreadyIssued: false,
    issuedAt: new Date().toISOString(),
    finalScore,
    pdfSha256,
    verificationUrl,
    emailStatus,
  };
}

/**
 * Public privacy-preserving lookup via `lookup_certificate_public` SECURITY DEFINER RPC.
 */
export async function lookupPublicCertificateService(
  certificateNumber: string,
): Promise<{ found: boolean; certificate: PublicCertificateRecord | null }> {
  const client = await getPublicRpcClient();
  if (!client) {
    return { found: false, certificate: null };
  }

  const { data: rows, error } = await client.rpc("lookup_certificate_public", {
    lookup_number: certificateNumber,
  });

  if (error || !rows || rows.length === 0) {
    return { found: false, certificate: null };
  }

  const cert = rows[0];
  return {
    found: true,
    certificate: {
      certificateNumber: cert.certificate_number,
      maskedRecipientName: cert.masked_recipient_name,
      courseTitle: cert.course_title,
      issuedAt: cert.issued_at,
      finalScore: cert.final_score,
      pdfSha256: cert.pdf_sha256,
      status: cert.verification_status,
      blockchainStatus: cert.blockchain_status,
      blockchainTxHash: cert.blockchain_tx_hash,
      blockchainNetwork: cert.blockchain_network,
      revoked: cert.revoked,
      revokedReason: cert.revoked_reason,
      issuer: cert.issuer,
      organization: "NISQ Vanguard Cyber Academy",
    },
  };
}

/**
 * Generates a private, time-limited signed download URL for a student's own certificate PDF.
 */
export async function generateCertificateDownloadUrlService(params: {
  userId: string;
  userSupabase?: TypedSupabaseClient;
  certificateNumber: string;
}) {
  const { userId, userSupabase, certificateNumber } = params;
  const adminDb = await getAdminSupabaseOrNull();
  const db = adminDb ?? userSupabase;

  if (!db) {
    return { error: "SERVER_CONFIG_ERROR", downloadUrl: null };
  }

  const cert = await findCertificateByNumber(db, certificateNumber);
  if (!cert || (cert.user_id && cert.user_id !== userId)) {
    return { error: "FORBIDDEN_OR_NOT_FOUND", downloadUrl: null };
  }

  if (cert.revoked) {
    return { error: "CERTIFICATE_REVOKED", downloadUrl: null };
  }

  if (!cert.pdf_path) {
    return { error: "PDF_NOT_AVAILABLE", downloadUrl: null };
  }

  const { data: signedData, error: signError } = await db.storage
    .from("certificates")
    .createSignedUrl(cert.pdf_path, 60 * 15);

  if (signError || !signedData?.signedUrl) {
    return { error: "SIGNED_URL_FAILED", downloadUrl: null };
  }

  if (adminDb) {
    await adminDb.from("certificate_audit_logs").insert({
      certificate_id: cert.id,
      user_id: userId,
      actor_id: userId,
      event_type: "CERTIFICATE_DOWNLOADED",
      details: { certificateNumber },
    });
  }

  return {
    downloadUrl: signedData.signedUrl,
    expiresInSeconds: 900,
  };
}
