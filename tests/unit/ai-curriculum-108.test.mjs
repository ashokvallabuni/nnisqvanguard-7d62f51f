import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const repoRoot = path.resolve(import.meta.dirname, "../..");

test("18 AI courses x 6 lessons = 108 unique lessons, 0 duplicate titles/questions, 0 Mermaid/ASCII diagrams", () => {
  const { validateCurriculumBundle } = require(
    path.join(repoRoot, "scripts/database/curriculum/format-lesson.cjs"),
  );
  const b1 = require(path.join(repoRoot, "scripts/database/curriculum/batch1.cjs"));
  const b2 = require(path.join(repoRoot, "scripts/database/curriculum/batch2.cjs"));
  const b3 = require(path.join(repoRoot, "scripts/database/curriculum/batch3.cjs"));
  const all = [...b1, ...b2, ...b3];

  const dsFile = fs.readFileSync(
    path.join(repoRoot, "src/shared/constants/ai-datasets.constants.ts"),
    "utf8",
  );
  const expectedMap = {};
  for (const c of all) {
    assert.ok(dsFile.includes(`"${c.slug}"`), `Missing dataset mapping for ${c.slug}`);
    expectedMap[c.slug] = { name: c.slug, url: "https://example.com" };
  }

  const stats = validateCurriculumBundle(all, expectedMap);
  assert.equal(stats.totalModules, 54);
  assert.equal(stats.totalLessons, 108);
  assert.equal(stats.totalQuizzes, 324);
});

test("learn.$slug.$moduleSlug never falls back unconditionally to NetworkTopologyDiagram", () => {
  const viewerSrc = fs.readFileSync(
    path.join(repoRoot, "src/routes/_authenticated/learn.$slug.$moduleSlug.tsx"),
    "utf8",
  );
  assert.match(viewerSrc, /if\s*\(\s*isAcademyCourse\s*\)\s*\{\s*return\s+null;/);
  assert.doesNotMatch(viewerSrc, /return\s+<NetworkTopologyDiagram\s*\/>\s*;\s*\}\s*;/);
});
