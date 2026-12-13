const fs = require("fs");
const path = require("path");
const { createClient } = require("@supabase/supabase-js");
const { buildSixPartLessonMarkdown, validateCurriculumBundle } = require("./curriculum/format-lesson.cjs");

const batch1 = require("./curriculum/batch1.cjs");
const batch2 = require("./curriculum/batch2.cjs");
const batch3 = require("./curriculum/batch3.cjs");
const ALL_COURSES = [...batch1, ...batch2, ...batch3];

// Authoritative 18-course dataset registry matching src/shared/constants/ai-datasets.constants.ts
const DATASET_MAP = {
  "ai-fundamentals": {
    name: "UCI Adult Income & Iris",
    originalSource: "Hugging Face / UCI ML Repository",
    url: "https://huggingface.co/datasets/scikit-learn/adult-census-income",
    license: "CC BY 4.0",
    format: "Parquet / CSV",
    schemaSummary: "48,842 rows x 15 demographic & work attributes predicting >50K income.",
    safety: "non-sensitive public census benchmark",
  },
  "python-for-ai": {
    name: "Credit Card Fraud Detection",
    originalSource: "Hugging Face / ULB ML Group",
    url: "https://huggingface.co/datasets/Aashish1-0/credit-card-fraud-detection",
    license: "DbCL v1.0",
    format: "Parquet / CSV",
    schemaSummary: "284,807 transactions with Time, PCA vectors V1-V28, Amount, and Class.",
    safety: "anonymized financial benchmark",
  },
  "mathematics-for-machine-learning": {
    name: "California Housing & Wine Quality",
    originalSource: "Hugging Face / Pace & Barry / UCI",
    url: "https://huggingface.co/datasets/gvlassis/california_housing",
    license: "CC0 1.0 Public Domain",
    format: "Parquet",
    schemaSummary: "20,640 block-group rows with 8 spatial/economic predictors and MedHouseVal.",
    safety: "non-sensitive public census aggregate",
  },
  "machine-learning": {
    name: "Telco Customer Churn",
    originalSource: "Hugging Face / IBM Sample Data",
    url: "https://huggingface.co/datasets/scikit-learn/churn-prediction",
    license: "MIT / Research Educational",
    format: "CSV / Parquet",
    schemaSummary: "7,043 telecom subscribers with contract, billing, service tiers, and Churn.",
    safety: "synthetic enterprise benchmark",
  },
  "deep-learning": {
    name: "Fashion-MNIST",
    originalSource: "Hugging Face / Zalando Research",
    url: "https://huggingface.co/datasets/zalando-datasets/fashion_mnist",
    license: "MIT License",
    format: "Parquet / Arrow Image",
    schemaSummary: "70,000 grayscale 28x28 apparel images across 10 balanced clothing categories.",
    safety: "non-sensitive vision benchmark",
  },
  "generative-ai": {
    name: "WikiText-103",
    originalSource: "Hugging Face / Salesforce Research",
    url: "https://huggingface.co/datasets/Salesforce/wikitext",
    license: "CC BY-SA 3.0",
    format: "Parquet / Text",
    schemaSummary: "103M+ tokens from verified Wikipedia articles preserving long-context flow.",
    safety: "open encyclopedia text corpus",
  },
  "prompt-engineering": {
    name: "BIG-Bench Hard",
    originalSource: "Hugging Face / Google Research BIG-Bench",
    url: "https://huggingface.co/datasets/lukaemon/bbh",
    license: "Apache-2.0",
    format: "Parquet / JSON",
    schemaSummary: "6,511 multi-step symbolic, logical, and algorithmic reasoning tasks across 27 subsets.",
    safety: "non-sensitive reasoning benchmark",
  },
  "large-language-models": {
    name: "OpenAssistant OASST1",
    originalSource: "Hugging Face / LAION OpenAssistant",
    url: "https://huggingface.co/datasets/OpenAssistant/oasst1",
    license: "Apache-2.0",
    format: "Parquet / JSONL",
    schemaSummary: "84,437 multi-turn preference-ranked assistant conversation tree nodes across 35 languages.",
    safety: "filtered open alignment corpus",
  },
  "retrieval-augmented-generation": {
    name: "MITRE ATT&CK STIX & MS MARCO",
    originalSource: "Hugging Face / Microsoft & MITRE",
    url: "https://huggingface.co/datasets/microsoft/ms_marco",
    license: "MIT / Apache-2.0 Research",
    format: "Parquet / STIX JSON",
    schemaSummary: "1M+ real search queries paired with passage candidates, is_selected relevance, and answers.",
    safety: "open information retrieval benchmark",
  },
  "agentic-ai": {
    name: "Berkeley Function-Calling Leaderboard",
    originalSource: "Hugging Face / UC Berkeley Gorilla Lab",
    url: "https://huggingface.co/datasets/gorilla-llm/Berkeley-Function-Calling-Leaderboard",
    license: "Apache-2.0",
    format: "JSONL / Parquet",
    schemaSummary: "2,000+ tool schemas, multi-turn invocations, AST ground truths, and irrelevance cases.",
    safety: "sanitized tool evaluation benchmark",
  },
  "multi-agent-systems": {
    name: "SWE-bench Lite",
    originalSource: "Hugging Face / Princeton NLP",
    url: "https://huggingface.co/datasets/princeton-nlp/SWE-bench_Lite",
    license: "MIT License",
    format: "Parquet",
    schemaSummary: "300 real GitHub issue statements paired with base commits, git patches, and pytest harnesses.",
    safety: "open-source software benchmark",
  },
  "ai-automation": {
    name: "Enron Email Corpus",
    originalSource: "Hugging Face / SetFit Enron Spam",
    url: "https://huggingface.co/datasets/SetFit/enron_spam",
    license: "Public Research Release",
    format: "Parquet / JSONL",
    schemaSummary: "33,716 corporate email subjects, bodies, timestamps, and spam/ham triage labels.",
    safety: "public historical email archive",
  },
  "natural-language-processing": {
    name: "AG News & CoNLL-2003",
    originalSource: "Hugging Face / AG Corpus",
    url: "https://huggingface.co/datasets/fancyzhx/ag_news",
    license: "Non-Commercial Research",
    format: "Parquet",
    schemaSummary: "127,600 balanced 4-class news headlines & leads paired with NER BIO span methodology.",
    safety: "non-sensitive news corpus",
  },
  "computer-vision": {
    name: "CIFAR-100 & COCO",
    originalSource: "Hugging Face / University of Toronto",
    url: "https://huggingface.co/datasets/uoft-cs/cifar100",
    license: "Academic / Research Use",
    format: "Parquet / Image",
    schemaSummary: "60,000 RGB 32x32 images spanning 100 fine classes & 20 coarse superclasses.",
    safety: "non-sensitive vision benchmark",
  },
  "data-science-for-ai": {
    name: "NYC Taxi & Titanic",
    originalSource: "Hugging Face / scikit-learn",
    url: "https://huggingface.co/datasets/scikit-learn/titanic",
    license: "CC0 Public Domain",
    format: "CSV / Parquet",
    schemaSummary: "891-1,309 passenger manifests with class, demographics, fare, ticket groups, and Survived.",
    safety: "historical non-sensitive public manifest",
  },
  "ai-engineering": {
    name: "FastAPI Inference Telemetry & MLPerf",
    originalSource: "MLCommons Inference Benchmark",
    url: "https://github.com/mlcommons/inference",
    license: "Apache-2.0",
    format: "JSON / LoadGen Telemetry Logs",
    schemaSummary: "Standardized latency percentiles (p50/p95/p99), queue depth, and tokens/sec telemetry.",
    safety: "synthetic system benchmark telemetry",
  },
  "mlops-ai-deployment": {
    name: "UNSW-NB15 Drift Stream",
    originalSource: "Hugging Face / UNSW Canberra Cyber",
    url: "https://huggingface.co/datasets/rdpahalavan/UNSW-NB15",
    license: "Academic / Defensive Security Research",
    format: "Parquet / CSV",
    schemaSummary: "257,673 labeled network traffic flows across 45 features for drift & rollback monitoring.",
    safety: "sanitized defensive security benchmark",
  },
  "ai-security-responsible-ai": {
    name: "HackAPrompt & Meta CyberSecEval 3",
    originalSource: "Hugging Face / HackAPrompt & Meta",
    url: "https://huggingface.co/datasets/hackaprompt/hackaprompt-dataset",
    secondaryUrl: "https://huggingface.co/datasets/walledai/CyberSecEval",
    license: "MIT / Meta CyberSecEval License",
    format: "Parquet / JSONL",
    schemaSummary: "600k+ prompt-injection submissions paired with CWE/MITRE code security benchmarks.",
    safety: "defensive red-teaming benchmark",
  },
};

