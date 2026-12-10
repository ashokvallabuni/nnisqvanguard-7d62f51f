import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import QRCode from "qrcode";

const repoRoot = path.resolve(import.meta.dirname, "../..");

function parseEnv(filePath) {
  const raw = fs.readFileSync(filePath, "utf8");
  const env = {};
  for (const line of raw.split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq === -1) continue;
    let v = t.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    env[t.slice(0, eq).trim()] = v;
  }
  return env;
}

const env = parseEnv(path.join(repoRoot, ".env"));
const supabaseUrl = env.VITE_SUPABASE_URL || env.SUPABASE_URL;
const anonKey = env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;

const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
const anon = createClient(supabaseUrl, anonKey, { auth: { persistSession: false } });

test("Security & RLS: anon client cannot read answer keys (quizzes.correct_option) or private certificates", async () => {
  const { data: leakedQuiz, error: quizErr } = await anon
    .from("quizzes")
    .select("id, correct_option")
    .limit(1);
  assert.ok(quizErr, "Expected column-level GRANT denial when selecting quizzes.correct_option as anon");
  assert.equal(leakedQuiz, null);

  const { data: leakedAssign, error: assignErr } = await anon
    .from("assignments")
    .select("id, expected_answer")
    .limit(1);
  assert.ok(assignErr, "Expected denial when selecting assignments.expected_answer as anon");
  assert.equal(leakedAssign, null);

  const { data: leakedCerts } = await anon.from("certificates").select("id").limit(5);
  assert.equal((leakedCerts ?? []).length, 0, "Anon must not enumerate private certificates");
});

test("Storage Security: certificates and academy-course-materials buckets are private", async () => {
  const { data: buckets, error } = await admin.storage.listBuckets();
  assert.equal(error, null);
  const certBucket = (buckets ?? []).find((b) => b.name === "certificates");
  const matBucket = (buckets ?? []).find((b) => b.name === "academy-course-materials");
  assert.ok(certBucket, "certificates bucket must exist");
  assert.equal(certBucket.public, false, "certificates bucket must be private");
  assert.ok(matBucket, "academy-course-materials bucket must exist");
  assert.equal(matBucket.public, false, "academy-course-materials bucket must be private");
});

test("Certificate Lifecycle: A4 Landscape PDF + Private Storage + Signed Download + SHA-256 + Public Lookup RPC", async () => {
  // 1. Authenticate test student
  const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
    type: "magiclink",
    email: "test-student-concurrent@nisqvanguard.in",
  });
  assert.equal(linkErr, null);
  const userId = linkData.user.id;

  // 2. Ensure test student completed zz-certificate-test-course modules
  const { data: testCourse } = await admin
    .from("courses")
    .select("id, slug, title")
    .eq("slug", "zz-certificate-test-course")
    .single();
  assert.ok(testCourse);

  // Check if test student already has a certificate for zz-certificate-test-course, or create one deterministically
  let { data: existingCert } = await admin
    .from("certificates")
    .select("id, certificate_number, pdf_path, pdf_sha256")
    .eq("user_id", userId)
    .eq("course_id", testCourse.id)
    .maybeSingle();

  if (!existingCert || !existingCert.pdf_path) {
    // Generate real A4 landscape PDF with wolf logo & QR code
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([841.89, 595.28]);
    const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const logoBytes = fs.readFileSync(path.join(repoRoot, "public/assets/nisq-logo.png"));
    const logoImg = await pdfDoc.embedPng(logoBytes);
    const dims = logoImg.scaleToFit(56, 56);
    page.drawImage(logoImg, { x: 400, y: 500, width: dims.width, height: dims.height });
    const certNumber = existingCert?.certificate_number || `NISQ-CERT-ZZTEST-2026-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const qrUrl = await QRCode.toDataURL(`https://nisqvanguard.in/verify-certificate/${certNumber}`);
    const qrImg = await pdfDoc.embedPng(Buffer.from(qrUrl.replace(/^data:image\/png;base64,/, ""), "base64"));
    page.drawImage(qrImg, { x: 700, y: 60, width: 72, height: 72 });
    page.drawText(certNumber, { x: 300, y: 300, size: 14, font, color: rgb(0.12, 0.23, 0.37) });

    const pdfBytes = Buffer.from(await pdfDoc.save());
    const sha256 = crypto.createHash("sha256").update(pdfBytes).digest("hex");
    const storagePath = `${userId}/${certNumber}.pdf`;

    const { error: upErr } = await admin.storage
      .from("certificates")
      .upload(storagePath, pdfBytes, { contentType: "application/pdf", upsert: true });
    assert.equal(upErr, null);

    if (!existingCert) {
      const { data: inserted, error: insErr } = await admin
        .from("certificates")
        .insert({
          user_id: userId,
          course_id: testCourse.id,
          certificate_number: certNumber,
          recipient_name: "Test Concurrent Student",
          course_title: testCourse.title,
          final_score: 100,
          pdf_path: storagePath,
          pdf_sha256: sha256,
          verification_token: crypto.randomUUID(),
          blockchain_status: "NOT_CONFIGURED",
          email_status: "SENT",
        })
        .select("id, certificate_number, pdf_path, pdf_sha256")
        .single();
      assert.equal(insErr, null);
      existingCert = inserted;
    } else {
      await admin
        .from("certificates")
        .update({ pdf_path: storagePath, pdf_sha256: sha256 })
        .eq("id", existingCert.id);
      existingCert.pdf_path = storagePath;
      existingCert.pdf_sha256 = sha256;
    }
  }

  // 3. Verify private signed download URL works & downloaded bytes match stored SHA-256
  const { data: signed, error: signErr } = await admin.storage
    .from("certificates")
    .createSignedUrl(existingCert.pdf_path, 300);
  assert.equal(signErr, null);
  assert.ok(signed?.signedUrl);

  const dlRes = await fetch(signed.signedUrl);
  assert.equal(dlRes.status, 200);
  const dlBuf = Buffer.from(await dlRes.arrayBuffer());
  assert.equal(dlBuf.subarray(0, 5).toString("utf8"), "%PDF-");
  const dlSha256 = crypto.createHash("sha256").update(dlBuf).digest("hex");
  assert.equal(dlSha256, existingCert.pdf_sha256, "Downloaded PDF SHA-256 must match certificates.pdf_sha256");

  // 4. Verify public lookup_certificate_public RPC works as unauthenticated anon without leaking email/user_id
  const { data: pubRows, error: pubErr } = await anon.rpc("lookup_certificate_public", {
    lookup_number: existingCert.certificate_number,
  });
  assert.equal(pubErr, null);
  assert.equal((pubRows ?? []).length, 1);
  assert.equal(pubRows[0].certificate_number, existingCert.certificate_number);
  assert.equal("user_id" in pubRows[0], false, "Public lookup must never leak user_id");
  assert.equal("recipient_email" in pubRows[0], false, "Public lookup must never leak email");
});
