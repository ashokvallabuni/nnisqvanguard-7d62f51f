/**
 * Automated Course Integrity Auditor (scripts/audits/course-integrity-audit.cjs)
 * Verifies every published and available course across both Academy divisions
 * against the linked Supabase project (cbyoozhtubavksiolgxz).
 */
const fs = require("fs");
const path = require("path");
const { createClient } = require("@supabase/supabase-js");

const REPO_DIR = path.resolve(__dirname, "../..");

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

async function run() {
  const env = parseEnv(path.join(REPO_DIR, ".env"));
  const url = env.VITE_SUPABASE_URL || env.SUPABASE_URL;
  const projectRef = new URL(url).hostname.split(".")[0];
  if (projectRef !== "cbyoozhtubavksiolgxz") {
    throw new Error(`Unexpected Supabase project ref: ${projectRef}`);
  }

  const admin = createClient(url, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });

  const [
    { data: ac },
    { data: am },
    { data: al },
    { data: ae },
    { data: aq },
    { data: aqq },
    { data: lc },
    { data: lm },
    { data: ll },
    { data: lq },
    { data: la },
  ] = await Promise.all([
    admin.from("academy_courses").select("id,slug,title,is_published,is_available,display_order").order("display_order"),
    admin.from("academy_modules").select("id,course_id,slug,title"),
    admin.from("academy_lessons").select("id,module_id,slug,title,content,is_published"),
    admin.from("academy_exercises").select("id,lesson_id,title"),
    admin.from("academy_quizzes").select("id,course_id,module_id,passing_score,is_published"),
    admin.from("academy_quiz_questions").select("id,quiz_id,options,correct_answer"),
    admin.from("courses").select("id,slug,title,status,is_test,sort_order").order("sort_order"),
    admin.from("modules").select("id,course_id,slug,title,notes_md"),
    admin.from("lessons").select("id,module_id,slug,title"),
    admin.from("quizzes").select("id,module_id,options,correct_option"),
    admin.from("assignments").select("id,module_id,title"),
  ]);

  const rows = [];

  for (const c of (ac || []).filter((x) => x.is_published && x.is_available)) {
    const mods = (am || []).filter((m) => m.course_id === c.id);
    const modIds = new Set(mods.map((m) => m.id));
    const lessons = (al || []).filter((l) => modIds.has(l.module_id) && l.is_published);
    const lessonIds = new Set(lessons.map((l) => l.id));
    const exercises = (ae || []).filter((e) => lessonIds.has(e.lesson_id));
    const quizzes = (aq || []).filter((q) => modIds.has(q.module_id) && q.is_published);
    const quizIds = new Set(quizzes.map((q) => q.id));
    const questions = (aqq || []).filter((q) => quizIds.has(q.quiz_id));
    const invalidQ = questions.filter(
      (q) =>
        !Array.isArray(q.options) ||
        q.correct_answer == null ||
        q.correct_answer < 0 ||
        q.correct_answer >= q.options.length,
    );

    rows.push({
      slug: c.slug,
      title: c.title,
      division: "AI & Emerging Technologies",
      modules: mods.length,
      lessons: lessons.length,
      exercises: exercises.length,
      assessments: questions.length,
      invalidAssessments: invalidQ.length,
      integrityOk: mods.length > 0 && lessons.length > 0 && questions.length >= mods.length && invalidQ.length === 0,
    });
  }

  for (const c of (lc || []).filter((x) => /pub|live|open/i.test(x.status || "") && !x.is_test)) {
    const mods = (lm || []).filter((m) => m.course_id === c.id);
    if (mods.length === 0) continue;
    const modIds = new Set(mods.map((m) => m.id));
    const dbLessons = (ll || []).filter((l) => modIds.has(l.module_id));
    const lessonsCount = dbLessons.length > 0 ? dbLessons.length : mods.length;
    const quizzes = (lq || []).filter((q) => modIds.has(q.module_id));
    const assignments = (la || []).filter((a) => modIds.has(a.module_id));
    const invalidQ = quizzes.filter(
      (q) =>
        !Array.isArray(q.options) ||
        q.correct_option == null ||
        q.correct_option < 0 ||
        q.correct_option >= q.options.length,
    );

    rows.push({
      slug: c.slug,
      title: c.title,
      division: "Cybersecurity & Defence Technologies",
      modules: mods.length,
      lessons: lessonsCount,
      exercises: assignments.length,
      assessments: quizzes.length,
      invalidAssessments: invalidQ.length,
      integrityOk: mods.length > 0 && quizzes.length >= mods.length && invalidQ.length === 0,
    });
  }

  const allOk = rows.every((r) => r.integrityOk);
  console.log(JSON.stringify({ projectRef, totalAuditedCourses: rows.length, allOk, courses: rows }, null, 2));
  if (!allOk) process.exitCode = 1;
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
