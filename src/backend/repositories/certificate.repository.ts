import type { TypedSupabaseClient } from "../clients/supabase.server";

export interface ExistingCertificateRecord {
  id: string;
  certificate_number: string;
  issued_at: string;
  final_score: number | null;
  blockchain_status: string | null;
  blockchain_tx_hash: string | null;
  revoked: boolean | null;
  revoked_reason: string | null;
  pdf_path: string | null;
  pdf_sha256?: string | null;
  user_id?: string;
}

export async function findUserCertificateForCourse(params: {
  db: TypedSupabaseClient;
  userId: string;
  courseId: string | null;
  courseTitle: string;
  division: "ai" | "cybersecurity";
}): Promise<ExistingCertificateRecord | null> {
  const { db, userId, courseId, courseTitle, division } = params;

  if (division === "ai" || !courseId) {
    const { data } = await db
      .from("certificates")
      .select(
        "id, certificate_number, issued_at, final_score, blockchain_status, blockchain_tx_hash, revoked, revoked_reason, pdf_path, pdf_sha256",
      )
      .eq("user_id", userId)
      .eq("course_title", courseTitle)
      .maybeSingle();
    return (data as ExistingCertificateRecord | null) ?? null;
  }

  const { data } = await db
    .from("certificates")
    .select(
      "id, certificate_number, issued_at, final_score, blockchain_status, blockchain_tx_hash, revoked, revoked_reason, pdf_path, pdf_sha256",
    )
    .eq("user_id", userId)
    .eq("course_id", courseId)
    .maybeSingle();
  return (data as ExistingCertificateRecord | null) ?? null;
}

export async function findCertificateByNumber(
  db: TypedSupabaseClient,
  certificateNumber: string,
): Promise<ExistingCertificateRecord | null> {
  const { data } = await db
    .from("certificates")
    .select(
      "id, user_id, certificate_number, issued_at, final_score, blockchain_status, blockchain_tx_hash, revoked, revoked_reason, pdf_path, pdf_sha256",
    )
    .eq("certificate_number", certificateNumber)
    .maybeSingle();
  return (data as ExistingCertificateRecord | null) ?? null;
}
