import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  Award,
  Download,
  CheckCircle2,
  Clock,
  XCircle,
  ExternalLink,
  Loader2,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import {
  claimCourseCertificate,
  fetchCourseCertificateStatus,
  requestCertificateDownloadUrl,
} from "../services/certificate.api";
import { toast } from "sonner";

export interface CertificateStatusCardProps {
  courseSlug: string;
  courseTitle?: string;
  className?: string;
  compact?: boolean;
}

export function CertificateStatusCard({
  courseSlug,
  className = "",
}: CertificateStatusCardProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isIssuing, setIsIssuing] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const {
    data: statusData,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["course-certificate-status", courseSlug, user?.id],
    queryFn: async () => {
      if (!user) return null;
      return await fetchCourseCertificateStatus(courseSlug, user.id);
    },
    enabled: !!user && !!courseSlug,
    staleTime: 5000,
  });

  const handleClaim = async () => {
    if (!user) {
      toast.error("Please sign in to claim your certificate.");
      return;
    }

    try {
      setIsIssuing(true);
      setActionError(null);

      const res = await claimCourseCertificate(courseSlug);
      if (res.error) {
        throw new Error((res as any).detail || res.error);
      }

      toast.success(
        `Certificate Issued! ID: ${res.certificateNumber || "NISQ-CERT"}`,
        { duration: 7000 },
      );

      await queryClient.invalidateQueries({
        queryKey: ["course-certificate-status", courseSlug],
      });
      await queryClient.invalidateQueries({ queryKey: ["my-certificates"] });
      refetch();
    } catch (err: any) {
      const msg = err?.message || "Failed to issue certificate. Please try again.";
      setActionError(msg);
      toast.error(msg);
    } finally {
      setIsIssuing(false);
    }
  };

  const handleDownload = async (certNumber: string) => {
    try {
      setIsDownloading(true);
      setActionError(null);

      const res = await requestCertificateDownloadUrl(certNumber);

      if (res.error) {
        throw new Error(
          res.error === "CERTIFICATE_REVOKED"
            ? "This certificate has been revoked and cannot be downloaded."
            : "Unable to generate download link. Please try again.",
        );
      }

      if (res.downloadUrl) {
        const a = document.createElement("a");
        a.href = res.downloadUrl;
        a.download = `${certNumber}.pdf`;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        toast.success("Downloading official PDF certificate...");
      }
    } catch (err: any) {
      const msg = err?.message || "Failed to download certificate.";
      setActionError(msg);
      toast.error(msg);
    } finally {
      setIsDownloading(false);
    }
  };

  if (!user) {
    return (
      <div
        className={`p-4 rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] text-center ${className}`}
      >
        <div className="flex items-center justify-center gap-2 text-xs text-[#475569] font-mono">
          <Award className="w-4 h-4 text-[#1E3A5F]" />
          <span>Sign in to earn and download your official certificate</span>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div
        className={`p-4 rounded-[8px] border border-[#E2E8F0] bg-white flex items-center justify-center gap-2 text-xs font-mono text-[#475569] ${className}`}
      >
        <Loader2 className="w-4 h-4 animate-spin text-[#1E3A5F]" />
        <span>Evaluating certification requirements…</span>
      </div>
    );
  }

  if (isError || !statusData) {
    return (
      <div
        className={`p-4 rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] flex items-center justify-between gap-3 ${className}`}
      >
        <span className="text-xs text-[#B91C1C] font-semibold">
          Unable to check certificate status right now.
        </span>
        <button
          onClick={() => refetch()}
          className="text-xs font-semibold text-[#1E3A5F] flex items-center gap-1 hover:underline cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Retry
        </button>
      </div>
    );
  }

  // State 1: Revoked Certificate
  if (statusData.status === "REVOKED") {
    return (
      <div
        className={`p-4 rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] space-y-2 text-left ${className}`}
      >
        <div className="flex items-center gap-2 text-[#B91C1C] font-bold text-xs uppercase font-mono">
          <XCircle className="w-4 h-4 shrink-0" />
          <span>Certificate Revoked</span>
        </div>
        <p className="text-xs text-[#0F172A]">
          This credential was revoked by NISQ Vanguard Academy administration. Downloads are
          disabled.
        </p>
        {statusData.revokedReason && (
          <p className="text-[11px] font-mono text-[#475569]">
            Reason: {statusData.revokedReason}
          </p>
        )}
      </div>
    );
  }

  // State 2: Certificate Exists (ISSUED)
  if (statusData.status === "ISSUED" && statusData.certificateNumber) {
    const isChainConfirmed = statusData.blockchainStatus === "CONFIRMED";
    return (
      <div
        className={`p-4 rounded-[8px] border border-[#BBF7D0] bg-[#F0FDF4] space-y-3 ${className}`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
            <span className="text-xs font-mono font-bold text-[#15803D] uppercase">
              Official Credential Awarded
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-[10px] font-mono px-2.5 py-0.5 rounded-full border border-[#E2E8F0] bg-white">
            {isChainConfirmed ? (
              <span className="text-[#15803D] flex items-center gap-1 font-semibold">
                <CheckCircle2 className="w-3 h-3" /> On-Chain Verified
              </span>
            ) : (
              <span className="text-[#1E3A5F] flex items-center gap-1 font-semibold">
                <Clock className="w-3 h-3" /> Registry Verified
              </span>
            )}
          </div>
        </div>

        <div className="text-xs font-mono text-[#0F172A] flex items-center justify-between flex-wrap gap-2">
          <span>
            ID: <strong className="text-[#1E3A5F]">{statusData.certificateNumber}</strong>
          </span>
          {statusData.finalScore && <span>Score: {statusData.finalScore}%</span>}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            onClick={() => handleDownload(statusData.certificateNumber!)}
            disabled={isDownloading}
            className="inline-flex items-center justify-center gap-2 px-4 min-h-[42px] rounded-[6px] bg-[#1E3A5F] hover:bg-[#152C4A] text-white font-semibold text-xs transition-colors shadow-xs cursor-pointer disabled:opacity-50"
          >
            {isDownloading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Generating Link…</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                <span>Download Certificate</span>
              </>
            )}
          </button>

          <Link
            to="/verify-certificate/$certificateId"
            params={{ certificateId: statusData.certificateNumber }}
            target="_blank"
            className="inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[42px] rounded-[6px] border border-[#E2E8F0] bg-white hover:bg-[#EFF6FF] text-xs font-semibold text-[#1E3A5F] transition-colors"
          >
            <span>Verify Credential</span>
            <ExternalLink className="w-3 h-3" />
          </Link>
        </div>

        {actionError && (
          <div className="flex items-center justify-between gap-2 p-2 rounded-[6px] bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-xs">
            <span>{actionError}</span>
            <button
              onClick={() => handleDownload(statusData.certificateNumber!)}
              className="underline text-[11px] font-bold cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}
      </div>
    );
  }

  // State 3: Ready to Claim
  if (statusData.status === "READY_TO_CLAIM") {
    return (
      <div
        className={`p-4 rounded-[8px] border border-[#BFDBFE] bg-[#EFF6FF] space-y-3 ${className}`}
      >
        <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#1E3A5F] uppercase">
          <Award className="w-4 h-4 text-[#1E3A5F] shrink-0" />
          <span>Course Requirements Met</span>
        </div>
        <p className="text-xs text-[#0F172A] leading-relaxed">
          You have passed all required modules and assessments. Your official NISQ Vanguard
          certificate is ready to issue.
        </p>

        <div className="pt-1">
          <button
            onClick={handleClaim}
            disabled={isIssuing}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 min-h-[44px] rounded-[6px] bg-[#1E3A5F] hover:bg-[#152C4A] text-white font-semibold text-xs shadow-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            {isIssuing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Issuing Certificate…</span>
              </>
            ) : (
              <>
                <Award className="w-4 h-4" />
                <span>Get Certificate</span>
              </>
            )}
          </button>
        </div>

        {actionError && (
          <div className="flex items-center justify-between gap-2 p-2 rounded-[6px] bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-xs">
            <span>{actionError}</span>
            <button
              onClick={handleClaim}
              className="underline text-[11px] font-bold cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}
      </div>
    );
  }

  // State 4: Incomplete
  const missingText = statusData.missingReason || "Requirements incomplete";
  return (
    <div
      className={`p-4 rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] space-y-2.5 text-left ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          disabled
          aria-disabled="true"
          className="inline-flex items-center justify-center gap-2 px-4 min-h-[42px] rounded-[6px] bg-white text-[#475569] font-semibold text-xs border border-[#E2E8F0] cursor-not-allowed opacity-75 select-none"
        >
          <Award className="w-3.5 h-3.5" />
          <span>Get Certificate</span>
        </button>

        <span className="text-[11px] font-mono text-[#475569]">
          Unlocked Upon Completion
        </span>
      </div>

      <div className="flex items-center gap-1.5 text-xs font-medium text-[#B45309] pt-0.5">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-[#B45309]" />
        <span>Incomplete: {missingText}</span>
      </div>
    </div>
  );
}