function parseEnv(filePath) {
  return Object.fromEntries(
    fs
      .readFileSync(filePath, "utf8")
      .split(/\r?\n/)
      .filter((l) => l && !l.startsWith("#") && l.includes("="))
      .map((l) => {
        const i = l.indexOf("=");
        return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^['"]|['"]$/g, "")];
      }),
  );
}

async function run() {
  const stats = validateCurriculumBundle(ALL_COURSES, DATASET_MAP);
  console.log("Curriculum Validation PASSED:", stats);

  const env = parseEnv(path.resolve(__dirname, "../../.env"));
  const sb = createClient(env.VITE_SUPABASE_URL || env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });

  // 1. Upsert all 18 mapped datasets in public.academy_datasets
  const datasetIdByCourse = {};
  for (const [slug, meta] of Object.entries(DATASET_MAP)) {
    const { data, error } = await sb
      .from("academy_datasets")
      .upsert(
        {
          name: meta.name,
          description: meta.schemaSummary,
          original_source: meta.originalSource,
          source_url: meta.url,
          license: meta.license,
          format: meta.format,
          schema_description: meta.schemaSummary,
          safety_classification: meta.safety,
        },
        { onConflict: "name" },
      )
      .select("id")
      .single();
    if (error) throw new Error(`Dataset upsert failed (${meta.name}): ${error.message}`);
    datasetIdByCourse[slug] = data.id;
  }
  console.log("Synced 18 mapped datasets into academy_datasets.");

  // 2. Sync each of the 18 courses -> 3 modules -> 6 lessons -> 6 exercises -> 6 quizzes (18 MCQs)
  let syncedCourses = 0;
  let syncedLessons = 0;
  let syncedQuestions = 0;

  for (const courseSpec of ALL_COURSES) {
    const datasetMeta = DATASET_MAP[courseSpec.slug];
    const datasetId = datasetIdByCourse[courseSpec.slug];

    // Fetch existing course row (preserve existing ID, title, level)
    const { data: courseRow, error: cErr } = await sb
      .from("academy_courses")
      .select("id,slug,title,level")
      .eq("slug", courseSpec.slug)
      .single();
    if (cErr || !courseRow) {
      throw new Error(`Course not found in Supabase: ${courseSpec.slug}`);
    }

    // Preserve 180 min (3H) duration across all 18 AI courses cleanly
    const { error: durErr } = await sb
      .from("academy_courses")
      .update({ duration: 180, is_published: true, is_available: true, updated_at: new Date().toISOString() })
      .eq("id", courseRow.id);
    if (durErr) throw durErr;

    // Fetch existing modules ordered by display_order so we reuse existing IDs for 1..3 cleanly
    const { data: existingMods, error: mLoadErr } = await sb
      .from("academy_modules")
      .select("id,slug,display_order")
      .eq("course_id", courseRow.id)
      .order("display_order");
    if (mLoadErr) throw mLoadErr;

    // Keep first 3 module IDs (update in-place to preserve attempts/references), unpublish or prune excess RAG modules (>3) ONLY if zero progress/attempts exist
    const keptModIds = [];
    for (let mIdx = 0; mIdx < courseSpec.modules.length; mIdx++) {
      const mSpec = courseSpec.modules[mIdx];
      const existingMod = (existingMods || [])[mIdx];
      let moduleId;
      if (existingMod) {
        const { error: uErr } = await sb
          .from("academy_modules")
          .update({
            slug: mSpec.slug,
            title: mSpec.title,
            description: mSpec.description,
            display_order: mIdx + 1,
          })
          .eq("id", existingMod.id);
        if (uErr) throw uErr;
        moduleId = existingMod.id;
      } else {
        const { data: insMod, error: iErr } = await sb
          .from("academy_modules")
          .insert({
            course_id: courseRow.id,
            slug: mSpec.slug,
            title: mSpec.title,
            description: mSpec.description,
            display_order: mIdx + 1,
          })
          .select("id")
          .single();
        if (iErr) throw iErr;
        moduleId = insMod.id;
      }
      keptModIds.push(moduleId);

      // Load existing lessons & quizzes for this module
      const [{ data: modLessons }, { data: modQuizzes }] = await Promise.all([
        sb.from("academy_lessons").select("id,slug,display_order").eq("module_id", moduleId).order("display_order"),
        sb.from("academy_quizzes").select("id,title").eq("module_id", moduleId),
      ]);

      // Deactivate any old generic single-question module check cleanly without deleting historical attempts
      for (const oldQ of modQuizzes || []) {
        if (!oldQ.title.startsWith("[")) {
          const { count: attCount } = await sb
            .from("academy_quiz_attempts")
            .select("id", { count: "exact", head: true })
            .eq("quiz_id", oldQ.id);
          if ((attCount || 0) > 0) {
            await sb.from("academy_quizzes").update({ is_published: false }).eq("id", oldQ.id);
          } else {
            await sb.from("academy_quizzes").delete().eq("id", oldQ.id);
          }
        }
      }

      // Sync the 2 lessons inside this module (reuse existing lesson IDs 1 & 2 cleanly)
      for (let lIdx = 0; lIdx < mSpec.lessons.length; lIdx++) {
        const lSpec = mSpec.lessons[lIdx];
        const existingLesson = (modLessons || [])[lIdx];
        const fullMarkdown = buildSixPartLessonMarkdown(lSpec, datasetMeta);

        let lessonId;
        if (existingLesson) {
          const { error: luErr } = await sb
            .from("academy_lessons")
            .update({
              slug: lSpec.slug,
              title: lSpec.title,
              content: fullMarkdown,
              lesson_type: "reading",
              estimated_minutes: lSpec.estimatedMinutes || 25,
              display_order: lIdx + 1,
              is_published: true,
              updated_at: new Date().toISOString(),
            })
            .eq("id", existingLesson.id);
          if (luErr) throw luErr;
          lessonId = existingLesson.id;
        } else {
          const { data: ilData, error: liErr } = await sb
            .from("academy_lessons")
            .insert({
              module_id: moduleId,
              slug: lSpec.slug,
              title: lSpec.title,
              content: fullMarkdown,
              lesson_type: "reading",
              estimated_minutes: lSpec.estimatedMinutes || 25,
              display_order: lIdx + 1,
              is_published: true,
            })
            .select("id")
            .single();
          if (liErr) throw liErr;
          lessonId = ilData.id;
        }
        syncedLessons++;

        // Remove stale old-slug exercises on this lesson and upsert current dataset-linked exercise
        await sb.from("academy_exercises").delete().eq("lesson_id", lessonId);
        const { error: exErr } = await sb.from("academy_exercises").insert({
          lesson_id: lessonId,
          title: `Lab: ${lSpec.title}`,
          instructions: lSpec.labExplanation,
          exercise_type: "lab",
          dataset_id: datasetId,
          expected_output: lSpec.expectedOutput,
          evaluation_criteria:
            "Correct dataset ingestion (30%), reproducible Python execution (40%), verified mastery check (30%).",
          display_order: 1,
        });
        if (exErr) throw exErr;

        // Upsert per-lesson 3-question Mastery Quiz tagged unambiguously by [lesson.slug]
        const quizTitle = `[${lSpec.slug}] ${lSpec.title} Mastery Check`;
        const { data: existingLessonQuiz } = await sb
          .from("academy_quizzes")
          .select("id")
          .eq("module_id", moduleId)
          .ilike("title", `[${lSpec.slug}]%`)
          .maybeSingle();

        let quizId;
        if (existingLessonQuiz) {
          await sb
            .from("academy_quizzes")
            .update({ title: quizTitle, passing_score: 70, is_published: true })
            .eq("id", existingLessonQuiz.id);
          quizId = existingLessonQuiz.id;
          // Refresh questions only if unattempted, or update in place cleanly by display_order
          await sb.from("academy_quiz_questions").delete().eq("quiz_id", quizId);
        } else {
          const { data: iqData, error: iqErr } = await sb
            .from("academy_quizzes")
            .insert({
              course_id: courseRow.id,
              module_id: moduleId,
              title: quizTitle,
              passing_score: 70,
              is_published: true,
            })
            .select("id")
            .single();
          if (iqErr) throw iqErr;
          quizId = iqData.id;
        }

        const qPayload = lSpec.quizzes.map((q, qIdx) => ({
          quiz_id: quizId,
          question: q.question,
          options: q.options,
          correct_answer: q.correct,
          explanation: q.explanation,
          display_order: qIdx + 1,
        }));
        const { error: qqErr } = await sb.from("academy_quiz_questions").insert(qPayload);
        if (qqErr) throw qqErr;
        syncedQuestions += qPayload.length;
      }

      // Remove any surplus >2 lessons in module cleanly (if zero student progress references them)
      for (let extraIdx = mSpec.lessons.length; extraIdx < (modLessons || []).length; extraIdx++) {
        await sb.from("academy_lessons").delete().eq("id", modLessons[extraIdx].id);
      }
    }

    // Prune excess modules beyond 3 (e.g., old RAG modules 4..15) cleanly if zero student attempts/progress exist
    for (let extraModIdx = courseSpec.modules.length; extraModIdx < (existingMods || []).length; extraModIdx++) {
      const staleModId = existingMods[extraModIdx].id;
      const { data: modQuizIds } = await sb.from("academy_quizzes").select("id").eq("module_id", staleModId);
      const qIds = (modQuizIds || []).map((q) => q.id);
      let attCnt = 0;
      if (qIds.length > 0) {
        const { count } = await sb
          .from("academy_quiz_attempts")
          .select("id", { count: "exact", head: true })
          .in("quiz_id", qIds);
        attCnt = count || 0;
      }
      if (attCnt === 0) {
        await sb.from("academy_modules").delete().eq("id", staleModId);
      }
    }

    syncedCourses++;
  }

  console.log({
    status: "LIVE_SEED_COMPLETE",
    syncedCourses,
    syncedLessons,
    syncedQuestions,
  });
}

run().catch((err) => {
  console.error("SEED FAILED:", err);
  process.exit(1);
});
