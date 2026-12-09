/**
 * Reusable End-to-End Verification Suite for NISQ Vanguard Academy
 * Verifies:
 *  1. Every published AI & Cybersecurity course's DB assessments (zero orphans, valid answer keys)
 *  2. Authenticated quiz answer verification (FAIL on wrong answer, PASS on right answer, DB persistence)
 *     for BOTH Cybersecurity (including quiz ID cd09778e-33df-4ca8-9393-633b49b90146) and AI courses
 *  3. Certificate dashboard (/certificates), public verification (/verify-certificate/...), and WolfWatermark
 *  4. All 7 viewports (360x800, 375x812, 390x844, 412x915, 430x932, 768x1024, 1366x768)
 */
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { chromium } = require('@playwright/test');
const { createClient } = require('@supabase/supabase-js');

const REPO_DIR = path.resolve(__dirname, '..');
const PORT = 4174;
const BASE_URL = `http://127.0.0.1:${PORT}`;

const VIEWPORTS = [
  { name: '360x800', width: 360, height: 800 },
  { name: '375x812', width: 375, height: 812 },
  { name: '390x844', width: 390, height: 844 },
  { name: '412x915', width: 412, height: 915 },
  { name: '430x932', width: 430, height: 932 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '1366x768', width: 1366, height: 768 },
];

function parseEnv(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const env = {};
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const k = trimmed.slice(0, eq).trim();
    let v = trimmed.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    env[k] = v;
  }
  return env;
}

