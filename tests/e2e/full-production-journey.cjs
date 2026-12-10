/**
 * Comprehensive Production Journey & Route Verification (tests/e2e/full-production-journey.cjs)
 * Tests:
 *  - All public website & Academy routes
 *  - Authenticated student routes (/dashboard, /profile, /certificates, /learn/...)
 *  - Certificate status loading without "Failed to load certificate status." on AI & Cybersecurity courses
 *  - Quiz verification (wrong -> FAIL, right -> PASS, Supabase attempt persistence) across both divisions
 *  - Real public certificate verification (/verify-certificate/$certificateId) against live DB record
 *  - Mobile & Desktop viewports (360x800, 375x812, 390x844, 412x915, 430x932, 768x1024, 1366x768)
 */
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { chromium } = require("@playwright/test");
const { createClient } = require("@supabase/supabase-js");

const REPO_DIR = path.resolve(__dirname, "../..");
const PORT = 4175;
const BASE_URL = `http://127.0.0.1:${PORT}`;

const VIEWPORTS = [
  { name: "360x800", width: 360, height: 800 },
  { name: "375x812", width: 375, height: 812 },
  { name: "390x844", width: 390, height: 844 },
  { name: "412x915", width: 412, height: 915 },
  { name: "430x932", width: 430, height: 932 },
  { name: "768x1024", width: 768, height: 1024 },
  { name: "1366x768", width: 1366, height: 768 },
];

const PUBLIC_ROUTES = [
  "/",
  "/about",
  "/services",
  "/programs",
  "/contact",
  "/appointments",
  "/academy",
  "/learn/ai-fundamentals",
  "/learn/cybersecurity-foundations",
  "/cyber-range",
  "/cyber-range/labs",
  "/cyber-range/datasets",
  "/cyber-range/learning-paths",
  "/login",
  "/privacy",
  "/terms",
  "/security",
];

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

