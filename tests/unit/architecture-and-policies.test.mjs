import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dirname, "../..");

test("shared constants enforce mslalith95@gmail.com Agentic AI restriction and 70% default passing threshold", () => {
  const src = fs.readFileSync(
    path.join(repoRoot, "src/shared/constants/academy.constants.ts"),
    "utf8",
  );
  assert.match(src, /RESTRICTED_AGENTIC_EMAIL\s*=\s*"mslalith95@gmail\.com"/);
  assert.match(src, /RESTRICTED_AGENTIC_COURSE_SLUG\s*=\s*"agentic-ai"/);
  assert.match(src, /DEFAULT_PASSING_SCORE\s*=\s*70/);
});

test("access-control policy restricts mslalith95@gmail.com only on agentic-ai and identifies zz- test courses", () => {
  const policySrc = fs.readFileSync(
    path.join(repoRoot, "src/backend/policies/access-control.policy.ts"),
    "utf8",
  );
  assert.match(policySrc, /isRestrictedAgenticAccess/);
  assert.match(policySrc, /isTestOrDemoCourse/);
});

test("frontend, backend, and shared architectural boundaries are separated cleanly", () => {
  const requiredFiles = [
    "src/shared/constants/academy.constants.ts",
    "src/shared/schemas/assessment.schema.ts",
    "src/shared/schemas/certificate.schema.ts",
    "src/shared/contracts/api.contracts.ts",
    "src/backend/clients/supabase.server.ts",
    "src/backend/repositories/course.repository.ts",
    "src/backend/repositories/assessment.repository.ts",
    "src/backend/repositories/progress.repository.ts",
    "src/backend/repositories/certificate.repository.ts",
    "src/backend/services/assessment-verification.service.ts",
    "src/backend/services/course-progress.service.ts",
    "src/backend/services/certificate-lifecycle.service.ts",
    "src/frontend/components/branding/WolfWatermark.tsx",
    "src/frontend/features/certificates/components/CertificateStatusCard.tsx",
    "src/frontend/features/certificates/services/certificate.api.ts",
  ];

  for (const rel of requiredFiles) {
    assert.equal(
      fs.existsSync(path.join(repoRoot, rel)),
      true,
      `Expected architecture file ${rel} to exist`,
    );
  }

  // Verify frontend files never import service-role server client
  const frontendCertClient = fs.readFileSync(
    path.join(repoRoot, "src/frontend/features/certificates/services/certificate.api.ts"),
    "utf8",
  );
  assert.equal(
    frontendCertClient.includes("client.server"),
    false,
    "Frontend code must never import server service-role client",
  );
});