async function waitForServer(url, timeoutMs = 60000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.status < 500) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Server at ${url} did not start within ${timeoutMs}ms`);
}

async function createTestStudentSession(env) {
  const url = env.VITE_SUPABASE_URL || env.SUPABASE_URL;
  const anonKey = env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
  const projectRef = new URL(url).hostname.split('.')[0];
  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
  const anon = createClient(url, anonKey, { auth: { persistSession: false } });

  const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
    type: 'magiclink',
    email: 'test-student-concurrent@nisqvanguard.in',
  });
  if (linkErr || !linkData?.properties?.hashed_token) {
    throw new Error('Failed generateLink: ' + (linkErr?.message || 'no hashed_token'));
  }

  const { data: verifyData, error: verifyErr } = await anon.auth.verifyOtp({
    token_hash: linkData.properties.hashed_token,
    type: 'magiclink',
  });
  if (verifyErr || !verifyData?.session) {
    throw new Error('Failed verifyOtp: ' + (verifyErr?.message || 'no session'));
  }

  return {
    admin,
    userId: verifyData.session.user.id,
    storageKey: `sb-${projectRef}-auth-token`,
    session: verifyData.session,
  };
}

async function auditAllCourses(admin) {
  const [{ data: lc }, { data: lm }, { data: lq }, { data: ac }, { data: am }, { data: al }, { data: aq }, { data: aqq }] =
    await Promise.all([
      admin.from('courses').select('id,slug,title,status,is_test'),
      admin.from('modules').select('id,course_id,slug,title'),
      admin.from('quizzes').select('id,module_id,options,correct_option'),
      admin.from('academy_courses').select('id,slug,title,is_published,is_available'),
      admin.from('academy_modules').select('id,course_id,slug,title'),
      admin.from('academy_lessons').select('id,module_id,is_published'),
      admin.from('academy_quizzes').select('id,course_id,module_id,passing_score,is_published'),
      admin.from('academy_quiz_questions').select('id,quiz_id,options,correct_answer'),
    ]);

  const publishedCyberWithModules = (lc || [])
    .filter((c) => /pub|live|open/i.test(c.status || '') && !c.is_test)
    .map((c) => {
      const mods = (lm || []).filter((m) => m.course_id === c.id);
      const modIds = new Set(mods.map((m) => m.id));
      const quizzes = (lq || []).filter((q) => modIds.has(q.module_id));
      const invalid = quizzes.filter(
        (q) => !Array.isArray(q.options) || q.correct_option == null || q.correct_option < 0 || q.correct_option >= q.options.length
      );
      return { slug: c.slug, modules: mods.length, quizzes: quizzes.length, invalid: invalid.length };
    })
    .filter((c) => c.modules > 0);

  const publishedAi = (ac || [])
    .filter((c) => c.is_published && c.is_available)
    .map((c) => {
      const mods = (am || []).filter((m) => m.course_id === c.id);
      const modIds = new Set(mods.map((m) => m.id));
      const lessons = (al || []).filter((l) => modIds.has(l.module_id) && l.is_published);
      const quizzes = (aq || []).filter((q) => modIds.has(q.module_id) && q.is_published);
      const qIds = new Set(quizzes.map((q) => q.id));
      const questions = (aqq || []).filter((qq) => qIds.has(qq.quiz_id));
      const invalid = questions.filter(
        (q) => !Array.isArray(q.options) || q.correct_answer == null || q.correct_answer < 0 || q.correct_answer >= q.options.length
      );
      return {
        slug: c.slug,
        modules: mods.length,
        lessons: lessons.length,
        quizzes: quizzes.length,
        questions: questions.length,
        invalid: invalid.length,
      };
    });

  // Get exact correct_option for target quiz cd09778e-33df-4ca8-9393-633b49b90146
  const targetQuiz = (lq || []).find((q) => q.id === 'cd09778e-33df-4ca8-9393-633b49b90146');
  const targetMod = targetQuiz ? (lm || []).find((m) => m.id === targetQuiz.module_id) : null;
  const targetCourse = targetMod ? (lc || []).find((c) => c.id === targetMod.course_id) : null;

  // Get first AI quiz question for ai-fundamentals
  const aiCourse = (ac || []).find((c) => c.slug === 'ai-fundamentals');
  const aiMod = aiCourse ? (am || []).find((m) => m.course_id === aiCourse.id) : null;
  const aiQuiz = aiMod ? (aq || []).find((q) => q.module_id === aiMod.id) : null;
  const aiQuestion = aiQuiz ? (aqq || []).find((qq) => qq.quiz_id === aiQuiz.id) : null;

  return {
    publishedCyberWithModules,
    publishedAiCount: publishedAi.length,
    publishedAiAllValid: publishedAi.every((c) => c.modules > 0 && c.quizzes > 0 && c.questions > 0 && c.invalid === 0),
    publishedCyberAllValid: publishedCyberWithModules.every((c) => c.quizzes >= c.modules && c.invalid === 0),
    targetCyberQuiz: targetQuiz && targetMod && targetCourse
      ? {
          quizId: targetQuiz.id,
          courseSlug: targetCourse.slug,
          moduleSlug: targetMod.slug,
          correctOption: targetQuiz.correct_option,
          wrongOption: targetQuiz.correct_option === 0 ? 1 : 0,
        }
      : null,
    targetAiQuiz: aiCourse && aiMod && aiQuiz && aiQuestion
      ? {
          quizId: aiQuiz.id,
          questionId: aiQuestion.id,
          courseSlug: aiCourse.slug,
          moduleSlug: aiMod.slug,
          correctOption: aiQuestion.correct_answer,
          wrongOption: aiQuestion.correct_answer === 0 ? 1 : 0,
        }
      : null,
  };
}

async function run() {
  const env = parseEnv(path.join(REPO_DIR, '.env'));
  const authInfo = await createTestStudentSession(env);
  const { admin, userId } = authInfo;

  const dbAudit = await auditAllCourses(admin);

  const srv = spawn('cmd.exe', ['/c', `npx vite dev --host 127.0.0.1 --port ${PORT}`], {
    cwd: REPO_DIR,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let srvLogs = '';
  srv.stdout.on('data', (d) => { srvLogs += d.toString(); });
  srv.stderr.on('data', (d) => { srvLogs += d.toString(); });

  try {
    await waitForServer(BASE_URL);
    const browser = await chromium.launch({ headless: true });

    // 1. Authenticated End-to-End Quiz Verification (Cybersecurity + AI) + Certificates + Public Verify
    const e2eContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await e2eContext.addInitScript(
      ({ storageKey, session }) => {
        window.localStorage.setItem(storageKey, JSON.stringify(session));
      },
      { storageKey: authInfo.storageKey, session: authInfo.session }
    );
    const page = await e2eContext.newPage();
    const e2eErrors = [];
    page.on('pageerror', (e) => e2eErrors.push('pageerror: ' + e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') e2eErrors.push('console: ' + m.text());
    });

    const e2e = {};

    // Warm up Vite dev SSR on / first so cold dependency optimization doesn't time out
    await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded', timeout: 90000 });

    // 1a. Cybersecurity Quiz (specifically ID cd09778e-33df-4ca8-9393-633b49b90146)
    if (dbAudit.targetCyberQuiz) {
      const { courseSlug, moduleSlug, quizId, wrongOption, correctOption } = dbAudit.targetCyberQuiz;
      const { count: beforeCount } = await admin
        .from('quiz_attempts')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('quiz_id', quizId);

      await page.goto(`${BASE_URL}/learn/${courseSlug}/${moduleSlug}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
      console.error('[QA] Testing quiz:', courseSlug, moduleSlug, quizId);
      const step3 = page.locator('section', { hasText: 'STEP 3' });
      await step3.waitFor({ state: 'visible', timeout: 20000 });
      await page.waitForTimeout(800);

      const optionButtons = step3.locator('.space-y-2 button');
      // Wrong answer first
      await optionButtons.nth(wrongOption).click();
      await step3.locator('button', { hasText: 'Check Answer' }).first().click();
      await step3.locator('text=Incorrect. Try again.').waitFor({ state: 'visible', timeout: 20000 });
      e2e.cyberWrongAnswerVerifiedFail = true;

      // Correct answer second
      await optionButtons.nth(correctOption).click();
      await step3.locator('button', { hasText: 'Check Answer' }).first().click();
      await step3.locator('text=Correct! +10 XP').waitFor({ state: 'visible', timeout: 15000 });
      e2e.cyberCorrectAnswerVerifiedPass = true;

      const { count: afterCount } = await admin
        .from('quiz_attempts')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('quiz_id', quizId);
      e2e.cyberAttemptsPersisted = (afterCount || 0) >= (beforeCount || 0) + 2;
    }

    // 1b. AI Course Quiz (ai-fundamentals)
    if (dbAudit.targetAiQuiz) {
      const { courseSlug, moduleSlug, quizId, wrongOption, correctOption } = dbAudit.targetAiQuiz;
      const { count: beforeCount } = await admin
        .from('academy_quiz_attempts')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('quiz_id', quizId);

      await page.goto(`${BASE_URL}/learn/${courseSlug}/${moduleSlug}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      console.error('[QA] Testing quiz:', courseSlug, moduleSlug, quizId);
      const step3 = page.locator('section', { hasText: 'STEP 3' });
      await step3.waitFor({ state: 'visible', timeout: 20000 });
      await page.waitForTimeout(800);

      const optionButtons = step3.locator('.space-y-2 button');
      // Wrong answer first
      await optionButtons.nth(wrongOption).click();
      await step3.locator('button', { hasText: 'Check Answer' }).first().click();
      await step3.locator('text=Incorrect. Try again.').waitFor({ state: 'visible', timeout: 20000 });
      e2e.aiWrongAnswerVerifiedFail = true;

      // Correct answer second
      await optionButtons.nth(correctOption).click();
      await step3.locator('button', { hasText: 'Check Answer' }).first().click();
      await step3.locator('text=Correct! +10 XP').waitFor({ state: 'visible', timeout: 15000 });
      e2e.aiCorrectAnswerVerifiedPass = true;

      const { count: afterCount } = await admin
        .from('academy_quiz_attempts')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('quiz_id', quizId);
      e2e.aiAttemptsPersisted = (afterCount || 0) >= (beforeCount || 0) + 2;
    }

    // 1c. Certificate Dashboard (/certificates) & Public Verification (/verify-certificate/...)
    await page.goto(`${BASE_URL}/certificates`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.locator('h1', { hasText: 'My Certificates' }).waitFor({ state: 'visible', timeout: 20000 });
    e2e.certificatesDashboardLoaded = true;
    e2e.certificatesOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);

    await page.goto(`${BASE_URL}/verify-certificate/INVALID-CERT-CHECK`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.locator('h1', { hasText: 'Certificate Not Found' }).waitFor({ state: 'visible', timeout: 20000 });
    e2e.publicVerifyInvalidHandled = true;
    e2e.publicVerifyOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);

    e2e.errors = e2eErrors;
    await e2eContext.close();

    // 2. Multi-Viewport Watermark + Overflow + Responsive Check (all 7 viewports)
    const viewportResults = [];
    for (const vp of VIEWPORTS) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const p = await ctx.newPage();
      const errs = [];
      p.on('pageerror', (e) => errs.push(e.message));
      p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });

      const vr = { viewport: vp.name };
      console.error('[QA] Viewport:', vp.name);
      await p.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await p.locator('[aria-hidden="true"] img[src="/assets/nisq-logo.webp"]').first().waitFor({ state: 'attached', timeout: 15000 });
      vr.homeOverflow = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      vr.homeWatermarkCount = await p.locator('[aria-hidden="true"] img[src="/assets/nisq-logo.webp"]').count();

      await p.goto(`${BASE_URL}/academy`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await p.locator('section[aria-label="Learning Divisions"]').waitFor({ state: 'visible', timeout: 20000 });
      vr.academyOverflow = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      vr.academyWatermarkCount = await p.locator('[aria-hidden="true"] img[src="/assets/nisq-logo.webp"]').count();

      await p.goto(`${BASE_URL}/cyber-range`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await p.locator('h1', { hasText: 'NISQ IVVAB LABS' }).waitFor({ state: 'visible', timeout: 15000 });
      vr.labsOverflow = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      vr.labsWatermarkCount = await p.locator('[aria-hidden="true"] img[src="/assets/nisq-logo.webp"]').count();

      vr.errors = errs;
      viewportResults.push(vr);
      await ctx.close();
    }

    await browser.close();

    const summary = { dbAudit, e2e, viewportResults };
    console.log(JSON.stringify(summary, null, 2));

    const failed =
      !dbAudit.publishedAiAllValid ||
      !dbAudit.publishedCyberAllValid ||
      !e2e.cyberWrongAnswerVerifiedFail ||
      !e2e.cyberCorrectAnswerVerifiedPass ||
      !e2e.cyberAttemptsPersisted ||
      !e2e.aiWrongAnswerVerifiedFail ||
      !e2e.aiCorrectAnswerVerifiedPass ||
      !e2e.aiAttemptsPersisted ||
      !e2e.certificatesDashboardLoaded ||
      e2e.certificatesOverflow ||
      !e2e.publicVerifyInvalidHandled ||
      e2e.publicVerifyOverflow ||
      e2e.errors.length > 0 ||
      viewportResults.some(
        (v) =>
          v.homeOverflow ||
          v.academyOverflow ||
          v.labsOverflow ||
          v.homeWatermarkCount < 1 ||
          v.academyWatermarkCount < 1 ||
          v.labsWatermarkCount < 1 ||
          v.errors.length > 0
      );

    if (failed) process.exitCode = 1;
  } catch (err) {
    console.error('FATAL:', err.message);
    console.error('SERVER LOGS:', srvLogs.slice(-1500));
    process.exitCode = 1;
  } finally {
    try {
      spawn('taskkill', ['/PID', String(srv.pid), '/T', '/F']);
    } catch {}
    setTimeout(() => process.exit(process.exitCode || 0), 500);
  }
}

run();
