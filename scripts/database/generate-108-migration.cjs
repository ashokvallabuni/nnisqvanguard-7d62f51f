const fs = require("fs");
const path = require("path");
const { buildSixPartLessonMarkdown } = require("./curriculum/format-lesson.cjs");
const batch1 = require("./curriculum/batch1.cjs");
const batch2 = require("./curriculum/batch2.cjs");
const batch3 = require("./curriculum/batch3.cjs");
const ALL_COURSES = [...batch1, ...batch2, ...batch3];

const DATASET_MAP = {
  "ai-fundamentals": { name: "UCI Adult Income & Iris", originalSource: "Hugging Face / UCI ML Repository", url: "https://huggingface.co/datasets/scikit-learn/adult-census-income", license: "CC BY 4.0", format: "Parquet / CSV", schemaSummary: "48,842 rows x 15 demographic & work attributes predicting >50K income.", safety: "non-sensitive public census benchmark" },
  "python-for-ai": { name: "Credit Card Fraud Detection", originalSource: "Hugging Face / ULB ML Group", url: "https://huggingface.co/datasets/Aashish1-0/credit-card-fraud-detection", license: "DbCL v1.0", format: "Parquet / CSV", schemaSummary: "284,807 transactions with Time, PCA vectors V1-V28, Amount, and Class.", safety: "anonymized financial benchmark" },
  "mathematics-for-machine-learning": { name: "California Housing & Wine Quality", originalSource: "Hugging Face / Pace & Barry / UCI", url: "https://huggingface.co/datasets/gvlassis/california_housing", license: "CC0 1.0 Public Domain", format: "Parquet", schemaSummary: "20,640 block-group rows with 8 spatial/economic predictors and MedHouseVal.", safety: "non-sensitive public census aggregate" },
  "machine-learning": { name: "Telco Customer Churn", originalSource: "Hugging Face / IBM Sample Data", url: "https://huggingface.co/datasets/scikit-learn/churn-prediction", license: "MIT / Research Educational", format: "CSV / Parquet", schemaSummary: "7,043 telecom subscribers with contract, billing, service tiers, and Churn.", safety: "synthetic enterprise benchmark" },
  "deep-learning": { name: "Fashion-MNIST", originalSource: "Hugging Face / Zalando Research", url: "https://huggingface.co/datasets/zalando-datasets/fashion_mnist", license: "MIT License", format: "Parquet / Arrow Image", schemaSummary: "70,000 grayscale 28x28 apparel images across 10 balanced clothing categories.", safety: "non-sensitive vision benchmark" },
  "generative-ai": { name: "WikiText-103", originalSource: "Hugging Face / Salesforce Research", url: "https://huggingface.co/datasets/Salesforce/wikitext", license: "CC BY-SA 3.0", format: "Parquet / Text", schemaSummary: "103M+ tokens from verified Wikipedia articles preserving long-context flow.", safety: "open encyclopedia text corpus" },
  "prompt-engineering": { name: "BIG-Bench Hard", originalSource: "Hugging Face / Google Research BIG-Bench", url: "https://huggingface.co/datasets/lukaemon/bbh", license: "Apache-2.0", format: "Parquet / JSON", schemaSummary: "6,511 multi-step symbolic, logical, and algorithmic reasoning tasks across 27 subsets.", safety: "non-sensitive reasoning benchmark" },
  "large-language-models": { name: "OpenAssistant OASST1", originalSource: "Hugging Face / LAION OpenAssistant", url: "https://huggingface.co/datasets/OpenAssistant/oasst1", license: "Apache-2.0", format: "Parquet / JSONL", schemaSummary: "84,437 multi-turn preference-ranked assistant conversation tree nodes across 35 languages.", safety: "filtered open alignment corpus" },
  "retrieval-augmented-generation": { name: "MITRE ATT&CK STIX & MS MARCO", originalSource: "Hugging Face / Microsoft & MITRE", url: "https://huggingface.co/datasets/microsoft/ms_marco", license: "MIT / Apache-2.0 Research", format: "Parquet / STIX JSON", schemaSummary: "1M+ real search queries paired with passage candidates, is_selected relevance, and answers.", safety: "open information retrieval benchmark" },
  "agentic-ai": { name: "Berkeley Function-Calling Leaderboard", originalSource: "Hugging Face / UC Berkeley Gorilla Lab", url: "https://huggingface.co/datasets/gorilla-llm/Berkeley-Function-Calling-Leaderboard", license: "Apache-2.0", format: "JSONL / Parquet", schemaSummary: "2,000+ tool schemas, multi-turn invocations, AST ground truths, and irrelevance cases.", safety: "sanitized tool evaluation benchmark" },
  "multi-agent-systems": { name: "SWE-bench Lite", originalSource: "Hugging Face / Princeton NLP", url: "https://huggingface.co/datasets/princeton-nlp/SWE-bench_Lite", license: "MIT License", format: "Parquet", schemaSummary: "300 real GitHub issue statements paired with base commits, git patches, and pytest harnesses.", safety: "open-source software benchmark" },
  "ai-automation": { name: "Enron Email Corpus", originalSource: "Hugging Face / SetFit Enron Spam", url: "https://huggingface.co/datasets/SetFit/enron_spam", license: "Public Research Release", format: "Parquet / JSONL", schemaSummary: "33,716 corporate email subjects, bodies, timestamps, and spam/ham triage labels.", safety: "public historical email archive" },
  "natural-language-processing": { name: "AG News & CoNLL-2003", originalSource: "Hugging Face / AG Corpus", url: "https://huggingface.co/datasets/fancyzhx/ag_news", license: "Non-Commercial Research", format: "Parquet", schemaSummary: "127,600 balanced 4-class news headlines & leads paired with NER BIO span methodology.", safety: "non-sensitive news corpus" },
  "computer-vision": { name: "CIFAR-100 & COCO", originalSource: "Hugging Face / University of Toronto", url: "https://huggingface.co/datasets/uoft-cs/cifar100", license: "Academic / Research Use", format: "Parquet / Image", schemaSummary: "60,000 RGB 32x32 images spanning 100 fine classes & 20 coarse superclasses.", safety: "non-sensitive vision benchmark" },
  "data-science-for-ai": { name: "NYC Taxi & Titanic", originalSource: "Hugging Face / scikit-learn", url: "https://huggingface.co/datasets/scikit-learn/titanic", license: "CC0 Public Domain", format: "CSV / Parquet", schemaSummary: "891-1,309 passenger manifests with class, demographics, fare, ticket groups, and Survived.", safety: "historical non-sensitive public manifest" },
  "ai-engineering": { name: "FastAPI Inference Telemetry & MLPerf", originalSource: "MLCommons Inference Benchmark", url: "https://github.com/mlcommons/inference", license: "Apache-2.0", format: "JSON / LoadGen Telemetry Logs", schemaSummary: "Standardized latency percentiles (p50/p95/p99), queue depth, and tokens/sec telemetry.", safety: "synthetic system benchmark telemetry" },
  "mlops-ai-deployment": { name: "UNSW-NB15 Drift Stream", originalSource: "Hugging Face / UNSW Canberra Cyber", url: "https://huggingface.co/datasets/rdpahalavan/UNSW-NB15", license: "Academic / Defensive Security Research", format: "Parquet / CSV", schemaSummary: "257,673 labeled network traffic flows across 45 features for drift & rollback monitoring.", safety: "sanitized defensive security benchmark" },
  "ai-security-responsible-ai": { name: "HackAPrompt & Meta CyberSecEval 3", originalSource: "Hugging Face / HackAPrompt & Meta", url: "https://huggingface.co/datasets/hackaprompt/hackaprompt-dataset", secondaryUrl: "https://huggingface.co/datasets/walledai/CyberSecEval", license: "MIT / Meta CyberSecEval License", format: "Parquet / JSONL", schemaSummary: "600k+ prompt-injection submissions paired with CWE/MITRE code security benchmarks.", safety: "defensive red-teaming benchmark" },
};

