const { readFileSync } = require("fs");

/**
 * Formats a complete 6-part textbook-grade lesson markdown body from rich,
 * lesson-specific structured fields (zero ASCII art, zero SVG, zero Mermaid).
 */
function buildSixPartLessonMarkdown(spec, datasetMeta) {
  const compareRows = spec.patterns
    .map(
      ([area, naive, prod]) =>
        `| ${area} | ${naive} | ${prod} |`,
    )
    .join("\n");

  const datasetLink = datasetMeta.secondaryUrl
    ? `[Primary Dataset](${datasetMeta.url}) · [Secondary Suite](${datasetMeta.secondaryUrl})`
    : `[${datasetMeta.url}](${datasetMeta.url})`;

  return [
    `# ${spec.title}`,
    "",
    `> **Learning Objective:** ${spec.objective}`,
    "",
    `## 1. First-Principles Intuition ("Why This Matters")`,
    "",
    spec.intuition,
    "",
    `## 2. Deep Technical & Mathematical Mechanics`,
    "",
    spec.mechanics,
    "",
    `## 3. Industry Production Patterns & Anti-Patterns`,
    "",
    "| Engineering Dimension | Naive / Junior Approach | Production Engineering Standard |",
    "| :--- | :--- | :--- |",
    compareRows,
    "",
    `## 4. Verified Benchmark Dataset & Schema Explorer`,
    "",
    `- **Dataset:** **${datasetMeta.name}** (${datasetLink})`,
    `- **Scale & Shape:** ${datasetMeta.size}`,
    `- **Lesson Focus Columns:** \`${spec.focusColumns.join("`, `")}\``,
    `- **Data-Cleaning Gotcha:** ${spec.gotcha}`,
    "",
    spec.schemaNote,
    "",
    `## 5. Guided IVVAB Lab Walkthrough`,
    "",
    spec.labExplanation,
    "",
    "```python",
    spec.labCode.trim(),
    "```",
    "",
    "**Expected Terminal / Metric Output:**",
    "",
    "```text",
    spec.expectedOutput.trim(),
    "```",
    "",
    `## 6. Active Recall & Mastery Check (3 Questions)`,
    "",
    "Complete all **3 scenario-based checkpoint questions** in the interactive **Mastery Quiz** panel below to lock in this lesson's mechanics and verify your completion directly in Supabase (minimum passing score: **70%**).",
    "",
    spec.quizzes
      .map((q, idx) => `${idx + 1}. ${q.question}`)
      .join("\n"),
  ].join("\n");
}

function validateCurriculumBundle(courses, expectedDatasetUrls) {
  const seenCourseSlugs = new Set();
  const seenModuleTitles = new Set();
  const seenLessonTitles = new Set();
  const seenQuestions = new Set();

  if (courses.length !== 18) {
    throw new Error(`Expected 18 courses, got ${courses.length}`);
  }

  let totalModules = 0;
  let totalLessons = 0;
  let totalQuizzes = 0;

  for (const c of courses) {
    if (seenCourseSlugs.has(c.slug)) {
      throw new Error(`Duplicate course slug: ${c.slug}`);
    }
    seenCourseSlugs.add(c.slug);

    if (!expectedDatasetUrls[c.slug]) {
      throw new Error(`Missing dataset mapping for course: ${c.slug}`);
    }

    if (c.modules.length !== 3) {
      throw new Error(`Course ${c.slug} must have 3 modules, got ${c.modules.length}`);
    }

    let courseLessons = 0;
    for (const m of c.modules) {
      totalModules++;
      const modKey = `${c.slug}::${m.title.toLowerCase()}`;
      if (seenModuleTitles.has(modKey)) {
        throw new Error(`Duplicate module title: ${modKey}`);
      }
      seenModuleTitles.add(modKey);

      if (m.lessons.length !== 2) {
        throw new Error(`Module ${c.slug}/${m.slug} must have 2 lessons, got ${m.lessons.length}`);
      }

      for (const l of m.lessons) {
        totalLessons++;
        courseLessons++;

        const normTitle = l.title.trim().toLowerCase();
        if (seenLessonTitles.has(normTitle)) {
          throw new Error(`Duplicate lesson title detected: ${l.title}`);
        }
        seenLessonTitles.add(normTitle);

        if (l.quizzes.length !== 3) {
          throw new Error(`Lesson ${c.slug}/${l.slug} must have 3 MCQs, got ${l.quizzes.length}`);
        }

        const md = buildSixPartLessonMarkdown(l, expectedDatasetUrls[c.slug]);
        for (const heading of [
          '1. First-Principles Intuition',
          '2. Deep Technical & Mathematical Mechanics',
          '3. Industry Production Patterns & Anti-Patterns',
          '4. Verified Benchmark Dataset & Schema Explorer',
          '5. Guided IVVAB Lab Walkthrough',
          '6. Active Recall & Mastery Check (3 Questions)',
        ]) {
          if (!md.includes(heading)) {
            throw new Error(`Missing heading "${heading}" in ${c.slug}/${l.slug}`);
          }
        }
        if (/```mermaid|<svg|┌|─|└|│/.test(md)) {
          throw new Error(`Disallowed diagram markup found in ${c.slug}/${l.slug}`);
        }

        for (const q of l.quizzes) {
          totalQuizzes++;
          const qKey = q.question.trim().toLowerCase();
          if (seenQuestions.has(qKey)) {
            throw new Error(`Duplicate quiz question: ${q.question}`);
          }
          seenQuestions.add(qKey);
          if (!Array.isArray(q.options) || q.options.length < 3 || q.options.length > 4) {
            throw new Error(`Invalid option count in ${c.slug}/${l.slug}`);
          }
          if (q.correct < 0 || q.correct >= q.options.length) {
            throw new Error(`Out-of-bounds correct index in ${c.slug}/${l.slug}`);
          }
        }
      }
    }

    if (courseLessons !== 6) {
      throw new Error(`Course ${c.slug} has ${courseLessons} lessons instead of 6`);
    }
  }

  return { totalModules, totalLessons, totalQuizzes };
}

module.exports = { buildSixPartLessonMarkdown, validateCurriculumBundle };
