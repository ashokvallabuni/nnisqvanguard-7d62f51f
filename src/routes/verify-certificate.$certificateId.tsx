import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Shield, CheckCircle2, Clock, XCircle, FileCheck, Copy, Check } from "lucide-react";
import { getCertificate } from "@/lib/certificate.functions";

export const Route = createFileRoute("/verify-certificate/$certificateId")({
  loader: async ({ params }) => {
    try {
      const res = await getCertificate({ data: { certificateNumber: params.certificateId } });
      if (!res.found || !res.certificate) {
        return { certificate: null, found: false };
      }
      return { certificate: res.certificate, found: true };
    } catch {
      return { certificate: null, found: false };
    }
  },
  head: ({ params }) => ({
    meta: [
      { title: `Verify Certificate ${params.certificateId} — NISQ Vanguard Academy` },
      {
        name: "description",
        content: "Official NISQ Vanguard Academy certificate verification registry.",
      },
    ],
  }),
  component: VerifyCertificatePage,
});

function VerifyCertificatePage() {
  const { certificate, found } = Route.useLoaderData();
  const [copied, setCopied] = useState(false);
  const [fileHashResult, setFileHashResult] = useState<{
    matches?: boolean;
    calculated?: string;
  } | null>(null);

  if (!found || !certificate) {
    return (
      <main className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-[8px] border border-[#FECACA] shadow-[0_1px_3px_rgba(15,23,42,0.06)] p-8 text-center">
          <div className="w-16 h-16 bg-[#FEF2F2] border border-[#FECACA] rounded-full flex items-center justify-center mx-auto mb-4 text-[#B91C1C]">
            <XCircle className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-bold text-[#0F172A] mb-2">Certificate Not Found</h1>
          <p className="text-sm text-[#475569] mb-6">
            The requested certificate identifier could not be verified in the official NISQ Vanguard
            Academy registry.
          </p>
          <a
            href="/academy"
            className="inline-block bg-[#1E3A5F] hover:bg-[#152C4A] text-white text-xs font-semibold px-4 py-2.5 rounded-[6px] transition-colors"
          >
            Explore Academy Courses
          </a>
        </div>
      </main>
    );
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const buffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest("SHA-256", buffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const calculatedHash = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");

    setFileHashResult({
      calculated: calculatedHash,
      matches: calculatedHash.toLowerCase() === (certificate.pdfSha256 || "").toLowerCase(),
    });
  };

  const isConfirmed = certificate.status === "VALID";
  const isRevoked = certificate.status === "REVOKED" || Boolean(certificate.revoked);

  return (
    <main className="min-h-screen bg-[#F8FAFC] text-[#0F172A] py-10 px-4 md:px-8">
      <div className="max-w-3xl mx-auto">
        {/* Header Branding */}
        <div className="text-center mb-8">
          <img
            src="/assets/nisq-logo.webp"
            alt="NISQ Vanguard Official Emblem"
            className="w-12 h-12 object-contain mx-auto mb-3"
          />
          <p className="text-xs font-mono text-[#2B5B84] tracking-widest uppercase font-semibold mb-1">
            Official Credential Verification
          </p>
          <h1 className="text-2xl md:text-3xl font-extrabold text-[#0F172A] tracking-tight">
            NISQ Vanguard Defence Technologies Academy
          </h1>
          <p className="text-xs text-[#475569] mt-1">Cryptographic Authenticity Registry</p>
        </div>

        {/* Certificate Credential Card */}
        <div className="bg-white rounded-[8px] border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.06)] p-6 md:p-8 relative overflow-hidden mb-6">
          {/* Status Badge */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-4 mb-6">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-[#1E3A5F]" />
              <span className="text-xs font-mono font-semibold text-[#475569]">
                CREDENTIAL STATUS
              </span>
            </div>
            {isRevoked ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]">
                <XCircle className="w-3.5 h-3.5" /> REVOKED
              </span>
            ) : isConfirmed ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#F0FDF4] text-[#15803D] border border-[#BBF7D0]">
                <CheckCircle2 className="w-3.5 h-3.5" /> VERIFIED &amp; ON-CHAIN
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#F0FDF4] text-[#15803D] border border-[#BBF7D0]">
                <CheckCircle2 className="w-3.5 h-3.5" /> VALID CREDENTIAL
              </span>
            )}
          </div>

          {isRevoked && certificate.revokedReason && (
            <div className="mb-6 p-3.5 rounded-[6px] bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
              <strong>Revocation Notice:</strong> {certificate.revokedReason}
            </div>
          )}

          {/* Core Verified Attributes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <p className="text-xs text-[#475569] uppercase font-mono">
                Recipient (Privacy-Preserved)
              </p>
              <p className="text-lg font-bold text-[#1E3A5F] mt-1">
                {certificate.maskedRecipientName}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#475569] uppercase font-mono">Date Issued</p>
              <p className="text-lg font-bold text-[#0F172A] mt-1">
                {new Date(certificate.issuedAt).toLocaleDateString("en-US", {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </p>
            </div>
            <div className="md:col-span-2">
              <p className="text-xs text-[#475569] uppercase font-mono">
                Course / Program Completed
              </p>
              <p className="text-xl font-bold text-[#0F172A] mt-1">{certificate.courseTitle}</p>
            </div>
            <div>
              <p className="text-xs text-[#475569] uppercase font-mono">Certificate Identifier</p>
              <p className="text-sm font-mono font-semibold text-[#1E3A5F] mt-1 break-all">
                {certificate.certificateNumber}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#475569] uppercase font-mono">Verified Score</p>
              <p className="text-sm font-bold text-[#0F172A] mt-1">
                {certificate.finalScore ? `${certificate.finalScore}% (Passed)` : "Course Complete"}
              </p>
            </div>
          </div>

          {/* Cryptographic SHA-256 Digest */}
          {certificate.pdfSha256 && (
            <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-[6px] p-4 mb-4">
              <p className="text-xs font-mono text-[#475569] uppercase mb-1">
                Deterministic PDF SHA-256 Hash
              </p>
              <p className="text-xs font-mono text-[#0F172A] break-all select-all">
                {certificate.pdfSha256}
              </p>
            </div>
          )}

          {/* Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E2E8F0]">
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E3A5F] hover:bg-[#EFF6FF] bg-white border border-[#E2E8F0] px-3.5 py-2 rounded-[6px] transition-colors cursor-pointer"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[#15803D]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copied ? "Copied Link" : "Copy Verification Link"}
            </button>
            <div className="text-xs text-[#475569] font-mono">
              Issuer: {certificate.issuer || "NISQ Vanguard Academy"}
            </div>
          </div>
        </div>

        {/* Optional Interactive PDF Integrity Verification */}
        {certificate.pdfSha256 && (
          <div className="bg-white rounded-[8px] border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.06)] p-6">
            <div className="flex items-center gap-2 mb-2">
              <FileCheck className="w-4 h-4 text-[#1E3A5F]" />
              <h2 className="text-sm font-bold text-[#0F172A]">Verify Downloaded PDF Integrity</h2>
            </div>
            <p className="text-xs text-[#475569] mb-4">
              Upload a downloaded certificate PDF to compute its SHA-256 digest locally in your
              browser and confirm it matches the official registry record.
            </p>
            <input
              type="file"
              accept="application/pdf"
              onChange={handlePdfUpload}
              className="block w-full text-xs text-[#475569] file:mr-3 file:py-2 file:px-3.5 file:rounded-[6px] file:border file:border-[#E2E8F0] file:text-xs file:font-semibold file:bg-[#EFF6FF] file:text-[#1E3A5F] hover:file:bg-[#DBEAFE] cursor-pointer"
            />
            {fileHashResult && (
              <div
                className={`mt-4 p-3.5 rounded-[6px] border text-xs ${
                  fileHashResult.matches
                    ? "bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D]"
                    : "bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]"
                }`}
              >
                <p className="font-semibold">
                  {fileHashResult.matches
                    ? "Verified Match: This PDF is authentic and unaltered."
                    : "Mismatch Detected: This file does not match the registered certificate PDF."}
                </p>
                <p className="font-mono text-[11px] break-all mt-1 opacity-85">
                  SHA-256: {fileHashResult.calculated}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