function sqlStr(val) {
  if (val === null || val === undefined) return "NULL";
  return "'" + String(val).replace(/'/g, "''") + "'";
}

const payload = ALL_COURSES.map((c) => {
  const dsMeta = DATASET_MAP[c.slug];
  return {
    slug: c.slug,
    dataset: dsMeta,
    modules: c.modules.map((m, mIdx) => ({
      slug: m.slug,
      title: m.title,
      description: m.description,
      display_order: mIdx + 1,
      lessons: m.lessons.map((l, lIdx) => ({
        slug: l.slug,
        title: l.title,
        content: buildSixPartLessonMarkdown(l, dsMeta),
        estimated_minutes: l.estimatedMinutes || 25,
        display_order: lIdx + 1,
        dataset_meta: {
          name: dsMeta.name,
          url: dsMeta.url,
          secondary_url: dsMeta.secondaryUrl || null,
          license: dsMeta.license,
          format: dsMeta.format,
          focus_columns: l.focusColumns,
          gotcha: l.gotcha,
        },
        lab_explanation: l.labExplanation,
        expected_output: l.expectedOutput,
        quizzes: l.quizzes,
      })),
    })),
  };
});

const sql = `-- Additive idempotent upgrade for all 18 AI Academy courses x 6 lessons (108 unique lessons, 324 MCQs).
-- Preserves all cybersecurity courses, historical attempts, and existing RLS policies.

ALTER TABLE public.academy_lessons
  ADD COLUMN IF NOT EXISTS dataset_meta jsonb,
  ADD COLUMN IF NOT EXISTS quiz_questions jsonb;

ALTER TABLE public.academy_quizzes
  ADD COLUMN IF NOT EXISTS lesson_id uuid REFERENCES public.academy_lessons(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_academy_quizzes_lesson_id ON public.academy_quizzes(lesson_id);

DO $$
DECLARE
  v_payload jsonb := ${sqlStr(JSON.stringify(payload))}::jsonb;
  c_rec jsonb;
  m_rec jsonb;
  l_rec jsonb;
  q_rec jsonb;
  v_course_id uuid;
  v_dataset_id uuid;
  v_mod_id uuid;
  v_lesson_id uuid;
  v_quiz_id uuid;
  v_mod_ids uuid[];
  v_q_idx integer;
BEGIN
  FOR c_rec IN SELECT * FROM jsonb_array_elements(v_payload) LOOP
    SELECT id INTO v_course_id FROM public.academy_courses WHERE slug = c_rec->>'slug';
    IF v_course_id IS NULL THEN CONTINUE; END IF;

    UPDATE public.academy_courses
      SET duration = 180, is_published = true, is_available = true, updated_at = now()
      WHERE id = v_course_id;

    INSERT INTO public.academy_datasets(name, description, original_source, source_url, license, format, schema_description, safety_classification)
    VALUES (
      c_rec->'dataset'->>'name',
      c_rec->'dataset'->>'schemaSummary',
      c_rec->'dataset'->>'originalSource',
      c_rec->'dataset'->>'url',
      c_rec->'dataset'->>'license',
      c_rec->'dataset'->>'format',
      c_rec->'dataset'->>'schemaSummary',
      c_rec->'dataset'->>'safety'
    )
    ON CONFLICT (name) DO UPDATE SET
      source_url = EXCLUDED.source_url,
      license = EXCLUDED.license,
      format = EXCLUDED.format,
      schema_description = EXCLUDED.schema_description,
      last_validated_on = current_date
    RETURNING id INTO v_dataset_id;

    SELECT array_agg(id ORDER BY display_order) INTO v_mod_ids
      FROM public.academy_modules WHERE course_id = v_course_id;

    FOR m_rec IN SELECT * FROM jsonb_array_elements(c_rec->'modules') LOOP
      IF array_length(v_mod_ids, 1) >= (m_rec->>'display_order')::int THEN
        v_mod_id := v_mod_ids[(m_rec->>'display_order')::int];
        UPDATE public.academy_modules
          SET slug = m_rec->>'slug', title = m_rec->>'title', description = m_rec->>'description', display_order = (m_rec->>'display_order')::int
          WHERE id = v_mod_id;
      ELSE
        INSERT INTO public.academy_modules(course_id, slug, title, description, display_order)
        VALUES (v_course_id, m_rec->>'slug', m_rec->>'title', m_rec->>'description', (m_rec->>'display_order')::int)
        ON CONFLICT (course_id, slug) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description
        RETURNING id INTO v_mod_id;
      END IF;

      -- Deactivate legacy non-lesson checks while retaining attempt history
      UPDATE public.academy_quizzes SET is_published = false
        WHERE module_id = v_mod_id AND title NOT LIKE '[%';

      FOR l_rec IN SELECT * FROM jsonb_array_elements(m_rec->'lessons') LOOP
        INSERT INTO public.academy_lessons(module_id, slug, title, content, lesson_type, estimated_minutes, display_order, is_published, dataset_meta, quiz_questions)
        VALUES (
          v_mod_id,
          l_rec->>'slug',
          l_rec->>'title',
          l_rec->>'content',
          'reading',
          (l_rec->>'estimated_minutes')::int,
          (l_rec->>'display_order')::int,
          true,
          l_rec->'dataset_meta',
          (SELECT jsonb_agg(jsonb_build_object('question', q->>'question', 'options', q->'options')) FROM jsonb_array_elements(l_rec->'quizzes') q)
        )
        ON CONFLICT (module_id, slug) DO UPDATE SET
          title = EXCLUDED.title,
          content = EXCLUDED.content,
          estimated_minutes = EXCLUDED.estimated_minutes,
          display_order = EXCLUDED.display_order,
          is_published = true,
          dataset_meta = EXCLUDED.dataset_meta,
          quiz_questions = EXCLUDED.quiz_questions,
          updated_at = now()
        RETURNING id INTO v_lesson_id;

        DELETE FROM public.academy_exercises WHERE lesson_id = v_lesson_id;
        INSERT INTO public.academy_exercises(lesson_id, title, instructions, exercise_type, dataset_id, expected_output, evaluation_criteria, display_order)
        VALUES (
          v_lesson_id,
          'Lab: ' || (l_rec->>'title'),
          l_rec->>'lab_explanation',
          'lab',
          v_dataset_id,
          l_rec->>'expected_output',
          'Correct dataset ingestion (30%), reproducible Python execution (40%), verified mastery check (30%).',
          1
        );

        INSERT INTO public.academy_quizzes(course_id, module_id, lesson_id, title, passing_score, is_published)
        VALUES (v_course_id, v_mod_id, v_lesson_id, '[' || (l_rec->>'slug') || '] ' || (l_rec->>'title') || ' Mastery Check', 70, true)
        ON CONFLICT (module_id, title) DO UPDATE SET
          lesson_id = EXCLUDED.lesson_id,
          passing_score = 70,
          is_published = true
        RETURNING id INTO v_quiz_id;

        DELETE FROM public.academy_quiz_questions WHERE quiz_id = v_quiz_id;
        v_q_idx := 0;
        FOR q_rec IN SELECT * FROM jsonb_array_elements(l_rec->'quizzes') LOOP
          v_q_idx := v_q_idx + 1;
          INSERT INTO public.academy_quiz_questions(quiz_id, question, options, correct_answer, explanation, display_order)
          VALUES (v_quiz_id, q_rec->>'question', q_rec->'options', (q_rec->>'correct')::int, q_rec->>'explanation', v_q_idx);
        END LOOP;
      END LOOP;
    END LOOP;
  END LOOP;
END $$;
`;

const outPath = path.resolve(__dirname, "../../supabase/migrations/20261212000000_academy_108_lessons_upgrade.sql");
fs.writeFileSync(outPath, sql, "utf8");
console.log("Generated idempotent migration:", outPath, `(${(Buffer.byteLength(sql) / 1024).toFixed(1)} KB)`);
