import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  Award,
  Download,
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  Clock,
  XCircle,
  BookOpen,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { PageHeader } from "@/components/common/PageHeader";
import { getCertificateDownloadUrl } from "@/lib/certificate.functions";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/certificates")({
  head: () => ({
    meta: [
      { title: "My Verified Certificates — NISQ Vanguard Academy" },
      {
        name: "description",
        content: "Official verified NISQ Vanguard Academy course and track credentials.",
      },
    ],
  }),
  component: CertificatesPage,
});

function CertificatesPage() {
  const { user } = useAuth();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const {
    data: certificates,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["my-certificates", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from("certificates")
        .select(
          "id, certificate_number, course_title, issued_at, final_score, blockchain_status, blockchain_tx_hash, email_status, revoked",
        )
        .eq("user_id", user.id)
        .order("issued_at", { ascending: false });

      if (error) {
        console.error("Error fetching certificates:", error);
        throw error;
      }
      return data || [];
    },
    enabled: !!user?.id,
  });

  // Fetch in-progress Academy & legacy courses for "Pending Eligibility" visibility
  const { data: pendingCourses } = useQuery({
    queryKey: ["my-pending-certificate-eligibility", user?.id, certificates?.length ?? 0],
    queryFn: async () => {
      if (!user?.id) return [];
      const earnedTitles = new Set((certificates ?? []).map((c) => c.course_title));
      const pending: Array<{
        slug: string;
        title: string;
        completedCount: number;
        totalCount: number;
        unit: string;
      }> = [];

      // 1. AI & Emerging Technologies (academy_learning_progress)
      const { data: acProgress } = await supabase
        .from("academy_learning_progress")
        .select("course_id, completion_status")
        .eq("user_id", user.id);

      const startedAcIds = Array.from(new Set((acProgress ?? []).map((p) => p.course_id)));
      if (startedAcIds.length > 0) {
        const { data: acCourses } = await supabase
          .from("academy_courses")
          .select("id, slug, title")
          .in("id", startedAcIds);
        const { data: acMods } = await supabase
          .from("academy_modules")
          .select("id, course_id")
          .in("course_id", startedAcIds);
        const modIds = (acMods ?? []).map((m) => m.id);
        const { data: acLessons } =
          modIds.length > 0
            ? await supabase
                .from("academy_lessons")
                .select("id, module_id")
                .in("module_id", modIds)
                .eq("is_published", true)
            : { data: [] };

        for (const c of acCourses ?? []) {
          if (earnedTitles.has(c.title)) continue;
          const cModIds = new Set((acMods ?? []).filter((m) => m.course_id === c.id).map((m) => m.id));
          const totalCount = (acLessons ?? []).filter((l) => cModIds.has(l.module_id)).length;
          const completedCount = (acProgress ?? []).filter(
            (p) => p.course_id === c.id && p.completion_status === "completed",
          ).length;
          if (totalCount > 0) {
            pending.push({
              slug: c.slug,
              title: c.title,
              completedCount: Math.min(completedCount, totalCount),
              totalCount,
              unit: "lessons",
            });
          }
        }
      }

      // 2. Cybersecurity & Defence (module_progress)
      const { data: modProgress } = await supabase
        .from("module_progress")
        .select("module_id, completed")
        .eq("user_id", user.id);

      const touchedModIds = (modProgress ?? []).map((p) => p.module_id);
      if (touchedModIds.length > 0) {
        const { data: touchedMods } = await supabase
          .from("modules")
          .select("id, course_id")
          .in("id", touchedModIds);
        const startedCourseIds = Array.from(new Set((touchedMods ?? []).map((m) => m.course_id)));
        if (startedCourseIds.length > 0) {
          const { data: lCourses } = await supabase
            .from("courses")
            .select("id, slug, title, is_test")
            .in("id", startedCourseIds);
          const { data: allCourseMods } = await supabase
            .from("modules")
            .select("id, course_id")
            .in("course_id", startedCourseIds);
          const completedSet = new Set(
            (modProgress ?? []).filter((p) => p.completed).map((p) => p.module_id),
          );

          for (const c of lCourses ?? []) {
            if (c.is_test || c.slug.startsWith("zz-") || earnedTitles.has(c.title)) continue;
            const cMods = (allCourseMods ?? []).filter((m) => m.course_id === c.id);
            const completedCount = cMods.filter((m) => completedSet.has(m.id)).length;
            if (cMods.length > 0) {
              pending.push({
                slug: c.slug,
                title: c.title,
                completedCount,
                totalCount: cMods.length,
                unit: "modules",
              });
            }
          }
        }
      }

      return pending;
    },
    enabled: !!user?.id && !isLoading,
  });

  const handleDownload = async (certNumber: string) => {
    try {
      setDownloadingId(certNumber);
      const res = await getCertificateDownloadUrl({ data: { certificateNumber: certNumber } });
      if (res.downloadUrl) {
        const a = document.createElement("a");
        a.href = res.downloadUrl;
        a.download = `${certNumber}.pdf`;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        toast.success("Certificate PDF download started.");
      } else {
        toast.error("Unable to generate download link. Please try again.");
      }
    } catch {
      toast.error("Download failed. Please refresh and retry.");
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <main className="min-h-screen bg-white pb-16">
      <PageHeader
        badge="VERIFIED CREDENTIALS"
        badgeVariant="success"
        title="My Certificates"
        subtitle="Official NISQ Vanguard certificates awarded upon verified completion of Academy courses and assessments."
        breadcrumbs={[{ label: "WORKSPACE", to: "/dashboard" }, { label: "CERTIFICATES" }]}
      />

      <div className="px-4 md:px-8 py-8 max-w-5xl mx-auto space-y-6">
        {/* Certificate Overview Banner */}
        <div className="bg-[#F8FAFC] rounded-[8px] p-6 md:p-7 border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.06)] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs text-[#2B5B84] font-semibold tracking-wider">
              CREDENTIAL VAULT
            </p>
            <h2 className="text-xl md:text-2xl font-bold text-[#0F172A] mt-1">
              Official Academy Certifications
            </h2>
            <p className="text-[#475569] text-sm mt-1">
              Tamper-evident credentials issued automatically after completing required lessons,
              modules, and verified server-graded assessments.
            </p>
          </div>
          <button
            onClick={() => refetch()}
            className="flex items-center gap-2 text-xs font-semibold bg-white hover:bg-[#EFF6FF] border border-[#E2E8F0] px-3.5 py-2.5 rounded-[6px] transition-colors text-[#1E3A5F] cursor-pointer shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh Vault
          </button>
        </div>

        {/* Earned Certificates Section */}
        <section className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-[#475569]">
            Earned Certificates ({certificates?.length ?? 0})
          </h3>

          {isLoading ? (
            <div className="bg-white rounded-[8px] p-8 border border-[#E2E8F0] text-center text-sm text-[#475569] font-mono">
              Loading verified credentials...
            </div>
          ) : isError ? (
            <div className="bg-[#FEF2F2] rounded-[8px] p-6 border border-[#FECACA] text-center space-y-3">
              <p className="text-sm font-semibold text-[#B91C1C]">
                Unable to load your certificates right now.
              </p>
              <button
                onClick={() => refetch()}
                className="inline-flex items-center gap-1.5 text-xs font-semibold bg-[#1E3A5F] hover:bg-[#152C4A] text-white px-4 py-2 rounded-[6px] cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Try Again
              </button>
            </div>
          ) : !certificates || certificates.length === 0 ? (
            <div className="bg-white rounded-[8px] p-10 border border-[#E2E8F0] text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-center mx-auto text-[#1E3A5F]">
                <Award className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-bold text-[#0F172A]">No Certificates Earned Yet</h3>
              <p className="text-[#475569] text-sm max-w-md mx-auto leading-relaxed">
                Complete all required modules and pass the verified assessments in any available
                NISQ Vanguard Academy course to automatically earn your official PDF certificate.
              </p>
              <Link
                to="/academy"
                className="inline-block bg-[#1E3A5F] hover:bg-[#152C4A] text-white font-semibold text-xs px-5 py-2.5 rounded-[6px] transition-colors"
              >
                Explore Academy Courses
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {certificates.map((cert) => {
                const isConfirmed = cert.blockchain_status === "CONFIRMED";
                return (
                  <div
                    key={cert.id}
                    className="bg-white rounded-[8px] p-5 sm:p-6 border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.06)] hover:border-[#2B5B84] transition-colors flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-mono text-[#1E3A5F] bg-[#EFF6FF] px-2 py-0.5 rounded font-semibold">
                          {cert.certificate_number}
                        </span>
                        {cert.revoked ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]">
                            <XCircle className="w-3 h-3" /> REVOKED
                          </span>
                        ) : isConfirmed ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded bg-[#F0FDF4] text-[#15803D] border border-[#BBF7D0]">
                            <CheckCircle2 className="w-3 h-3" /> VERIFIED &amp; ON-CHAIN
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded bg-[#F0FDF4] text-[#15803D] border border-[#BBF7D0]">
                            <CheckCircle2 className="w-3 h-3" /> VERIFIED CREDENTIAL
                          </span>
                        )}
                      </div>
                      <h4 className="text-lg font-bold text-[#0F172A] break-words">
                        {cert.course_title}
                      </h4>
                      <p className="text-xs text-[#475569]">
                        Issued on{" "}
                        {new Date(cert.issued_at).toLocaleDateString("en-US", {
                          month: "long",
                          day: "numeric",
                          year: "numeric",
                        })}{" "}
                        • Score: {cert.final_score ? `${cert.final_score}%` : "Passed"}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 w-full md:w-auto shrink-0">
                      <button
                        onClick={() => handleDownload(cert.certificate_number)}
                        disabled={downloadingId === cert.certificate_number || Boolean(cert.revoked)}
                        className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 text-xs font-semibold bg-[#1E3A5F] hover:bg-[#152C4A] text-white px-4 py-2.5 rounded-[6px] transition-colors disabled:opacity-50 cursor-pointer min-h-[40px]"
                      >
                        <Download className="w-3.5 h-3.5" />
                        {downloadingId === cert.certificate_number
                          ? "Preparing PDF..."
                          : "Download PDF"}
                      </button>

                      <Link
                        to="/verify-certificate/$certificateId"
                        params={{ certificateId: cert.certificate_number }}
                        className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 text-xs font-semibold bg-white hover:bg-[#EFF6FF] text-[#1E3A5F] border border-[#E2E8F0] px-4 py-2.5 rounded-[6px] transition-colors min-h-[40px]"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Verify
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Pending Eligibility Section */}
        {pendingCourses && pendingCourses.length > 0 && (
          <section className="space-y-3 pt-2">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-[#475569]">
              Pending Eligibility ({pendingCourses.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pendingCourses.map((course) => {
                const pct = Math.round((course.completedCount / course.totalCount) * 100);
                return (
                  <div
                    key={course.slug}
                    className="bg-[#F8FAFC] rounded-[8px] p-5 border border-[#E2E8F0] flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]">
                          <Clock className="w-3 h-3" /> IN PROGRESS
                        </span>
                        <span className="text-xs font-mono font-semibold text-[#1E3A5F]">
                          {pct}%
                        </span>
                      </div>
                      <h4 className="text-base font-bold text-[#0F172A]">{course.title}</h4>
                      <p className="text-xs text-[#475569]">
                        {course.completedCount} of {course.totalCount} {course.unit} completed.
                        Finish all remaining modules and assessments to unlock your certificate.
                      </p>
                      <div className="w-full h-1.5 bg-[#E2E8F0] rounded-full overflow-hidden mt-2">
                        <div
                          className="h-full bg-[#1E3A5F] rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <Link
                      to="/learn/$slug"
                      params={{ slug: course.slug }}
                      className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold bg-white hover:bg-[#EFF6FF] text-[#1E3A5F] border border-[#E2E8F0] px-3.5 py-2 rounded-[6px] transition-colors self-start"
                    >
                      <BookOpen className="w-3.5 h-3.5" /> Continue Course
                    </Link>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