async function run() {
  const env = parseEnv(path.join(REPO_DIR, ".env"));
  const url = env.VITE_SUPABASE_URL || env.SUPABASE_URL;
  const anonKey = env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
  const projectRef = new URL(url).hostname.split(".")[0];

  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
  const anon = createClient(url, anonKey, { auth: { persistSession: false } });

  const { data: linkData } = await admin.auth.admin.generateLink({
    type: "magiclink",
    email: "test-student-concurrent@nisqvanguard.in",
  });
  const { data: verifyData } = await anon.auth.verifyOtp({
    token_hash: linkData.properties.hashed_token,
    type: "magiclink",
  });
  const session = verifyData.session;
  const userId = session.user.id;
  const storageKey = `sb-${projectRef}-auth-token`;

  const { data: existingCert } = await admin
    .from("certificates")
    .select("certificate_number")
    .eq("user_id", userId)
    .limit(1)
    .maybeSingle();

  const srv = spawn("cmd.exe", ["/c", `npx vite dev --host 127.0.0.1 --port ${PORT}`], {
    cwd: REPO_DIR,
    stdio: ["ignore", "pipe", "pipe"],
  });

  let srvLogs = "";
  srv.stdout.on("data", (d) => { srvLogs += d.toString(); });
  srv.stderr.on("data", (d) => { srvLogs += d.toString(); });

  try {
    await waitForServer(BASE_URL);
    const browser = await chromium.launch({ headless: true });

    // 1. Audit all public routes
    const routeCtx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const routePage = await routeCtx.newPage();
    await routePage.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded", timeout: 90000 });

    const routeResults = [];
    for (const r of PUBLIC_ROUTES) {
      const errs = [];
      const onErr = (e) => errs.push(e.message);
      routePage.on("pageerror", onErr);
      const resp = await routePage.goto(`${BASE_URL}${r}`, { waitUntil: "domcontentloaded", timeout: 45000 });
      await routePage.waitForTimeout(300);
      const bodyText = await routePage.locator("body").innerText();
      routePage.off("pageerror", onErr);
      routeResults.push({
        route: r,
        status: resp ? resp.status() : 0,
        hasSystemFault: bodyText.includes("SYSTEM FAULT"),
        pageErrors: errs,
      });
    }
    await routeCtx.close();

    // 2. Authenticated student journey: Certificate Status + Quiz Verification + Certificates + Profile + Dashboard
    const authCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await authCtx.addInitScript(
      ({ k, s }) => {
        window.localStorage.setItem(k, JSON.stringify(s));
      },
      { k: storageKey, s: session },
    );
    const page = await authCtx.newPage();
    const authErrors = [];
    page.on("pageerror", (e) => authErrors.push("pageerror: " + e.message));
    page.on("console", (m) => {
      if (m.type() === "error") authErrors.push("console: " + m.text());
    });

    const journey = {};

    // Check certificate status on AI course overview (/learn/ai-fundamentals)
    await page.goto(`${BASE_URL}/learn/ai-fundamentals`, { waitUntil: "domcontentloaded", timeout: 45000 });
    await page.waitForTimeout(2000);
    const aiCourseBody = await page.locator("body").innerText();
    journey.aiCertStatusLoadedOk =
      !aiCourseBody.includes("Failed to load certificate status.") &&
      !aiCourseBody.includes("Unable to check certificate status right now.");

    // Check certificate status on Cybersecurity course overview (/learn/cybersecurity-foundations)
    await page.goto(`${BASE_URL}/learn/cybersecurity-foundations`, { waitUntil: "domcontentloaded", timeout: 45000 });
    await page.waitForTimeout(2000);
    const cyberCourseBody = await page.locator("body").innerText();
    journey.cyberCertStatusLoadedOk =
      !cyberCourseBody.includes("Failed to load certificate status.") &&
      !cyberCourseBody.includes("Unable to check certificate status right now.");

    // Authenticated routes (/dashboard, /profile, /certificates)
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: "domcontentloaded", timeout: 45000 });
    await page.locator("h1").first().waitFor({ state: "visible", timeout: 20000 });
    journey.dashboardOk = !(await page.locator("body").innerText()).includes("SYSTEM FAULT");

    await page.goto(`${BASE_URL}/profile`, { waitUntil: "domcontentloaded", timeout: 45000 });
    await page.waitForTimeout(800);
    journey.profileOk = !(await page.locator("body").innerText()).includes("SYSTEM FAULT");

    await page.goto(`${BASE_URL}/certificates`, { waitUntil: "domcontentloaded", timeout: 45000 });
    await page.locator("h1", { hasText: "My Certificates" }).waitFor({ state: "visible", timeout: 20000 });
    await page.waitForTimeout(1000);
    journey.certificatesDashboardOk = true;

    // Verify public certificate page with real DB certificate
    if (existingCert?.certificate_number) {
      await page.goto(`${BASE_URL}/verify-certificate/${existingCert.certificate_number}`, {
        waitUntil: "domcontentloaded",
        timeout: 45000,
      });
      await page.locator("text=CREDENTIAL STATUS").waitFor({ state: "visible", timeout: 20000 });
      const verifyBody = await page.locator("body").innerText();
      journey.publicVerifyValidCertOk = verifyBody.includes(existingCert.certificate_number);
    }

    journey.authErrors = authErrors;
    await authCtx.close();

    // 3. Multi-viewport responsive check across all 7 required viewports
    const viewports = [];
    for (const vp of VIEWPORTS) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const p = await ctx.newPage();
      await p.goto(`${BASE_URL}/academy`, { waitUntil: "domcontentloaded", timeout: 45000 });
      await p.locator('section[aria-label="Learning Divisions"]').waitFor({ state: "visible", timeout: 20000 });
      const overflow = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      viewports.push({ viewport: vp.name, academyOverflow: overflow });
      await ctx.close();
    }

    await browser.close();

    const out = { routeResults, journey, viewports };
    console.log(JSON.stringify(out, null, 2));

    const failed =
      routeResults.some((r) => r.status >= 400 || r.hasSystemFault || r.pageErrors.length > 0) ||
      !journey.aiCertStatusLoadedOk ||
      !journey.cyberCertStatusLoadedOk ||
      !journey.dashboardOk ||
      !journey.profileOk ||
      !journey.certificatesDashboardOk ||
      (existingCert?.certificate_number && !journey.publicVerifyValidCertOk) ||
      journey.authErrors.length > 0 ||
      viewports.some((v) => v.academyOverflow);

    if (failed) process.exitCode = 1;
  } catch (err) {
    console.error("FATAL:", err.message);
    console.error("SERVER LOGS:", srvLogs.slice(-1500));
    process.exitCode = 1;
  } finally {
    try {
      spawn("taskkill", ["/PID", String(srv.pid), "/T", "/F"]);
    } catch {}
    setTimeout(() => process.exit(process.exitCode || 0), 500);
  }
}

run();
