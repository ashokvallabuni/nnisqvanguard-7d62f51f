/**
 * TanStack Start Server Function Adapter — Certificate Lifecycle
 * Delegates all business logic to `src/backend/services/certificate-lifecycle.service.ts`.
 */
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  courseCertificateStatusInputSchema,
  downloadCertificateInputSchema,
  issueCertificateInputSchema,
  retryEmailJobInputSchema,
  verifyCertificateInputSchema,
} from "@/backend/validators/request.validators";
import {
  evaluateAndIssueCertificateService,
  evaluateCourseCertificateStatusService,
  generateCertificateDownloadUrlService,
  lookupPublicCertificateService,
} from "@/backend/services/certificate-lifecycle.service";
import { retryCertificateEmailJob } from "./certificates/email.server";

export const evaluateAndIssueCertificateInternal = evaluateAndIssueCertificateService;

export async function getCertificateDownloadUrlInternal({
  userId,
  certificateNumber,
}: {
  userId: string;
  certificateNumber: string;
}) {
  return await generateCertificateDownloadUrlService({
    userId,
    certificateNumber,
  });
}

export const issueCertificate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((value: unknown) => issueCertificateInputSchema.parse(value))
  .handler(async ({ data, context }) => {
    return await evaluateAndIssueCertificateService({
      userId: context.userId,
      courseSlug: data.courseSlug,
    });
  });

export const getCertificate = createServerFn({ method: "GET" })
  .validator((value: unknown) => verifyCertificateInputSchema.parse(value))
  .handler(async ({ data }) => {
    return await lookupPublicCertificateService(data.certificateNumber);
  });

export const getCertificateDownloadUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((value: unknown) => downloadCertificateInputSchema.parse(value))
  .handler(async ({ data, context }) => {
    return await generateCertificateDownloadUrlService({
      userId: context.userId,
      userSupabase: context.supabase as any,
      certificateNumber: data.certificateNumber,
    });
  });

export const getCourseCertificateStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((value: unknown) => courseCertificateStatusInputSchema.parse(value))
  .handler(async ({ data, context }) => {
    return await evaluateCourseCertificateStatusService({
      userId: context.userId,
      userSupabase: context.supabase as any,
      courseSlug: data.courseSlug,
    });
  });

export const retryEmailJob = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((value: unknown) => retryEmailJobInputSchema.parse(value))
  .handler(async ({ data }) => {
    return await retryCertificateEmailJob({ jobId: data.jobId });
  });
