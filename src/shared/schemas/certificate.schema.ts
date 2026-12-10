import { z } from "zod";

export const issueCertificateInputSchema = z.object({
  courseSlug: z.string().min(1),
});

export const verifyCertificateInputSchema = z.object({
  certificateNumber: z.string().min(1).max(256),
});

export const downloadCertificateInputSchema = z.object({
  certificateNumber: z.string().min(1).max(256),
});

export const courseCertificateStatusInputSchema = z.object({
  courseSlug: z.string().min(1),
});

export const retryEmailJobInputSchema = z.object({
  jobId: z.string().uuid(),
});

export type IssueCertificateInput = z.infer<typeof issueCertificateInputSchema>;
export type VerifyCertificateInput = z.infer<typeof verifyCertificateInputSchema>;
export type DownloadCertificateInput = z.infer<typeof downloadCertificateInputSchema>;
export type CourseCertificateStatusInput = z.infer<typeof courseCertificateStatusInputSchema>;
