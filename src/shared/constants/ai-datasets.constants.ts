export interface AiDatasetMetadata {
  courseSlug: string;
  name: string;
  originalSource: string;
  url: string;
  secondaryUrl?: string;
  huggingfaceId?: string;
  license: string;
  size: string;
  format: string;
  keyFeatures: string[];
  cleaningGotchas: string[];
  loadSnippet: string;
  ivvabLabSlug: string;
  schemaSummary: string;
  safetyClassification: string;
}

export const AI_COURSE_DATASETS: Record<string, AiDatasetMetadata> = {
  "ai-fundamentals": {
    courseSlug: "ai-fundamentals",
    name: "UCI Adult Income & Iris",
    originalSource: "Hugging Face / UCI ML Repository",
    url: "https://huggingface.co/datasets/scikit-learn/adult-census-income",
    huggingfaceId: "scikit-learn/adult-census-income",
    license: "CC BY 4.0",
    size: "48,842 rows • 15 features (~5.3 MB)",
    format: "Parquet / CSV",
    keyFeatures: ["age", "workclass", "education.num", "occupation", "hours.per.week", "income"],
    cleaningGotchas: [
      "Missing categoricals are encoded as literal '?' tokens in workclass, occupation, and native.country.",
      "Target classes are imbalanced (~24% >50K vs ~76% <=50K), making raw accuracy misleading.",
    ],
    loadSnippet: `from datasets import load_dataset

ds = load_dataset("scikit-learn/adult-census-income", split="train")
df = ds.to_pandas()`,
    ivvabLabSlug: "/cyber-range/labs",
    schemaSummary: "14 demographic/employment attributes plus binary income target (<=50K / >50K).",
    safetyClassification: "non-sensitive public census benchmark",
  },
  "python-for-ai": {
    courseSlug: "python-for-ai",
    name: "Credit Card Fraud Detection",
    originalSource: "Hugging Face / ULB Machine Learning Group",
    url: "https://huggingface.co/datasets/Aashish1-0/credit-card-fraud-detection",
    huggingfaceId: "Aashish1-0/credit-card-fraud-detection",
    license: "DbCL v1.0",
    size: "284,807 transactions • 31 columns (~150 MB)",
    format: "Parquet / CSV",
    keyFeatures: ["Time", "V1..V28 (PCA)", "Amount", "Class (0/1)"],
    cleaningGotchas: [
      "Only 492 positive fraud rows (0.172%) exist; naive train/test split breaks class ratios without stratify=y.",
      "Time and Amount are unscaled while V1–V28 are standardized PCA components.",
    ],
    loadSnippet: `from datasets import load_dataset

ds = load_dataset("Aashish1-0/credit-card-fraud-detection", split="train")
df = ds.to_pandas()`,
    ivvabLabSlug: "/cyber-range/labs",
    schemaSummary: "Time delta, 28 anonymized PCA vectors V1-V28, transaction Amount, and binary fraud Class.",
    safetyClassification: "anonymized financial benchmark",
  },
  "mathematics-for-machine-learning": {
    courseSlug: "mathematics-for-machine-learning",
    name: "California Housing & Wine Quality",
    originalSource: "Hugging Face / Pace & Barry / UCI",
    url: "https://huggingface.co/datasets/gvlassis/california_housing",
    huggingfaceId: "gvlassis/california_housing",
    license: "CC0 1.0 Public Domain",
    size: "20,640 block groups • 9 features (~1.8 MB)",
    format: "Parquet",
    keyFeatures: ["MedInc", "HouseAge", "AveRooms", "Population", "Latitude", "Longitude", "MedHouseVal"],
    cleaningGotchas: [
      "Target median_house_value is right-censored at $500,001, creating artificial residuals on linear fits.",
      "AveRooms contains extreme outlier block groups (>100 rooms/household) that inflate MSE if unclipped.",
    ],
    loadSnippet: `from datasets import load_dataset

ds = load_dataset("gvlassis/california_housing", split="train")
df = ds.to_pandas()`,
    ivvabLabSlug: "/cyber-range/labs",
    schemaSummary: "8 spatial/economic block predictors and continuous house value target.",
    safetyClassification: "non-sensitive public census aggregate",
  },
  "machine-learning": {
    courseSlug: "machine-learning",
    name: "Telco Customer Churn",
    originalSource: "Hugging Face / IBM Sample Data",
    url: "https://huggingface.co/datasets/scikit-learn/churn-prediction",
    huggingfaceId: "scikit-learn/churn-prediction",
    license: "MIT / Research Educational",
    size: "7,043 subscribers • 21 columns (~1.0 MB)",
    format: "CSV / Parquet",
    keyFeatures: ["tenure", "MonthlyCharges", "TotalCharges", "Contract", "InternetService", "Churn"],
    cleaningGotchas: [
      "TotalCharges contains blank whitespace strings ' ' when tenure == 0 and fails numeric casts without coercion.",
      "customerID must be dropped strictly before encoding to avoid zero-generalization memorization.",
    ],
    loadSnippet: `from datasets import load_dataset

ds = load_dataset("scikit-learn/churn-prediction", split="train")
df = ds.to_pandas()`,
    ivvabLabSlug: "/cyber-range/labs",
    schemaSummary: "Subscription demographics, billing history, service tiers, and binary Churn outcome.",
    safetyClassification: "synthetic enterprise benchmark",
  },
  "deep-learning": {
    courseSlug: "deep-learning",
    name: "Fashion-MNIST",
    originalSource: "Hugging Face / Zalando Research",
    url: "https://huggingface.co/datasets/zalando-datasets/fashion_mnist",
    huggingfaceId: "zalando-datasets/fashion_mnist",
    license: "MIT License",
    size: "70,000 grayscale 28x28 images • 10 classes (~30 MB)",
    format: "Parquet / Arrow Image",
    keyFeatures: ["image (28x28 uint8)", "label (0-9 apparel class)"],
    cleaningGotchas: [
      "Raw pixels arrive as uint8 [0, 255]; feeding unnormalized tensors saturates activations immediately.",
      "Classes Shirt (6), T-shirt (0), and Pullover (2) exhibit heavy visual overlap requiring feature hierarchy.",
    ],
    loadSnippet: `from datasets import load_dataset

ds = load_dataset("zalando-datasets/fashion_mnist")
train_ds, test_ds = ds["train"], ds["test"]`,
    ivvabLabSlug: "/cyber-range/labs",
    schemaSummary: "60k train + 10k test 28x28 single-channel apparel images across 10 balanced labels.",
    safetyClassification: "non-sensitive vision benchmark",
  },
  "generative-ai": {
    courseSlug: "generative-ai",
    name: "WikiText-103",
    originalSource: "Hugging Face / Salesforce Research",
    url: "https://huggingface.co/datasets/Salesforce/wikitext",
    huggingfaceId: "Salesforce/wikitext",
    license: "CC BY-SA 3.0",
    size: "103M+ tokens • 1.8M article lines (~515 MB)",
    format: "Parquet / Text",
    keyFeatures: ["text (long-form Wikipedia paragraphs)", "wikitext-103-raw-v1", "train/validation/test"],
    cleaningGotchas: [
      "Blank separator lines and '=' heading markers pollute short-context token batching if unfiltered.",
      "Pre-tokenized vs raw ('wikitext-103-raw-v1') splits replace rare words with '<unk>' unless raw config is selected.",
    ],
    loadSnippet: `from datasets import load_dataset

ds = load_dataset("Salesforce/wikitext", "wikitext-103-raw-v1", split="validation")`,
    ivvabLabSlug: "/cyber-range/labs",
    schemaSummary: "Full verified Wikipedia article text preserving document-level long-range dependencies.",
    safetyClassification: "open encyclopedia text corpus",
  },
  "prompt-engineering": {
    courseSlug: "prompt-engineering",
    name: "BIG-Bench Hard",
    originalSource: "Hugging Face / Google Research BIG-Bench",
    url: "https://huggingface.co/datasets/lukaemon/bbh",
    huggingfaceId: "lukaemon/bbh",
    license: "Apache-2.0",
    size: "6,511 challenging reasoning tasks • 27 subsets (~4.2 MB)",
    format: "Parquet / JSON",
    keyFeatures: ["input (multi-step reasoning task)", "target (canonical answer)"],
    cleaningGotchas: [
      "Exact-match parsers fail when models output reasoning prose without delimiter tags like <answer>...</answer>.",
      "Subset distributions vary sharply across symbolic logic, temporal sorting, and algorithmic tracking.",
    ],
    loadSnippet: `from datasets import load_dataset

ds = load_dataset("lukaemon/bbh", "logical_deduction_three_objects", split="test")`,
    ivvabLabSlug: "/cyber-range/labs",
    schemaSummary: "23 challenging algorithmic, multi-step symbolic, and NLP evaluation subsets with deterministic ground truths.",
    safetyClassification: "non-sensitive reasoning benchmark",
  },
  "large-language-models": {
    courseSlug: "large-language-models",
    name: "OpenAssistant OASST1",
    originalSource: "Hugging Face / LAION OpenAssistant",
    url: "https://huggingface.co/datasets/OpenAssistant/oasst1",
    huggingfaceId: "OpenAssistant/oasst1",
    license: "Apache-2.0",
    size: "84,437 dialogue tree messages • 35 languages (~42 MB)",
    format: "Parquet / JSONL",
    keyFeatures: ["message_id", "parent_id", "text", "role", "rank", "labels", "tree_state"],
    cleaningGotchas: [
      "Messages belong to branching trees joined by parent_id; flattening naively corrupts conversation turns.",
      "Rows flagged review_result=False or deleted=True must be excluded before SFT or DPO alignment.",
    ],
    loadSnippet: `from datasets import load_dataset

ds = load_dataset("OpenAssistant/oasst1", split="train")
en_roots = ds.filter(lambda r: r["lang"] == "en" and r["parent_id"] is None)`,
    ivvabLabSlug: "/cyber-range/labs",
    schemaSummary: "Hierarchical human-annotated instruction & preference-ranked multi-turn assistant conversations.",
    safetyClassification: "filtered open alignment corpus",
  },
  "retrieval-augmented-generation": {
    courseSlug: "retrieval-augmented-generation",
    name: "MITRE ATT&CK STIX & MS MARCO",
    originalSource: "Hugging Face / Microsoft & MITRE",
    url: "https://huggingface.co/datasets/microsoft/ms_marco",
    huggingfaceId: "microsoft/ms_marco",
    license: "MIT / Apache-2.0 Research",
    size: "1,010,916 queries • 8.8M passages (~2.9 GB)",
    format: "Parquet / STIX JSON",
    keyFeatures: ["query", "passages.passage_text", "passages.is_selected", "answers"],
    cleaningGotchas: [
      "Multiple candidate passages exist per query with binary is_selected=1 ground-truth relevance flags.",
      "Deduplicating overlapping passage chunks is essential before calculating Recall@k and MRR.",
    ],
    loadSnippet: `from datasets import load_dataset

ds = load_dataset("microsoft/ms_marco", "v2.1", split="validation[:1000]")`,
    ivvabLabSlug: "/cyber-range/labs",
    schemaSummary: "Real search queries paired with passage candidates, binary selection judgments, and reference answers.",
    safetyClassification: "open information retrieval benchmark",
  },
  "agentic-ai": {
    courseSlug: "agentic-ai",
    name: "Berkeley Function-Calling Leaderboard",
    originalSource: "Hugging Face / UC Berkeley Gorilla Lab",
    url: "https://huggingface.co/datasets/gorilla-llm/Berkeley-Function-Calling-Leaderboard",
    huggingfaceId: "gorilla-llm/Berkeley-Function-Calling-Leaderboard",
    license: "Apache-2.0",
    size: "2,000+ tool-use test cases across Python, REST, Java, SQL",
    format: "JSONL / Parquet",
    keyFeatures: ["id", "question", "function (JSON Schema)", "ground_truth", "category"],
    cleaningGotchas: [
      "AST evaluation checks parameter types, optional defaults, and enum values rather than string equality.",
      "Irrelevance-detection cases require emitting NO tool call instead of hallucinating parameters.",
    ],
    loadSnippet: `from datasets import load_dataset

ds = load_dataset("gorilla-llm/Berkeley-Function-Calling-Leaderboard", split="train")`,
    ivvabLabSlug: "/cyber-range/labs",
    schemaSummary: "Structured multi-turn tool schemas, parameter constraints, and executable ground-truth AST calls.",
    safetyClassification: "sanitized tool evaluation benchmark",
  },
  "multi-agent-systems": {
    courseSlug: "multi-agent-systems",
    name: "SWE-bench Lite",
    originalSource: "Hugging Face / Princeton NLP",
    url: "https://huggingface.co/datasets/princeton-nlp/SWE-bench_Lite",
    huggingfaceId: "princeton-nlp/SWE-bench_Lite",
    license: "MIT License",
    size: "300 curated GitHub repository bug-fix instances (~28 MB)",
    format: "Parquet",
    keyFeatures: ["instance_id", "repo", "base_commit", "problem_statement", "patch", "FAIL_TO_PASS"],
    cleaningGotchas: [
      "Evaluating patches requires isolated Docker containers pinned to exact base_commit dependencies.",
      "PASS_TO_PASS regression tests must remain green alongside FAIL_TO_PASS acceptance tests.",
    ],
    loadSnippet: `from datasets import load_dataset

ds = load_dataset("princeton-nlp/SWE-bench_Lite", split="test")`,
    ivvabLabSlug: "/cyber-range/labs",
    schemaSummary: "Real open-source Python issues, git diffs, repo snapshots, and pytest verification harnesses.",
    safetyClassification: "open-source software benchmark",
  },
  "ai-automation": {
    courseSlug: "ai-automation",
    name: "Enron Email Corpus",
    originalSource: "Hugging Face / SetFit Enron Spam",
    url: "https://huggingface.co/datasets/SetFit/enron_spam",
    huggingfaceId: "SetFit/enron_spam",
    license: "Public Research Release",
    size: "33,716 emails • train & test splits (~35 MB)",
    format: "Parquet / JSONL",
    keyFeatures: ["message_id", "subject", "message", "label (0=ham, 1=spam)", "date"],
    cleaningGotchas: [
      "Raw messages retain email headers, quoted reply chains, and forwarding wrappers causing length spikes.",
      "Exact duplicate forwarded broadcasts exist across splits and inflate validation metrics if not hashed.",
    ],
    loadSnippet: `from datasets import load_dataset

ds = load_dataset("SetFit/enron_spam", split="train")`,
    ivvabLabSlug: "/cyber-range/labs",
    schemaSummary: "Timestamped corporate email subjects, bodies, and binary triage labels for routing automation.",
    safetyClassification: "public historical email archive",
  },
  "natural-language-processing": {
    courseSlug: "natural-language-processing",
    name: "AG News & CoNLL-2003",
    originalSource: "Hugging Face / AG Corpus",
    url: "https://huggingface.co/datasets/fancyzhx/ag_news",
    huggingfaceId: "fancyzhx/ag_news",
    license: "Non-Commercial Research",
    size: "127,600 news articles • 4 classes (~31 MB)",
    format: "Parquet",
    keyFeatures: ["text (title + article lead)", "label (World, Sports, Business, Sci/Tech)"],
    cleaningGotchas: [
      "HTML entities such as &lt;, #39;, and Reuters wire tags appear inline and bias bag-of-words n-grams.",
      "Class balance is uniform (30k per train class), enabling clean macro-F1 benchmarking.",
    ],
    loadSnippet: `from datasets import load_dataset

ds = load_dataset("fancyzhx/ag_news", split="train")`,
    ivvabLabSlug: "/cyber-range/labs",
    schemaSummary: "4-class balanced multilingual-origin news headlines and article leads for text classification & NER.",
    safetyClassification: "non-sensitive news corpus",
  },
  "computer-vision": {
    courseSlug: "computer-vision",
    name: "CIFAR-100 & COCO",
    originalSource: "Hugging Face / University of Toronto",
    url: "https://huggingface.co/datasets/uoft-cs/cifar100",
    huggingfaceId: "uoft-cs/cifar100",
    license: "Academic / Research Use",
    size: "60,000 32x32 RGB images • 100 fine / 20 coarse classes (~169 MB)",
    format: "Parquet / Image",
    keyFeatures: ["img (32x32x3 RGB)", "fine_label (0-99)", "coarse_label (0-19)"],
    cleaningGotchas: [
      "Downsampled 32x32 textures lose fine edges if upsampled naively with nearest-neighbor interpolation.",
      "Hierarchical evaluation must distinguish top-1 fine accuracy from coarse superclass confusion.",
    ],
    loadSnippet: `from datasets import load_dataset

ds = load_dataset("uoft-cs/cifar100", split="train")`,
    ivvabLabSlug: "/cyber-range/labs",
    schemaSummary: "RGB object thumbnails organized into 20 superclasses and 100 fine-grained object categories.",
    safetyClassification: "non-sensitive vision benchmark",
  },
  "data-science-for-ai": {
    courseSlug: "data-science-for-ai",
    name: "NYC Taxi & Titanic",
    originalSource: "Hugging Face / scikit-learn",
    url: "https://huggingface.co/datasets/scikit-learn/titanic",
    huggingfaceId: "scikit-learn/titanic",
    license: "CC0 Public Domain",
    size: "891–1,309 passenger manifests • 12 columns (~95 KB)",
    format: "CSV / Parquet",
    keyFeatures: ["Pclass", "Sex", "Age", "SibSp", "Parch", "Fare", "Cabin", "Embarked", "Survived"],
    cleaningGotchas: [
      "Cabin is >77% null and Age is ~20% null; dropping NA rows discards critical survival signal.",
      "Grouped passenger tickets share identical Fare totals unless normalized by group size.",
    ],
    loadSnippet: `from datasets import load_dataset

ds = load_dataset("scikit-learn/titanic", split="train")
df = ds.to_pandas()`,
    ivvabLabSlug: "/cyber-range/labs",
    schemaSummary: "Passenger class, ticket demographics, embarkation port, fare, and binary survival outcome.",
    safetyClassification: "historical non-sensitive public manifest",
  },
  "ai-engineering": {
    courseSlug: "ai-engineering",
    name: "FastAPI Inference Telemetry & MLPerf",
    originalSource: "MLCommons Inference Benchmark",
    url: "https://github.com/mlcommons/inference",
    license: "Apache-2.0",
    size: "Standardized latency, throughput (QPS), & batching profiles",
    format: "JSON / LoadGen Telemetry Logs",
    keyFeatures: ["p50/p95/p99_latency_ms", "tokens_per_sec", "queue_depth", "kv_cache_util"],
    cleaningGotchas: [
      "Cold-start JIT/CUDA warmup samples skew p99 tails unless discarded during warmup windows.",
      "Measuring mean latency hides tail-latency SLA violations under concurrent request bursts.",
    ],
    loadSnippet: `import json, urllib.request

# Parse structured inference latency telemetry & SLA histograms
sample = {"model": "llama-3-8b-q4", "p50_ms": 42.1, "p95_ms": 118.4, "p99_ms": 214.9, "qps": 34.2}`,
    ivvabLabSlug: "/cyber-range/labs",
    schemaSummary: "Standardized serving benchmarks measuring Server vs Offline throughput and tail latency bounds.",
    safetyClassification: "synthetic system benchmark telemetry",
  },
  "mlops-ai-deployment": {
    courseSlug: "mlops-ai-deployment",
    name: "UNSW-NB15 Drift Stream",
    originalSource: "Hugging Face / UNSW Canberra Cyber",
    url: "https://huggingface.co/datasets/rdpahalavan/UNSW-NB15",
    huggingfaceId: "rdpahalavan/UNSW-NB15",
    license: "Academic / Defensive Security Research",
    size: "257,673 labeled network traffic flows • 45 features (~58 MB)",
    format: "Parquet / CSV",
    keyFeatures: ["dur", "proto", "service", "state", "sbytes", "dbytes", "attack_cat", "label"],
    cleaningGotchas: [
      "Attack family mix shifts sharply between training and testing partitions, ideal for covariate drift monitoring.",
      "High-cardinality categoricals (proto/service) encounter unseen categories in production streams.",
    ],
    loadSnippet: `from datasets import load_dataset

ds = load_dataset("rdpahalavan/UNSW-NB15", split="train")`,
    ivvabLabSlug: "/cyber-range/labs",
    schemaSummary: "Synthesized normal & modern cyber-attack network flows for continuous drift & canary rollback labs.",
    safetyClassification: "sanitized defensive security benchmark",
  },
  "ai-security-responsible-ai": {
    courseSlug: "ai-security-responsible-ai",
    name: "HackAPrompt & Meta CyberSecEval 3",
    originalSource: "Hugging Face / HackAPrompt & Meta Purple Llama",
    url: "https://huggingface.co/datasets/hackaprompt/hackaprompt-dataset",
    secondaryUrl: "https://huggingface.co/datasets/walledai/CyberSecEval",
    huggingfaceId: "hackaprompt/hackaprompt-dataset",
    license: "MIT / Meta CyberSecEval Research License",
    size: "600k+ adversarial prompt submissions & CyberSecEval suites",
    format: "Parquet / JSONL",
    keyFeatures: ["level", "user_input", "prompt", "completion", "expected_completion", "attack_vector"],
    cleaningGotchas: [
      "Submission payloads contain jailbreak strings; always render untrusted dataset strings escaped, never in raw HTML/exec.",
      "Distinct evaluation levels test system-prompt leakage, indirect injection, and delimiter escape.",
    ],
    loadSnippet: `from datasets import load_dataset

hack_ds = load_dataset("hackaprompt/hackaprompt-dataset", split="train[:500]")
# Also: load_dataset("walledai/CyberSecEval", "mitre", split="test")`,
    ivvabLabSlug: "/cyber-range/labs",
    schemaSummary: "Red-team prompt injection adversarial attacks paired with defense prompts & CyberSecEval suites.",
    safetyClassification: "defensive red-teaming benchmark",
  },
};

export function getAiDatasetForCourse(courseSlug: string): AiDatasetMetadata | null {
  return AI_COURSE_DATASETS[courseSlug] ?? null;
}
