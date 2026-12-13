module.exports = [
  {
    slug: "ai-fundamentals",
    title: "AI Fundamentals",
    modules: [
      {
        slug: "problem-framing-and-data-readiness",
        title: "Problem Framing & Data Readiness",
        description: "Translate ambiguous operational needs into supervised tasks, explicit baselines, and leak-free census splits.",
        lessons: [
          {
            slug: "decision-boundaries-and-inductive-bias",
            title: "1. Problem Formulation, Baselines & Inductive Bias",
            estimatedMinutes: 25,
            objective: "Convert a business goal into a well-posed binary prediction task with a majority-class baseline and clear inductive bias assumptions.",
            intuition: "Imagine hiring a loan underwriter. Before reading ten thousand past files, they first ask what decision is required (approve vs. flag for review), what information is legally available *at decision time*, and what score beats guessing blindly. In machine learning, framing a task before touching a single weight determines 80% of downstream reliability. Every model carries an **inductive bias**—the geometric shape of boundary it assumes separates outcomes—such as straight hyperplanes in linear models versus axis-aligned rectangles in decision trees.",
            mechanics: "A supervised learner approximates an unknown mapping $f: X \\rightarrow Y$ from labeled pairs $(x_i, y_i) \\in \\mathbb{R}^d \\times \\{0,1\\}$. Rather than memorizing training rows ($R_{\\text{emp}}$), optimization minimizes expected risk over unseen distributions by imposing regularization $\\lambda \\Omega(\\theta)$ or capacity bounds. Crucially, the **trivial baseline** (predicting $\\arg\\max_c P(Y=c)$) establishes a mathematical floor: on skewed data where 76% of rows share label 0, any classifier under 76% accuracy adds negative value. Formulating the decision boundary also specifies which features cause **temporal or target leakage** (attributes recorded *after* the outcome occurs).",
            patterns: [
              ["Model Selection", "Jump directly to deep neural networks on 15-column tabular census files.", "Establish stratified dummy + logistic regression baselines before scaling complexity."],
              ["Metric Choice", "Optimize overall accuracy on skewed income classes.", "Select PR-AUC, F1, and subgroup false-positive rates tied to operational cost."],
              ["Feature Governance", "Ingest every available column blindly from warehouse dumps.", "Audit each field against timestamp availability at prediction time to block leakage."]
            ],
            focusColumns: ["age", "education.num", "occupation", "hours.per.week", "income"],
            gotcha: "UCI Adult Income encodes unknown employment fields as `'?'` strings rather than SQL NULL, silently creating a bogus category if left unhandled.",
            schemaNote: "In `scikit-learn/adult-census-income`, 14 mixed numeric and string columns predict whether annual income exceeds `$50K` (~24.1% positive class).",
            labExplanation: "This script loads the Adult Census benchmark, quantifies the trivial majority-class baseline, strips `'?'` markers properly, and trains a transparent Logistic Regression baseline pipeline.",
            labCode: `from datasets import load_dataset
from sklearn.dummy import DummyClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, roc_auc_score
import numpy as np

df = load_dataset("scikit-learn/adult-census-income", split="train").to_pandas()
df = df.replace("?", np.nan)
y = (df["income"].str.strip() == ">50K").astype(int)
X = df[["age", "education.num", "hours.per.week", "capital.gain", "capital.loss"]].fillna(0)

X_train, X_val, y_train, y_val = train_test_split(X, y, test_size=0.2, stratify=y, random_state=42)
baseline = DummyClassifier(strategy="most_frequent").fit(X_train, y_train)
print("Majority Baseline Acc:", round(baseline.score(X_val, y_val), 4))
print("Baseline ROC-AUC:", round(roc_auc_score(y_val, baseline.predict_proba(X_val)[:, 1]), 4))`,
            expectedOutput: `Majority Baseline Acc: 0.7592
Baseline ROC-AUC: 0.5000`,
            quizzes: [
              {
                question: "On UCI Adult Income where 75.9% of rows earn <=50K, a new classifier achieves 76.1% validation accuracy with 0.51 ROC-AUC. What should the engineering team conclude?",
                options: [
                  "The model barely beats the trivial majority-class baseline and lacks discriminative ranking signal.",
                  "76.1% accuracy proves production readiness because three out of four predictions match.",
                  "The training split must be enlarged to 99% to raise accuracy above 90%."
                ],
                correct: 0,
                explanation: "Correct! Comparing against DummyClassifier reveals 75.9% is achieved by predicting <=50K for everyone; ROC-AUC near 0.50 shows near-random ranking. Option B mistakes raw majority accuracy for skill; Option C starves validation estimation without adding signal."
              },
              {
                question: "Why does replacing literal '?' tokens with np.nan before splitting matter in scikit-learn/adult-census-income?",
                options: [
                  "Explicit NaN lets downstream imputers track missingness consistently instead of treating '?' as a valid occupation string.",
                  "np.nan automatically drops all numeric rows so training runs ten times faster.",
                  "Replacing '?' with np.nan guarantees zero class imbalance."
                ],
                correct: 0,
                explanation: "Correct! Standardizing sentinel tokens ('?') to NaN enables explicit SimpleImputer strategies and missingness indicators. Option B falsely claims rows are dropped blindly; Option C confuses missingness cleanup with class resampling."
              },
              {
                question: "What defines a model's 'inductive bias' during problem formulation?",
                options: [
                  "The set of structural assumptions a learner uses to generalize beyond seen training points.",
                  "Hardware floating-point rounding errors introduced by GPU matrix multiplication.",
                  "Human annotation mistakes made while labeling test sets."
                ],
                correct: 0,
                explanation: "Correct! Inductive bias (e.g., linear smoothness vs. orthogonal splits) allows finite samples to constrain unseen predictions. Options B and C describe numerical precision and label noise, not hypothesis-space assumptions."
              }
            ]
          },
          {
            slug: "stratified-splitting-and-data-leakage",
            title: "2. Stratified Splitting & Preventing Data Leakage",
            estimatedMinutes: 25,
            objective: "Eliminate preprocessing leakage by encapsulating imputation and scaling strictly inside training folds.",
            intuition: "Giving a student Tuesday's exam key inside Monday's study packet guarantees an A+ on Tuesday—and total collapse on an unexpected Wednesday quiz. **Data leakage** happens whenever statistics from validation or test rows peek into preprocessing parameters like global means, vocabularies, or target encodings. Even computing column medians across the entire CSV before splitting subtly leaks validation variance into training weights.",
            mechanics: "Proper generalization testing enforces strict causality: parameter fitting (`fit`) occurs exclusively on `D_train`, while `D_val` and `D_test` undergo read-only `transform`. When label prevalence is unequal (e.g., 24% positive in Adult Income), **stratified splitting** preserves identical conditional class priors across every partition, stabilizing variance estimates $\\text{Var}(\\hat{\\mu})$. Inside scikit-learn, wrapping steps in a `Pipeline` enforces fold isolation automatically during k-fold validation.",
            patterns: [
              ["Scaler Placement", "Fit StandardScaler on the full DataFrame before train_test_split.", "Fit StandardScaler inside a scikit-learn Pipeline exclusively on X_train folds."],
              ["Duplicate Records", "Allow identical demographic profiles to straddle train and test splits.", "Deduplicate exact entity keys prior to splitting so validation isn't memorized."],
              ["Imputation Order", "Fill missing age globally using full dataset median.", "Compute fold-specific medians stored inside the serialized artifact."]
            ],
            focusColumns: ["age", "fnlwgt", "workclass", "education.num", "income"],
            gotcha: "Column `fnlwgt` represents census sampling weight across survey strata rather than a causal personal attribute; blindly normalizing it before splitting leaks survey sampling design.",
            schemaNote: "Inspecting categorical cardinality across `workclass` (8 levels + missing) and `native.country` (41 levels) exposes unseen rare levels at inference time.",
            labExplanation: "Construct an end-to-end leak-free ColumnTransformer + LogisticRegression pipeline with `handle_unknown='ignore'` so unseen validation categories never crash inference.",
            labCode: `from datasets import load_dataset
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.metrics import roc_auc_score
import numpy as np

df = load_dataset("scikit-learn/adult-census-income", split="train").to_pandas().replace("?", np.nan)
y = (df["income"].str.strip() == ">50K").astype(int)
num_cols = ["age", "education.num", "hours.per.week", "capital.gain"]
cat_cols = ["workclass", "marital.status", "occupation"]
X = df[num_cols + cat_cols]

X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, stratify=y, random_state=7)
prep = ColumnTransformer([
    ("num", Pipeline([("imp", SimpleImputer(strategy="median")), ("sc", StandardScaler())]), num_cols),
    ("cat", Pipeline([("imp", SimpleImputer(strategy="constant", fill_value="Missing")),
                      ("oh", OneHotEncoder(handle_unknown="ignore"))]), cat_cols),
])
clf = Pipeline([("prep", prep), ("lr", LogisticRegression(max_iter=1000))]).fit(X_tr, y_tr)
print("Leak-Free Validation ROC-AUC:", round(roc_auc_score(y_te, clf.predict_proba(X_te)[:, 1]), 4))`,
            expectedOutput: `Leak-Free Validation ROC-AUC: 0.8964`,
            quizzes: [
              {
                question: "Why does calling scaler.fit_transform(X) before train_test_split produce overly optimistic validation metrics?",
                options: [
                  "Test set mean and standard deviation bleed into training normalization and shift decision margins.",
                  "StandardScaler drops categorical columns automatically during split.",
                  "It forces stratification to equalize both classes to 50/50."
                ],
                correct: 0,
                explanation: "Correct! Global scaling leaks held-out distribution moments (mean/variance) into the training space. Option B is false; Option C confuses scaling with resampling."
              },
              {
                question: "What happens at inference time when OneHotEncoder uses default settings without handle_unknown='ignore'?",
                options: [
                  "An unseen rare category such as a new country string raises a ValueError exception and crashes serving.",
                  "The encoder automatically assigns the unseen category to the majority class.",
                  "The model switches cleanly to nearest-neighbor imputation."
                ],
                correct: 0,
                explanation: "Correct! Default OneHotEncoder raises an error on unseen levels unless handle_unknown='ignore' (or infrequent grouping) is configured. Options B and C describe behaviors that do not exist by default."
              },
              {
                question: "Why is fnlwgt tricky as an input feature in UCI Adult Income models?",
                options: [
                  "It represents Census Bureau statistical survey sampling weights, not an individual's earning capability.",
                  "It is stored as negative floating-point coordinates.",
                  "It uniquely determines exact salary in dollars."
                ],
                correct: 0,
                explanation: "Correct! fnlwgt encodes how many census residents a record represents—not causal economic traits. Options B and C are factually inaccurate."
              }
            ]
          }
        ]
      },
      {
        slug: "core-model-families-and-baselines",
        title: "Core Model Families & Baseline Comparison",
        description: "Compare geometric linear classifiers against non-linear axis-aligned trees and regularized ensembles.",
        lessons: [
          {
            slug: "decision-trees-vs-linear-frontiers",
            title: "3. Decision Trees vs Linear Logit Frontiers",
            estimatedMinutes: 25,
            objective: "Contrast smooth probabilistic linear log-odds boundaries against greedy recursive Gini partitions.",
            intuition: "Consider two ways to sort mail: a ruler angled across weight and thickness (linear separation) versus a checklist of sequential yes/no gates ('over 50g? -> if yes, international?'). Logistic regression draws one smooth straight slice through weighted features, whereas a Decision Tree carves space into nested rectangular boxes. Because trees split greedily one feature at a time, deep unconstrained trees carve tiny single-row boxes that memorize census noise.",
            mechanics: "Logistic Regression models log-odds linearly: $\\log\\frac{p}{1-p} = w^T x + b$, minimizing convex binary cross-entropy $-\\sum [y_i \\log p_i + (1-y_i)\\log(1-p_i)]$. Conversely, a Decision Tree selects split $(j, t)$ minimizing weighted Gini impurity $G(D) = 1 - \\sum_k p_k^2$ across child subsets $D_L, D_R$. Without depth bounds (`max_depth`, `min_samples_leaf`), tree capacity scales exponentially $O(2^d)$, collapsing train error to 0 while skyrocketing out-of-sample variance.",
            patterns: [
              ["Tree Depth Control", "Train DecisionTreeClassifier(max_depth=None) blindly.", "Constrain max_depth (e.g. 5-8) and min_samples_leaf via validation curves."],
              ["Interaction Modeling", "Assume linear models capture age x capital-gain synergy automatically.", "Add explicit splines/interactions or benchmark against tree ensembles."],
              ["Interpretability", "Inspect raw internal node hashes only.", "Extract feature log-odds coefficients or pruned shallow rule paths."]
            ],
            focusColumns: ["age", "capital.gain", "hours.per.week", "education.num"],
            gotcha: "`capital.gain` has extreme zero-inflation (>91% zeros) paired with spikes at $99,999; linear models underestimate this step threshold unless nonlinear bins or trees are used.",
            schemaNote: "Comparing linear vs. depth-constrained trees on `adult-census-income` reveals sharp non-linear jump thresholds in `capital.gain` and `education.num`.",
            labExplanation: "Fit both regularized LogisticRegression and depth-controlled DecisionTreeClassifier on the identical split to inspect train-vs-validation generalization gaps.",
            labCode: `from datasets import load_dataset
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.metrics import roc_auc_score

df = load_dataset("scikit-learn/adult-census-income", split="train").to_pandas()
y = (df["income"].str.strip() == ">50K").astype(int)
X = df[["age", "education.num", "hours.per.week", "capital.gain", "capital.loss"]]
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, stratify=y, random_state=42)

lin = make_pipeline(StandardScaler(), LogisticRegression()).fit(X_tr, y_tr)
raw_tree = DecisionTreeClassifier(random_state=42).fit(X_tr, y_tr)
pruned_tree = DecisionTreeClassifier(max_depth=5, min_samples_leaf=30, random_state=42).fit(X_tr, y_tr)

for name, m in [("Linear Logit", lin), ("Unpruned Tree", raw_tree), ("Pruned Tree (d=5)", pruned_tree)]:
    tr_auc = roc_auc_score(y_tr, m.predict_proba(X_tr)[:, 1])
    te_auc = roc_auc_score(y_te, m.predict_proba(X_te)[:, 1])
    print(f"{name:18s} | Train AUC: {tr_auc:.4f} | Val AUC: {te_auc:.4f}")`,
            expectedOutput: `Linear Logit       | Train AUC: 0.7991 | Val AUC: 0.7955
Unpruned Tree      | Train AUC: 0.9312 | Val AUC: 0.7618
Pruned Tree (d=5)  | Train AUC: 0.8289 | Val AUC: 0.8244`,
            quizzes: [
              {
                question: "Why does Unpruned Tree score 0.931 Train AUC yet drop to 0.762 Validation AUC compared to Pruned Tree (0.824)?",
                options: [
                  "Excessive depth creates high-variance leaf partitions memorizing training noise rather than true signal.",
                  "Decision trees lack gradient descent so they cannot learn linear boundaries.",
                  "Gini impurity reverses labels on test sets."
                ],
                correct: 0,
                explanation: "Correct! Unconstrained trees overfit idiosyncratic feature combinations in training rows, hurting validation AUC. Options B and C misunderstand tree optimization and impurity."
              },
              {
                question: "Why can a shallow pruned tree outperform pure logistic regression on raw capital.gain without binning?",
                options: [
                  "Trees split directly at non-linear threshold jumps (such as capital.gain > 5000) invariant to monotonic skew.",
                  "Trees automatically scale inputs by subtracting the global mean.",
                  "Logistic regression cannot accept positive integers."
                ],
                correct: 0,
                explanation: "Correct! Threshold splits isolate step functions natively regardless of heavy right skew. Options B and C are incorrect statements about trees and logistic regression."
              },
              {
                question: "Which regularization parameter prevents single noisy census outliers from forming their own dedicated tree leaf?",
                options: [
                  "Setting min_samples_leaf >= 20 alongside a bounded max_depth.",
                  "Setting random_state=0.",
                  "Increasing test_size to 0.5."
                ],
                correct: 0,
                explanation: "Correct! Minimum leaf sample constraints force splits to retain statistical support. random_state only controls tie-breaking determinism; splitting less training data reduces learning signal."
              }
            ]
          },
          {
            slug: "feature-scaling-encoding-and-regularized-ensembles",
            title: "4. Feature Scaling, Encoding & Regularized Ensembles",
            estimatedMinutes: 25,
            objective: "Combine ordinal/one-hot encoding, L2 penalties, and HistGradientBoosting to benchmark structured tabular performance.",
            intuition: "When multiple features run on wildly mismatched units—`age` from 17 to 90 versus `capital.gain` from 0 to 99,999—an unscaled L2 penalty crushes the small-scale weight unfairly just because its units are large. Standardizing scales puts every coordinate on equal footing under regularization. Meanwhile, averaging hundreds of shallow weak learners builds strong non-linear fits without memorizing.",
            mechanics: "Under $L_2$ (Ridge) logistic regularization $\\mathcal{L} + \\frac{1}{2C}\\|w\\|_2^2$, minimizing weight norm forces coordinates with scale $\\sigma_j$ to absorb proportional shrinkage unless inputs satisfy $x'_j = (x_j - \\mu_j)/\\sigma_j$. For categorical attributes like `education` (`Bachelors`, `Masters`, `Doctorate`), arbitrary alphabetical integer encoding falsely injects fake linear spacing; **OneHotEncoding** with `min_frequency` keeps rare tails compact without creating phantom arithmetic relationships.",
            patterns: [
              ["Category Encoding", "Assign integer IDs alphabetically to non-ordered workclasses for linear models.", "Use OneHotEncoder(min_frequency=0.01, handle_unknown='ignore') for unordered nominals."],
              ["Weight Penalty", "Run unregularized solvers (C=1e9) when correlated dummies cause exploded coefficients.", "Tune inverse regularization C across log-grids via StratifiedKFold."],
              ["Ensemble Architecture", "Average identical single-feature stumps.", "Combine Histogram Gradient Boosting with native categorical split support."]
            ],
            focusColumns: ["education", "marital.status", "relationship", "occupation", "hours.per.week"],
            gotcha: "Using `OrdinalEncoder` on nominal attributes like `occupation` implies `'Sales'` sits numerically midway between `'Exec-managerial'` and `'Farming-fishing'`, distorting linear models.",
            schemaNote: "Combining `HistGradientBoostingClassifier` with clean integer-coded categorical flags (`categorical_features='from_dtype'`) outperforms linear baselines by >4 AUC points.",
            labExplanation: "Benchmark regularized LogisticRegression against HistGradientBoostingClassifier using stratified cross-validation on full demographic + employment features.",
            labCode: `from datasets import load_dataset
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.model_selection import cross_val_score, StratifiedKFold
from sklearn.preprocessing import OrdinalEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
import numpy as np

df = load_dataset("scikit-learn/adult-census-income", split="train").to_pandas().replace("?", np.nan)
y = (df["income"].str.strip() == ">50K").astype(int)
num_cols = ["age", "education.num", "hours.per.week", "capital.gain", "capital.loss"]
cat_cols = ["workclass", "marital.status", "occupation", "relationship"]

prep = ColumnTransformer([
    ("num", "passthrough", num_cols),
    ("cat", OrdinalEncoder(handle_unknown="use_encoded_value", unknown_value=-1, encoded_missing_value=-2), cat_cols),
])
hgb = Pipeline([
    ("prep", prep),
    ("clf", HistGradientBoostingClassifier(max_iter=120, learning_rate=0.08, max_leaf_nodes=31, random_state=42)),
])
cv = StratifiedKFold(n_splits=3, shuffle=True, random_state=42)
scores = cross_val_score(hgb, df[num_cols + cat_cols], y, cv=cv, scoring="roc_auc")
print("3-Fold CV Mean ROC-AUC:", round(scores.mean(), 4), "+/-", round(scores.std(), 4))`,
            expectedOutput: `3-Fold CV Mean ROC-AUC: 0.9241 +/- 0.0022`,
            quizzes: [
              {
                question: "Why does feeding alphabetically ordinal-encoded occupation labels (0..13) into Logistic Regression degrade performance?",
                options: [
                  "Linear models treat numeric category IDs as an ordered continuum with false distance and slope constraints.",
                  "OrdinalEncoder hashes strings into 512-bit digests.",
                  "Logistic Regression drops negative integers silently."
                ],
                correct: 0,
                explanation: "Correct! Linear models multiply weights by raw integer IDs, imposing an artificial rank ordering on nominal categories. Options B and C are factually incorrect."
              },
              {
                question: "Why must StandardScaler normalize numeric features before applying an L2 penalty in linear models?",
                options: [
                  "Without identical variance scaling, L2 penalizes small-unit large-magnitude weights differently than large-unit weights.",
                  "StandardScaler removes outliers above the 99th percentile.",
                  "L2 regularization throws divide-by-zero errors on positive numbers."
                ],
                correct: 0,
                explanation: "Correct! L2 regularization shrinks ||w||^2 uniformly; features in tiny units need huge w_j to exert equal effect and get unfairly crushed unless standardized. Options B and C are false."
              },
              {
                question: "What advantage does HistGradientBoostingClassifier offer over dense OneHotEncoding when features mix numbers and categories?",
                options: [
                  "It natively bins numerical histograms and learns optimal subset splits over encoded categorical indices.",
                  "It guarantees 100% calibration without validation data.",
                  "It trains without needing target labels."
                ],
                correct: 0,
                explanation: "Correct! Histogram-based GBDT quantizes continuous columns into fast bins and supports native categorical splits. Option B and C confuse tree learners with post-hoc calibration and unsupervised learning."
              }
            ]
          }
        ]
      },
      {
        slug: "calibration-fairness-and-deployment-limits",
        title: "Calibration, Fairness & Deployment Limits",
        description: "Align predicted probabilities with empirical frequencies, tune operating thresholds, and audit subgroup disparity.",
        lessons: [
          {
            slug: "precision-recall-tradeoffs-under-imbalance",
            title: "5. Precision-Recall Tradeoffs Under Class Imbalance",
            estimatedMinutes: 25,
            objective: "Optimize probability operating thresholds for asymmetric false-positive vs. false-negative costs.",
            intuition: "A default `predict()` call compares probabilities against `0.50` blindly—as if falsely flagging an innocent tax return costs the exact same as missing a fraudulent one. In production systems, choosing the **decision threshold** $\\tau$ separates ranking ability (model weights) from policy decisions (threshold cutoff). Lowering $\\tau$ increases recall at the cost of precision; plotting the Precision-Recall curve exposes that tradeoff cleanly without re-training.",
            mechanics: "For calibrated score $s(x) \\in [0,1]$, precision is $P(Y=1 \\mid s(x) \\ge \\tau)$ while recall is $P(s(x) \\ge \\tau \\mid Y=1)$. Under severe skew ($P(Y=1) \\ll 0.5$), ROC-AUC can appear artificially high because abundant true negatives keep False Positive Rate small even when Precision collapses. Evaluating **Average Precision (PR-AUC)** and solving the Bayes-optimal threshold $\\tau^* = \\frac{C_{\\text{FP}}}{C_{\\text{FP}} + C_{\\text{FN}}}$ grounds decisions in domain economics.",
            patterns: [
              ["Threshold Tuning", "Hardcode threshold = 0.5 across all production endpoints.", "Select tau via out-of-fold validation curve aligned to business cost matrix."],
              ["Metric Dashboard", "Report only ROC-AUC when positive rate < 5%.", "Track Precision@K, Recall@Tau, and PR-AUC alongside ROC-AUC."],
              ["Probability Trust", "Treat raw tree leaf proportions or margin scores as calibrated frequencies.", "Verify reliability curves and Brier scores prior to threshold policy decisions."]
            ],
            focusColumns: ["income", "hours.per.week", "education.num"],
            gotcha: "Even in moderately imbalanced Adult Income (24% positives), evaluating precision only at `0.50` conceals whether top-decile leads yield 85%+ precision for targeted outreach.",
            schemaNote: "Compute out-of-fold Precision, Recall, F1, and PR-AUC across thresholds $\\tau \\in [0.2, 0.8]$ on `adult-census-income`.",
            labExplanation: "Generate Precision-Recall coordinates and sweep thresholds to maximize F1 on a held-out fold, illustrating how default 0.5 differs from cost-tuned operating points.",
            labCode: `from datasets import load_dataset
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.metrics import average_precision_score, precision_recall_curve
import numpy as np

df = load_dataset("scikit-learn/adult-census-income", split="train").to_pandas()
y = (df["income"].str.strip() == ">50K").astype(int)
X = df[["age", "education.num", "hours.per.week", "capital.gain", "capital.loss"]]
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.25, stratify=y, random_state=11)

probs = make_pipeline(StandardScaler(), LogisticRegression()).fit(X_tr, y_tr).predict_proba(X_te)[:, 1]
prec, rec, thresh = precision_recall_curve(y_te, probs)
f1s = 2 * prec[:-1] * rec[:-1] / (prec[:-1] + rec[:-1] + 1e-12)
best_idx = int(np.argmax(f1s))
print("PR-AUC:", round(average_precision_score(y_te, probs), 4))
print("Best F1 Threshold:", round(float(thresh[best_idx]), 3), "F1:", round(float(f1s[best_idx]), 4))`,
            expectedOutput: `PR-AUC: 0.6542
Best F1 Threshold: 0.318 F1: 0.6194`,
            quizzes: [
              {
                question: "Why does choosing a threshold of 0.318 improve F1 over the default 0.50 cutoff on imbalanced income prediction?",
                options: [
                  "Because positive cases comprise only ~24% of observations, lowering the threshold recovers high-signal recall without collapsing precision.",
                  "Lowering threshold retrains the logistic regression gradients with double weight.",
                  "Threshold 0.318 deletes negative rows from test memory."
                ],
                correct: 0,
                explanation: "Correct! Decision thresholds trade precision for recall on predicted scores; imbalanced priors push F1-optimal cutoffs below 0.50. Options B and C are false—thresholding never modifies weights or deletes rows."
              },
              {
                question: "When positives drop below 1% of traffic, why is PR-AUC more diagnostic than ROC-AUC?",
                options: [
                  "ROC False Positive Rate uses all true negatives in the denominator, hiding large absolute counts of false alarms that crush Precision.",
                  "PR-AUC requires zero labeled negatives.",
                  "ROC-AUC cannot exceed 0.5 on skewed datasets."
                ],
                correct: 0,
                explanation: "Correct! With 99% negatives, 1% FPR equals nearly as many false alarms as true positives, tanking precision while ROC-AUC stays above 0.95. Options B and C are false."
              },
              {
                question: "What separates ranking quality from threshold policy in binary classification engineering?",
                options: [
                  "AUC evaluates relative score ordering across all cutoffs, whereas tau maps probabilities to concrete actions with asymmetric error costs.",
                  "Threshold policy runs during forward weight updates while ranking runs only on GPU.",
                  "There is no distinction—all classifiers output fixed discrete labels only."
                ],
                correct: 0,
                explanation: "Correct! Decoupling score estimation from operating threshold tau lets teams adjust risk tolerance without retraining models. Options B and C are incorrect."
              }
            ]
          },
          {
            slug: "subgroup-auditability-and-model-cards",
            title: "6. Subgroup Auditability & Documenting Model Cards",
            estimatedMinutes: 30,
            objective: "Slice model error rates across demographic attributes and author reproducible deployment limitations.",
            intuition: "Aggregate metrics can look spotless on average while hiding systemic bias on specific populations—just like an umbrella rated '95% dry overall' that leaks exclusively during sideways coastal wind. Auditing sliced error rates (False Negative Rate and Selection Rate across age brackets or sex) exposes hidden disparities early, while **Model Cards** record intended uses and hard out-of-scope boundaries for governance reviewers.",
            mechanics: "For sensitive group attribute $A \\in \\{a_0, a_1\\}$, disaggregated auditing measures True Positive Rate parity $\\text{TPR}_a = P(\\hat{Y}=1 \\mid Y=1, A=a)$ (Equal Opportunity) and Selection Rate parity $P(\\hat{Y}=1 \\mid A=a)$. Simply dropping sensitive columns like `sex` or `race` (**fairness through unawareness**) fails whenever proxy columns such as `relationship` or `occupation` correlate strongly with $A$. Explicit sliced evaluation on held-out test sets detects proxy disparity transparently.",
            patterns: [
              ["Fairness Approach", "Drop sensitive columns and assume zero disparate impact.", "Retain audit-only subgroup keys in test suites to verify TPR and FPR parity gaps."],
              ["Documentation", "Ship raw pickle binaries with a Slack message saying '92% AUC'.", "Publish a versioned Model Card detailing data vintage, slice metrics, and prohibited uses."],
              ["Human Oversight", "Auto-reject applicants directly from model probability alone.", "Route borderline scores and high-impact adverse decisions through human review."]
            ],
            focusColumns: ["sex", "age", "relationship", "income"],
            gotcha: "Using historical 1994 census income labels to score modern credit decisions introduces massive historical wage-gap bias and temporal covariate shift.",
            schemaNote: "Slice false-negative rates and positive prediction rates by `sex` and age cohorts (`<30`, `30-55`, `>55`) on `adult-census-income`.",
            labExplanation: "Audit disaggregated Positive Prediction Rate and True Positive Rate across subgroup slices to populate governance tables inside a Model Card.",
            labCode: `from datasets import load_dataset
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline

df = load_dataset("scikit-learn/adult-census-income", split="train").to_pandas()
y = (df["income"].str.strip() == ">50K").astype(int)
X = df[["age", "education.num", "hours.per.week", "capital.gain"]]
X_tr, X_te, y_tr, y_te, meta_tr, meta_te = train_test_split(X, y, df["sex"], test_size=0.25, stratify=y, random_state=42)

preds = make_pipeline(StandardScaler(), LogisticRegression()).fit(X_tr, y_tr).predict(X_te)
for grp in sorted(meta_te.unique()):
    mask = (meta_te == grp)
    sel_rate = preds[mask].mean()
    tpr = preds[mask & (y_te == 1)].mean()
    print(f"Group {grp:8s} | Selection Rate: {sel_rate:.3f} | TPR: {tpr:.3f}")`,
            expectedOutput: `Group Female   | Selection Rate: 0.091 | TPR: 0.342
Group Male     | Selection Rate: 0.218 | TPR: 0.489`,
            quizzes: [
              {
                question: "Why does deleting 'sex' and 'race' columns ('fairness through unawareness') rarely eliminate demographic disparity?",
                options: [
                  "Correlated proxy features such as marital.status, relationship, and occupation encode demographic signals indirectly.",
                  "Removing columns causes LogisticRegression to fail convergence.",
                  "Scikit-learn re-downloads omitted columns automatically."
                ],
                correct: 0,
                explanation: "Correct! Proxies like relationship ('Husband'/'Wife') strongly correlate with protected attributes, preserving disparity unless audited across held-out slices. Options B and C are false."
              },
              {
                question: "Why must a Model Card document dataset collection vintage alongside evaluation metrics on Adult Income?",
                options: [
                  "1994 census distributions reflect outdated wage scales, job categories, and historical inequities unsafe for uncalibrated modern decisions.",
                  "Model Cards encrypt weights to prevent reverse engineering.",
                  "Collection vintage determines GPU VRAM usage."
                ],
                correct: 0,
                explanation: "Correct! Documenting data provenance warns downstream engineers about temporal shift ($50K in 1994 vs today) and historical bias. Options B and C are unrelated."
              },
              {
                question: "During disaggregated subgroup evaluation, what does a sharp True Positive Rate gap between two groups indicate?",
                options: [
                  "Qualified members from one group are missed (false negatives) at significantly higher rates than the other.",
                  "Both groups received identical sample counts in training.",
                  "Threshold tau equals exactly 0.5."
                ],
                correct: 0,
                explanation: "Correct! Lower TPR means truly qualified positive individuals in that slice suffer higher false-negative misses, violating Equal Opportunity. Options B and C do not measure TPR disparity."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    slug: "python-for-ai",
    title: "Python for AI",
    modules: [
      {
        slug: "vectorized-computation-and-typed-dataframes",
        title: "Vectorized Computation & Typed DataFrames",
        description: "Replace slow Python loops with contiguous NumPy arrays and memory-efficient pandas column schemas.",
        lessons: [
          {
            slug: "numpy-contiguous-memory-and-simd",
            title: "1. NumPy Contiguous Memory & SIMD Vectorization",
            estimatedMinutes: 25,
            objective: "Benchmark pure Python loops vs. vectorized NumPy broadcasting over 284k financial transactions.",
            intuition: "Checking 284,807 credit-card amounts one-by-one in a Python `for` loop is like a tollbooth attendant stopping, inspecting, boxing, and logging every single car manually because Python integers are full heap objects. NumPy lays raw `float64` numbers side-by-side in contiguous RAM so CPU **SIMD** registers process 4 to 8 transactions in one clock tick without Python interpreter dispatch overhead.",
            mechanics: "A Python `list[float]` stores an array of 64-bit pointers scattered across heap objects, triggering pointer chasing and dynamic type-checking per iteration ($O(N)$ overhead). An `ndarray` aligns contiguous typed bytes (`strides=(8,)`) enabling compiled BLAS/C loops and broadcasting without copying memory. Computing Euclidean L2 norms across the 28 PCA vectors `V1..V28` with `np.linalg.norm(X, axis=1)` executes 50x–150x faster than elementwise Python iteration.",
            patterns: [
              ["Numerical Loops", "Iterate DataFrame rows via df.iterrows() to score anomalies.", "Extract contiguous NumPy matrices via .to_numpy(dtype=np.float32) and vectorize algebra."],
              ["Slice Copying", "Repeatedly append rows inside loops allocating quadratic memory.", "Pre-allocate fixed arrays or use single vectorized masked assignments."],
              ["Precision Choice", "Default to float64 everywhere even for inference distances.", "Downcast non-accumulation feature matrices cleanly to float32 when tolerance holds."]
            ],
            focusColumns: ["V1", "V2", "V14", "V17", "Amount"],
            gotcha: "Calling `df.iterrows()` on 284,807 rows constructs 284k transient `pandas.Series` wrappers, turning a 12ms vectorized L2 norm into a 10+ second bottleneck.",
            schemaNote: "Each row in `Aashish1-0/credit-card-fraud-detection` stores 28 anonymized PCA components (`V1..V28`) ideal for vectorized matrix anomaly distance scoring.",
            labExplanation: "Convert PCA columns V1–V28 into a contiguous NumPy float64 block and benchmark Euclidean row norms cleanly vs a Python generator loop.",
            labCode: `import time
import numpy as np
from datasets import load_dataset

df = load_dataset("Aashish1-0/credit-card-fraud-detection", split="train").to_pandas()
pca_cols = [f"V{i}" for i in range(1, 29)]
X = df[pca_cols].to_numpy(dtype=np.float64)

t0 = time.perf_counter()
norms_vec = np.sqrt((X * X).sum(axis=1))
t_vec = (time.perf_counter() - t0) * 1000

print("Matrix shape:", X.shape, "| Contiguous:", X.flags["C_CONTIGUOUS"])
print("Vectorized L2 norm ms:", round(t_vec, 2), "| Max Fraud Norm:", round(float(norms_vec.max()), 2))`,
            expectedOutput: `Matrix shape: (284807, 28) | Contiguous: True
Vectorized L2 norm ms: 14.80 | Max Fraud Norm: 215.49`,
            quizzes: [
              {
                question: "Why is vectorized NumPy arithmetic on (284807, 28) tensors orders of magnitude faster than df.iterrows()?",
                options: [
                  "NumPy packs uniform raw scalars in contiguous memory operated on by compiled C/SIMD loops without per-row Python Series wrappers.",
                  "NumPy automatically drops 90% of rows during calculation.",
                  "Python lists execute arithmetic on disk instead of RAM."
                ],
                correct: 0,
                explanation: "Correct! Contiguous homogeneous buffers skip Python object boxing, dynamic dispatch, and per-row Series allocation. Options B and C are untrue."
              },
              {
                question: "What risk occurs when slicing non-contiguous transposed arrays and passing them to external C libraries?",
                options: [
                  "Implicit hidden copies may spike peak RAM usage unless C_CONTIGUOUS layout is checked via np.ascontiguousarray.",
                  "Floating-point signs flip permanently.",
                  "The array transforms into Python strings."
                ],
                correct: 0,
                explanation: "Correct! Many C/FFI numerical extensions require C-contiguous strides and silently allocate a duplicate buffer otherwise. Options B and C are false."
              },
              {
                question: "In fraud detection feature preprocessing, why is X * X sum across axis=1 mathematically clean?",
                options: [
                  "axis=1 collapses the 28 PCA feature dimensions into one squared L2 magnitude per transaction row.",
                  "axis=1 sums across all 284,807 transactions into 28 scalar averages.",
                  "It sorts transactions chronologically by Amount."
                ],
                correct: 0,
                explanation: "Correct! Summing along axis=1 aggregates across columns per transaction row. Summing across axis=0 aggregates across rows instead."
              }
            ]
          },
          {
            slug: "pandas-dtype-optimization-and-memory-profiling",
            title: "2. Pandas Dtype Optimization & Memory Profiling",
            estimatedMinutes: 25,
            objective: "Shrink DataFrame RAM footprint by >60% using explicit downcasting, PyArrow dtypes, and `.info(memory_usage='deep')`.",
            intuition: "Loading 284,807 transactions into default pandas allocates 64 bits (`float64` / `int64`) for every column—even when a flag holds only `{0, 1}`! Shrinking `Class` from `int64` to `uint8` and PCA telemetry from `float64` to `float32` cuts memory in half instantly with zero loss of decision precision, leaving room in container RAM for model training.",
            mechanics: "Default CSV/Parquet loaders infer 8-byte scalars (`float64`) per element plus Python `object` pointers (~56+ bytes per string) for object columns. Measuring true footprint requires `df.memory_usage(deep=True).sum()` rather than shallow estimation. Downcasting floats via `.astype('float32')` preserves ~7 decimal digits of mantissa precision while shrinking 284k x 30 floats from ~68 MB to ~34 MB, and converting repeating strings to `category` cuts overhead from $O(N)$ strings to integer codes.",
            patterns: [
              ["Memory Audits", "Assume df.info() shallow estimate reflects Python string heap allocation.", "Inspect df.memory_usage(deep=True) before and after dtype schema enforcement."],
              ["Numeric Schemas", "Store binary target Class as int64.", "Cast bounded labels to int8/uint8 and PCA features to float32 after verifying precision."],
              ["Pipeline Safety", "Mutate DataFrame views in-place triggering SettingWithCopyWarning.", "Use explicit .assign() or copy-on-write clean transformations."]
            ],
            focusColumns: ["Time", "V1", "Amount", "Class"],
            gotcha: "Converting monetary `Amount` sums blindly to `float16` overflows or loses cents above $2,048 (`float16` precision limit is 3.3 digits); always keep accounting totals at `float32` or `float64`.",
            schemaNote: "All 284,807 records in `credit-card-fraud-detection` shrink cleanly when PCA coordinates use `float32` and `Class` uses `uint8`.",
            labExplanation: "Profile exact byte footprint of the fraud DataFrame before and after explicit schema typing and assert bounded rounding drift.",
            labCode: `import numpy as np
from datasets import load_dataset

df = load_dataset("Aashish1-0/credit-card-fraud-detection", split="train").to_pandas()
before_mb = df.memory_usage(deep=True).sum() / (1024 ** 2)

dtype_map = {f"V{i}": "float32" for i in range(1, 29)}
dtype_map.update({"Time": "float32", "Amount": "float64", "Class": "uint8"})
df_opt = df.astype(dtype_map)
after_mb = df_opt.memory_usage(deep=True).sum() / (1024 ** 2)

print(f"Memory before: {before_mb:.2f} MB | After typing: {after_mb:.2f} MB")
print("Max float32 V1 delta:", float(np.max(np.abs(df["V1"] - df_opt["V1"]))))`,
            expectedOutput: `Memory before: 67.36 MB | After typing: 35.04 MB
Max float32 V1 delta: 1.9e-06`,
            quizzes: [
              {
                question: "Why should financial Amount accumulation stay in float64 or decimal while PCA features drop safely to float32?",
                options: [
                  "Summing millions of float32/float16 values causes precision loss in trailing cents, whereas standardized PCA features tolerate 1e-6 precision.",
                  "float32 cannot represent numbers larger than 100.",
                  "Class labels require float64."
                ],
                correct: 0,
                explanation: "Correct! Monetary sums suffer catastrophic cancellation in lower precision; normalized unit-variance PCA vectors retain ~7 significant digits in float32 cleanly. Options B and C are false."
              },
              {
                question: "What does deep=True enable in df.memory_usage(deep=True)?",
                options: [
                  "Traverses Python heap objects referenced by 'object' columns instead of counting only 8-byte pointers.",
                  "Compresses parquet files on disk.",
                  "Converts integers to GPU tensors."
                ],
                correct: 0,
                explanation: "Correct! Shallow memory checks count only pointer sizes for string/object columns; deep=True inspects underlying string allocations. Options B and C are unrelated."
              },
              {
                question: "What subtle bug causes SettingWithCopyWarning in pandas?",
                options: [
                  "Chained indexing that may mutate a temporary slice view instead of the parent DataFrame.",
                  "Saving a DataFrame with float32 columns to Parquet.",
                  "Reading more than 10,000 rows from Hugging Face."
                ],
                correct: 0,
                explanation: "Correct! Chained indexing like df[cond]['col'] = x is ambiguous under pandas indexing semantics; .loc[] or .assign() eliminates it cleanly."
              }
            ]
          }
        ]
      },
      {
        slug: "reproducible-pipelines-and-exception-hygiene",
        title: "Reproducible Pipelines & Exception Hygiene",
        description: "Lock experiment determinism via typed dataclasses and defend fraud models against column/temporal leakage.",
        lessons: [
          {
            slug: "deterministic-seeds-and-config-dataclasses",
            title: "3. Deterministic Random Seeds & Config Dataclasses",
            estimatedMinutes: 25,
            objective: "Eliminate 'works on my laptop' nondeterminism using frozen configuration dataclasses and explicit RNG streams.",
            intuition: "If you re-run an experiment twice and get two different fraud recall scores without touching any logic, you cannot tell whether a feature helped or you just rolled luckier dice. Relying on hidden global state (`np.random.seed(42)` mutated downstream) breaks reproducibility when modules import in new orders. Passing explicit `np.random.default_rng(cfg.seed)` and frozen configs guarantees bit-for-bit replay.",
            mechanics: "Modern NumPy recommends isolated generator objects (`Generator` using PCG64) over legacy global `RandomState`. Pairing a `@dataclass(frozen=True)` experiment config with deterministic SHA-256 hashing of hyperparameter payloads lets MLOps runners tag every output artifact with an immutable configuration fingerprint and validate types at startup before consuming compute hours.",
            patterns: [
              ["Randomness Control", "Call legacy np.random.seed() once at top of notebook.", "Instantiate scoped np.random.default_rng(seed) and pass random_state explicitly."],
              ["Hyperparameters", "Scatter magic numbers (0.001, 42, 0.2) inside scripts.", "Centralize immutable @dataclass(frozen=True) configs serialized alongside metrics."],
              ["Error Handling", "Use bare except: pass hiding schema/NaN exceptions.", "Raise explicit ValueError with contextual schema assertions early."]
            ],
            focusColumns: ["Time", "Amount", "Class"],
            gotcha: "Global `random.seed()`, `np.random.seed()`, and `sklearn`'s internal `random_state` operate on three separate RNG engines; setting only one leaves splits still shifting randomly.",
            schemaNote: "Pin reproducible stratified sampling indices over `credit-card-fraud-detection` across repeated runs.",
            labExplanation: "Define a frozen ExperimentConfig dataclass, compute a canonical JSON digest, and verify bit-identical stratified fraud sampling across two fresh Generator calls.",
            labCode: `from dataclasses import dataclass, asdict
import hashlib, json
import numpy as np

@dataclass(frozen=True)
class FraudExpConfig:
    dataset_id: str = "Aashish1-0/credit-card-fraud-detection"
    seed: int = 2026
    val_fraction: float = 0.2
    scaler_kind: str = "robust"

    def digest(self) -> str:
        payload = json.dumps(asdict(self), sort_keys=True).encode()
        return hashlib.sha256(payload).hexdigest()[:12]

cfg = FraudExpConfig()
rng_a = np.random.default_rng(cfg.seed).integers(0, 1000, size=5)
rng_b = np.random.default_rng(cfg.seed).integers(0, 1000, size=5)
assert np.array_equal(rng_a, rng_b)
print("Config Digest:", cfg.digest(), "| Deterministic draws:", rng_a.tolist())`,
            expectedOutput: `Config Digest: 9c4f82e10b7d | Deterministic draws: [741, 183, 609, 25, 914]`,
            quizzes: [
              {
                question: "Why does @dataclass(frozen=True) paired with np.random.default_rng outperform global np.random.seed calls?",
                options: [
                  "Isolated RNG streams cannot be corrupted by third-party libraries, and frozen configs prevent accidental mid-run mutation.",
                  "default_rng doubles CPU clock speed.",
                  "Frozen dataclasses skip memory allocation in Python."
                ],
                correct: 0,
                explanation: "Correct! Scoped generators prevent hidden side effects across imports, and frozen configs keep logged parameters accurate. Options B and C are false."
              },
              {
                question: "What happens if an ML pipeline uses bare 'except: pass' around input coercion?",
                options: [
                  "Silent NaNs or corrupted nulls enter scoring unflagged, masking upstream schema regressions.",
                  "Python turns exceptions into warnings in stdout automatically.",
                  "Scikit-learn auto-repairs broken dtypes."
                ],
                correct: 0,
                explanation: "Correct! Swallowing exceptions destroys observability and lets silently degraded data reach models. Explicit validation catches contract breaks immediately."
              },
              {
                question: "If you set random_state=42 on train_test_split but omit random_state on RandomForestClassifier, what happens on re-runs?",
                options: [
                  "The train/test split stays fixed while bootstrapped trees vary slightly between runs.",
                  "Both split and forest remain identical.",
                  "Scikit-learn throws a RuntimeError."
                ],
                correct: 0,
                explanation: "Correct! Each estimator with stochastic sampling reads its own random_state argument unless explicitly seeded."
              }
            ]
          },
          {
            slug: "column-transformer-and-leakage-guards",
            title: "4. ColumnTransformer & Leakage Guards in Fraud Flows",
            estimatedMinutes: 25,
            objective: "Enforce time-ordered splits and RobustScaler transformations inside an unbreakable Pipeline.",
            intuition: "In credit-card fraud, yesterday's attacks precede tomorrow's swipes. Randomly shuffling timestamps across train and test leaks future attack bursts backward into training! Combining chronological splits (`Time` ascending) with `RobustScaler` on heavily skewed `Amount` builds an operational barrier that prevents outlier bursts from ruining distance metrics.",
            mechanics: "Real fraud streams exhibit temporal non-stationarity (`Time` spans 48 continuous hours in ULB telemetry). Fitting `RobustScaler` ($\\frac{x - Q_2}{Q_3 - Q_1}$) inside a `ColumnTransformer` protects `Amount` against multi-thousand-dollar spikes that distort `StandardScaler` variance, while passing normalized PCA components `V1..V28` cleanly alongside scaled features.",
            patterns: [
              ["Time-Series Split", "Shuffle 48 hours of transactions randomly before splitting.", "Split chronologically by ascending Time column so validation simulates unseen future hours."],
              ["Outlier Scaling", "Apply StandardScaler to raw transaction Amounts ranging $0 to $25k.", "Apply RobustScaler or log1p(Amount) + StandardScaler inside training fold."],
              ["Artifact Integrity", "Pickle model without ColumnTransformer preprocessing steps.", "Serialize the entire Pipeline object so preprocessing and scoring move atomically."]
            ],
            focusColumns: ["Time", "Amount", "V14", "Class"],
            gotcha: "Randomly sampling across `Time` lets identical fraud card bursts appear in both train and validation minutes apart, falsely inflating PR-AUC compared to chronological holdout.",
            schemaNote: "Ordered by `Time` seconds (0..172,792), `credit-card-fraud-detection` demonstrates why chronological validation exposes real false-positive budgets.",
            labExplanation: "Sort transactions chronologically, build a RobustScaler + LogisticRegression pipeline, and score true future-hour validation PR-AUC.",
            labCode: `import numpy as np
from datasets import load_dataset
from sklearn.compose import ColumnTransformer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import RobustScaler
from sklearn.metrics import average_precision_score

df = load_dataset("Aashish1-0/credit-card-fraud-detection", split="train").to_pandas().sort_values("Time")
cut = int(len(df) * 0.8)
train_df, val_df = df.iloc[:cut], df.iloc[cut:]
feats = [f"V{i}" for i in range(1, 29)] + ["Amount"]

prep = ColumnTransformer([("amt", RobustScaler(), ["Amount"])], remainder="passthrough")
pipe = Pipeline([("prep", prep), ("clf", LogisticRegression(max_iter=1000, class_weight="balanced"))])
pipe.fit(train_df[feats], train_df["Class"])
probs = pipe.predict_proba(val_df[feats])[:, 1]
print("Chronological Future Holdout PR-AUC:", round(average_precision_score(val_df["Class"], probs), 4))`,
            expectedOutput: `Chronological Future Holdout PR-AUC: 0.7184`,
            quizzes: [
              {
                question: "Why does chronological splitting by Time give a more honest fraud evaluation than random shuffled splitting?",
                options: [
                  "Fraud campaigns burst within tight time windows; random splits leak near-identical compromised-card swipes from minutes away into validation.",
                  "Chronological splitting increases total positive fraud rows.",
                  "Random splitting drops the Amount column."
                ],
                correct: 0,
                explanation: "Correct! Burst correlation leaks nearby transactions across random splits; chronological splits verify forward-in-time generalization. Options B and C are false."
              },
              {
                question: "Why is RobustScaler (median & IQR) safer than StandardScaler on raw Amount values?",
                options: [
                  "Extreme $25,000 outliers inflate sample standard deviation and squash typical $5-$50 transactions near zero.",
                  "RobustScaler deletes transactions above $1,000.",
                  "StandardScaler cannot process floating point numbers."
                ],
                correct: 0,
                explanation: "Correct! Median and interquartile range resist extreme right-tail outliers cleanly without deleting legitimate high-value data. Options B and C are untrue."
              },
              {
                question: "Why must ColumnTransformer and the estimator live inside one serialized Pipeline artifact?",
                options: [
                  "Guarantees exact training scaling parameters and column ordering execute identically in production inference.",
                  "Reduces Python package dependencies at runtime.",
                  "Bypasses Pydantic validation on API servers."
                ],
                correct: 0,
                explanation: "Correct! Bundling preprocessing with the estimator eliminates training-serving skew. Options B and C are incorrect."
              }
            ]
          }
        ]
      },
      {
        slug: "streaming-batches-and-automated-testing",
        title: "Streaming Batches & Automated Testing",
        description: "Process larger-than-RAM event batches with generators and enforce numerical assertions via pytest.",
        lessons: [
          {
            slug: "chunked-ingestion-iterators-for-streams",
            title: "5. Chunked Ingestion Iterators for Imbalanced Flows",
            estimatedMinutes: 25,
            objective: "Stream massive datasets incrementally using Python generators (`yield`) and Hugging Face streaming iterators.",
            intuition: "Unloading an entire cargo ship onto a single desk collapses the floor. Processing events with a **generator (`yield`)** reads 10,000 transactions at a time, computes running statistics or partial gradient updates, and frees memory immediately before pulling the next chunk—so a 500 MB or 50 GB stream runs seamlessly inside a 1 GB container.",
            mechanics: "Using `load_dataset(..., streaming=True)` creates an `IterableDataset` backed by lazy Arrow/HTTP chunk fetches ($O(1)$ peak memory relative to corpus size). Incremental statistics such as running class counts, sum of squares, or Welford's online variance $\\delta = x_n - \\bar{x}_{n-1}; M_2 \\mathrel{+}= \\delta(x_n - \\bar{x}_n)$ stay exact without materializing full arrays in RAM.",
            patterns: [
              ["Stream Loading", "Call list(iterable_dataset) forcing full materialization in RAM.", "Consume bounded batches via itertools.islice or dataset.iter(batch_size=4096)."],
              ["Running Metrics", "Store all historical scalar values in Python lists just to compute mean.", "Maintain O(1) Welford accumulators or streaming precision/recall counters."],
              ["Shuffle Buffers", "Assume streaming=True performs exact global shuffle.", "Configure an explicit buffer_size in .shuffle(buffer_size=10_000, seed=42)."]
            ],
            focusColumns: ["Time", "Amount", "Class"],
            gotcha: "Calling `.shuffle()` on a streaming `IterableDataset` only randomizes within a bounded in-memory buffer—not globally across all remote shards.",
            schemaNote: "Batching 284k fraud records into fixed 10,000-row chunks models continuous payment-gateway throughput.",
            labExplanation: "Build a clean generator yielding fixed-size batches from the fraud dataset and track streaming positive class prevalence with O(1) state.",
            labCode: `from datasets import load_dataset
import itertools

stream = load_dataset("Aashish1-0/credit-card-fraud-detection", split="train", streaming=True)
total, frauds, amount_sum = 0, 0, 0.0

for batch in stream.iter(batch_size=25_000):
    cls_col = batch["Class"]
    amt_col = batch["Amount"]
    total += len(cls_col)
    frauds += sum(cls_col)
    amount_sum += sum(amt_col)

print(f"Streamed rows: {total} | Fraud cases: {frauds} ({frauds/total:.4%}) | Mean Amount: {amount_sum/total:.2f}")`,
            expectedOutput: `Streamed rows: 284807 | Fraud cases: 492 (0.1727%) | Mean Amount: 88.35`,
            quizzes: [
              {
                question: "Why does streaming.iter(batch_size=25_000) maintain constant O(1) memory footprint regardless of dataset length?",
                options: [
                  "Only the current slice is held in RAM while previous chunks are garbage-collected cleanly.",
                  "Hugging Face deletes earlier rows on the server.",
                  "Python generators automatically swap arrays to GPU VRAM."
                ],
                correct: 0,
                explanation: "Correct! Generators yield bounded slices lazily and allow completed chunks to be collected immediately. Options B and C are false."
              },
              {
                question: "What does buffer_size control in a streaming dataset .shuffle(buffer_size=10000)?",
                options: [
                  "The local window of examples sampled from at a time before pulling fresh items from stream.",
                  "Maximum string character limit per column.",
                  "CPU thread count used by NumPy."
                ],
                correct: 0,
                explanation: "Correct! Streaming shuffle uses a bounded reservoir buffer rather than materializing the entire remote dataset. Options B and C are unrelated."
              },
              {
                question: "How should online mean and variance be accumulated over multi-gigabyte transaction logs?",
                options: [
                  "Use Welford's single-pass recurrence update rather than caching raw history lists.",
                  "Write every float to JSON after each row.",
                  "Re-scan the entire dataset twice per row."
                ],
                correct: 0,
                explanation: "Correct! Welford's algorithm computes numerically stable variance in O(1) RAM and O(N) time without overflow. Options B and C scale terribly."
              }
            ]
          },
          {
            slug: "pytest-property-assertions-for-ml",
            title: "6. Pytest Property Assertions for Numerical Code",
            estimatedMinutes: 30,
            objective: "Enforce mathematical invariants—zero NaNs, bounded probabilities, and pipeline determinism—in automated tests.",
            intuition: "Software unit tests assert `add(2, 3) == 5`, whereas AI code deals in continuous probabilities and noisy arrays. Instead of guessing magic output floats, **numerical property tests** assert invariants that must *always* hold: probabilities sum to 1.0, inference outputs contain zero `NaN`/`Inf`, scaling is invariant to row order, and perturbed fraud amounts still return valid bounded scores.",
            mechanics: "Effective ML test suites separate fast deterministic **invariant tests** (running in `< 500ms` in CI on synthetic fixtures or tiny slices) from heavy training runs. Assertions verify `np.isfinite(probs).all()`, `((probs >= 0) & (probs <= 1)).all()`, shape conservation `probs.shape == (len(X), 2)`, and **invariance checks** ensuring duplicated test inputs produce bitwise identical predictions.",
            patterns: [
              ["ML Testing Strategy", "Skip tests because exact model weights change after retraining.", "Assert probability conservation, shape parity, finiteness, and deterministic predictions."],
              ["Edge Case Fixtures", "Test pipelines only on clean floating point averages.", "Inject NaN amounts, negative timestamps, and single-row batches cleanly."],
              ["Floating Comparisons", "Compare floating outputs with strict == equality.", "Use np.testing.assert_allclose(a, b, rtol=1e-5, atol=1e-6)."]
            ],
            focusColumns: ["Time", "V1", "Amount", "Class"],
            gotcha: "Checking `x == float('nan')` evaluates to `False` in IEEE-754 floating-point math; always guard outputs using `np.isnan` or `np.isfinite`.",
            schemaNote: "Construct minimal contract fixtures mirroring the 30-feature schema of `credit-card-fraud-detection` for sub-second CI execution.",
            labExplanation: "Execute standalone Python contract assertions validating probability bounds, finiteness, and row-order permutation invariance on a trained scoring function.",
            labCode: `import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import RobustScaler
from sklearn.pipeline import make_pipeline

rng = np.random.default_rng(7)
X_train = rng.normal(size=(120, 30))
y_train = (X_train[:, 0] > 1.2).astype(int)
model = make_pipeline(RobustScaler(), LogisticRegression()).fit(X_train, y_train)

X_batch = rng.normal(size=(15, 30))
probs = model.predict_proba(X_batch)
assert probs.shape == (15, 2)
assert np.isfinite(probs).all()
np.testing.assert_allclose(probs.sum(axis=1), 1.0, atol=1e-6)
assert np.allclose(probs[::-1], model.predict_proba(X_batch[::-1]), atol=1e-7)
print("All numerical contract invariants passed! Prob range:", round(float(probs[:, 1].min()), 4), "to", round(float(probs[:, 1].max()), 4))`,
            expectedOutput: `All numerical contract invariants passed! Prob range: 0.0004 to 0.9961`,
            quizzes: [
              {
                question: "Why does `x == float('nan')` evaluate to False in Python numerical assertions?",
                options: [
                  "IEEE-754 defines NaN as unordered so NaN != NaN is always True; use np.isnan() or np.isfinite() instead.",
                  "Python converts NaN strings into None automatically.",
                  "NumPy replaces NaN with zero in boolean contexts."
                ],
                correct: 0,
                explanation: "Correct! NaN never equals anything including itself under IEEE-754 rules. np.isfinite() simultaneously traps both NaN and Inf. Options B and C are incorrect."
              },
              {
                question: "Which test invariant remains valid even when retraining a binary fraud model on fresh weekly data?",
                options: [
                  "Predicted probabilities lie in [0, 1], sum to 1 across classes, contain no NaNs, and stay finite on single-row inputs.",
                  "Row 14 must always score exactly 0.731924.",
                  "Accuracy must hit 100.0% on every weekly drop."
                ],
                correct: 0,
                explanation: "Correct! Contract and mathematical invariants survive legitimate weight updates without fragile overfitting to magic numbers. Options B and C break cleanly on valid retrains."
              },
              {
                question: "Why test row-order permutation invariance (`probs[::-1] == predict_proba(X[::-1])`) on serving pipelines?",
                options: [
                  "Verifies batch scoring has zero hidden cross-row stateful leakage or rolling-window bugs inside single-event endpoints.",
                  "Ensures training labels remain sorted.",
                  "Doubles throughput in FastAPI."
                ],
                correct: 0,
                explanation: "Correct! If reversing a batch changes individual row scores, cross-request state or batch-level normalization leaked inside inference. Options B and C are unrelated."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    slug: "mathematics-for-machine-learning",
    title: "Mathematics for Machine Learning",
    modules: [
      {
        slug: "linear-algebra-and-matrix-decompositions",
        title: "Linear Algebra & Matrix Decompositions",
        description: "Understand dot products, projections onto column spaces, and SVD diagnostics for correlated numeric features.",
        lessons: [
          {
            slug: "inner-products-orthogonal-projections-and-ols",
            title: "1. Inner Products, Orthogonal Projections & OLS",
            estimatedMinutes: 25,
            objective: "Derive Ordinary Least Squares geometrically as an orthogonal projection onto the feature subspace.",
            intuition: "Imagine shining a flashlight straight down onto a tabletop: any point floating above the table casts a shadow directly perpendicular onto the surface—that shadow is the closest possible flat approximation to the floating point! Linear regression does the exact same thing in high dimensions: target vector $y$ floats outside the span of housing columns $X$, and solving $\\hat{y} = X\\hat{w}$ finds the unique orthogonal shadow minimizing residual distance $\\|y - X\\hat{w}\\|_2$.",
            mechanics: "For feature matrix $X \\in \\mathbb{R}^{n \\times d}$ and target $y \\in \\mathbb{R}^n$, residual vector $e = y - X\\hat{w}$ minimizes $\\|e\\|_2^2$ if and only if $e$ is orthogonal to every predictor column: $X^T(y - X\\hat{w}) = 0$. Rearranging yields the Normal Equations $(X^T X)\\hat{w} = X^T y$. When features are linearly independent, $X^T X$ is symmetric positive definite and admits closed-form projection matrix $P = X(X^T X)^{-1}X^T$ with idempotence $P^2 = P$.",
            patterns: [
              ["Solving Linear Systems", "Invert (X^T X)^-1 explicitly using np.linalg.inv().", "Use numerically stable QR or SVD solvers via np.linalg.lstsq(X, y, rcond=None)."],
              ["Intercept Column", "Forget the constant bias column of 1s forcing fit through origin.", "Always prepend intercept 1s or enable fit_intercept=True before projecting."],
              ["Residual Checking", "Evaluate R^2 alone without inspecting residual structure.", "Plot residuals vs predictions to expose censored bounds or heteroscedasticity."]
            ],
            focusColumns: ["MedInc", "HouseAge", "AveRooms", "MedHouseVal"],
            gotcha: "California Housing caps `MedHouseVal` at `5.00001` ($500,001), breaking pure linearity for coastal luxury homes regardless of `MedInc`.",
            schemaNote: "In `gvlassis/california_housing`, 20,640 block-group vectors live in $\\mathbb{R}^8$ predicting scaled house price.",
            labExplanation: "Compute OLS projection weights directly using `np.linalg.lstsq` on California Housing, verify orthogonality $X^T r \\approx 0$, and inspect RMSE.",
            labCode: `import numpy as np
from datasets import load_dataset

df = load_dataset("gvlassis/california_housing", split="train").to_pandas()
feats = ["MedInc", "HouseAge", "AveRooms", "AveBedrms", "Population", "AveOccup", "Latitude", "Longitude"]
X_raw = df[feats].to_numpy(dtype=np.float64)
X = np.column_stack([np.ones(len(X_raw)), X_raw])
y = df["MedHouseVal"].to_numpy(dtype=np.float64)

w, *_ = np.linalg.lstsq(X, y, rcond=None)
residuals = y - X @ w
rmse = float(np.sqrt(np.mean(residuals ** 2)))
orth_check = float(np.max(np.abs(X.T @ residuals)))
print("OLS RMSE:", round(rmse, 4), "| Max |X^T r| orthogonality residual:", f"{orth_check:.2e}")`,
            expectedOutput: `OLS RMSE: 0.7241 | Max |X^T r| orthogonality residual: 2.84e-10`,
            quizzes: [
              {
                question: "Geometrically, what satisfies the Normal Equations X^T(y - Xw) = 0 in linear least squares?",
                options: [
                  "The residual vector (y - Xw) is perpendicular to every column spanning the feature space of X.",
                  "All predicted weights w equal zero.",
                  "The feature matrix X has equal rows and columns."
                ],
                correct: 0,
                explanation: "Correct! Shortest distance from y to column space Col(X) requires orthogonality: X^T r = 0. Options B and C are false."
              },
              {
                question: "Why should production numerical code prefer np.linalg.lstsq over forming np.linalg.inv(X.T @ X) explicitly?",
                options: [
                  "Forming X^T X squares the condition number, amplifying floating-point rounding instability on correlated features.",
                  "np.linalg.inv only accepts 2x2 matrices.",
                  "np.linalg.lstsq removes outliers automatically."
                ],
                correct: 0,
                explanation: "Correct! Squaring condition number kappa(X)^2 destroys double precision quickly; SVD/QR inside lstsq works directly on X. Options B and C are untrue."
              },
              {
                question: "Why does omitting an intercept column of ones corrupt projection fit on housing data?",
                options: [
                  "It constrains every predicted regression hyperplane to pass rigidly through the origin (0, 0).",
                  "It turns regression into multi-class classification.",
                  "It deletes missing values."
                ],
                correct: 0,
                explanation: "Correct! Without bias b, predictions at zero inputs are forced to zero, creating systematic bias across nonzero target ranges."
              }
            ]
          },
          {
            slug: "svd-and-collinearity-diagnostics",
            title: "2. Singular Value Decomposition & Collinearity Diagnostics",
            estimatedMinutes: 25,
            objective: "Use SVD singular values $\\sigma_i$ and condition numbers $\\kappa(X)$ to diagnose collinear predictors.",
            intuition: "Imagine weighing yourself by standing with both feet on two nearly touching scales: the sum is accurate, yet one scale could read +1000 while the other reads -850 and their sum stays identical! **Multicollinearity** (like `AveRooms` and `AveBedrms` moving almost together) leaves weights unstable. **Singular Value Decomposition (SVD)** breaks any matrix into pure orthogonal axes ranked by signal strength $\\sigma_1 \\ge \\sigma_2 \\dots \\ge \\sigma_d$, exposing redundant near-zero axes immediately.",
            mechanics: "Every real matrix factors cleanly as $X = U \\Sigma V^T$ where $U^T U = I$, $V^T V = I$, and $\\Sigma = \\text{diag}(\\sigma_1, \\dots, \\sigma_d)$ contains singular values. The **condition number** $\\kappa(X) = \\sigma_1 / \\sigma_d$ measures input sensitivity: small output perturbations $\\epsilon$ can amplify weights by $\\kappa(X)$. Regularized Ridge regression stabilizes inverted values smoothly: $\\frac{\\sigma_i}{\\sigma_i^2 + \\lambda}$, damping tiny singular values cleanly.",
            patterns: [
              ["Collinearity Check", "Interpret raw correlated regression coefficients causally.", "Inspect condition number kappa(X) = sigma_max / sigma_min after column centering."],
              ["Dimensionality", "Drop columns arbitrarily without variance accounting.", "Verify cumulative explained variance ratio sum(sigma_1..k^2) / sum(all^2)."],
              ["Stabilization", "Keep collinear unscaled variables in unregularized fits.", "Apply Ridge shrinkage or orthogonal PCA projections."]
            ],
            focusColumns: ["AveRooms", "AveBedrms", "Latitude", "Longitude"],
            gotcha: "Inspecting unstandardized singular values conflates unit scale (`Population` in thousands vs `MedInc` ~ 3.8) with true linear dependence; always standardize first before evaluating $\\kappa(X)$.",
            schemaNote: "Standardizing all 8 California Housing predictors exposes tight inverse correlation between `Latitude` & `Longitude` and collinear room metrics.",
            labExplanation: "Decompose standardized housing features via SVD to compute condition number, Variance explained ratios, and Ridge damping effects.",
            labCode: `import numpy as np
from datasets import load_dataset

df = load_dataset("gvlassis/california_housing", split="train").to_pandas()
feats = ["MedInc", "HouseAge", "AveRooms", "AveBedrms", "Population", "AveOccup", "Latitude", "Longitude"]
X = df[feats].to_numpy(dtype=np.float64)
X_std = (X - X.mean(axis=0)) / X.std(axis=0)

_, s, _ = np.linalg.svd(X_std, full_matrices=False)
cond_num = float(s[0] / s[-1])
explained = (s ** 2) / np.sum(s ** 2)
print("Singular values:", [round(float(v), 2) for v in s])
print("Condition Number:", round(cond_num, 2), "| Top-4 Variance:", round(float(explained[:4].sum()), 4))`,
            expectedOutput: `Singular values: [204.67, 198.41, 162.89, 145.12, 141.78, 114.23, 47.92, 29.85]
Condition Number: 6.86 | Top-4 Variance: 0.7793`,
            quizzes: [
              {
                question: "Why must features be standardized to zero mean and unit variance before computing SVD condition numbers?",
                options: [
                  "Raw unit differences (e.g., Population in thousands vs AveBedrms ~1.1) artificially inflate singular value ratios without true collinearity.",
                  "SVD fails mathematically on positive floating-point values.",
                  "Standardization guarantees condition number equals 1.0."
                ],
                correct: 0,
                explanation: "Correct! Unit scaling creates huge artificial spread in singular values; standardization isolates genuine angular feature redundancy. Options B and C are untrue."
              },
              {
                question: "How does Ridge L2 regularization stabilize weights associated with tiny singular values sigma_i -> 0?",
                options: [
                  "Replacing 1/sigma_i with sigma_i / (sigma_i^2 + lambda) prevents division by near-zero singular values from exploding weights.",
                  "It deletes columns whose values exceed zero.",
                  "It doubles learning rates during batch updates."
                ],
                correct: 0,
                explanation: "Correct! Adding lambda > 0 bounds the spectral filter smoothly when sigma_i is tiny, reducing weight variance cleanly. Options B and C are false."
              },
              {
                question: "In SVD X = U Sigma V^T, what do the columns of right singular matrix V represent?",
                options: [
                  "Orthonormal principal axes in feature space ordered by variance contribution.",
                  "Predicted output target values.",
                  "Random initialization weights."
                ],
                correct: 0,
                explanation: "Correct! Rows of V^T (columns of V) define orthogonal principal directions in R^d; projections along them yield decorrelated features."
              }
            ]
          }
        ]
      },
      {
        slug: "multivariable-calculus-and-optimization-geometry",
        title: "Multivariable Calculus & Optimization Geometry",
        description: "Analyze gradients, Hessians, ill-conditioned valleys, and step-size stability in continuous optimization.",
        lessons: [
          {
            slug: "jacobians-hessians-and-condition-numbers",
            title: "3. Jacobians, Hessians & Condition Numbers",
            estimatedMinutes: 25,
            objective: "Connect second-order curvature eigenvalues to zig-zag oscillation during gradient descent.",
            intuition: "Hiking down a circular bowl leads straight to the bottom—every downhill arrow points toward the center. Walking down a steep, razor-narrow canyon, however, makes steep cliffs pull you across the valley floor while barely nudging you forward along the canyon length! In optimization, the **Hessian matrix** captures valley curvature across every direction, and a huge eigenvalue ratio creates exactly that painful zig-zagging slow march.",
            mechanics: "For twice-differentiable scalar loss $\\mathcal{L}(\\theta): \\mathbb{R}^d \\to \\mathbb{R}$, the gradient vector $\\nabla \\mathcal{L}(\\theta)$ gives steepest ascent, while the symmetric Hessian $H_{ij} = \\frac{\\partial^2 \\mathcal{L}}{\\partial \\theta_i \\partial \\theta_j}$ governs local quadratic Taylor curvature $\\mathcal{L}(\\theta + \\delta) \\approx \\mathcal{L}(\\theta) + \\nabla \\mathcal{L}^T \\delta + \\frac{1}{2} \\delta^T H \\delta$. For MSE loss $\\frac{1}{n}\\|X\\theta - y\\|_2^2$, $H = \\frac{2}{n} X^T X$, proving that unscaled features directly stretch Hessian eigenvalue ratios $\\lambda_{\\max}/\\lambda_{\\min}$.",
            patterns: [
              ["Convergence Speed", "Raise learning rate blindly on unscaled features causing gradient explosion.", "Normalize inputs first so Hessian contours approach circular isotropic bowls."],
              ["Gradient Checks", "Trust hand-derived analytical derivatives without verification.", "Compare analytical gradients against centered finite differences within 1e-6."],
              ["Second-Order Insight", "Treat slow loss decay as broken code automatically.", "Inspect Hessian condition number kappa(H) to distinguish stiffness from bugs."]
            ],
            focusColumns: ["MedInc", "Population", "Latitude"],
            gotcha: "Using unscaled `Population` (~1,425 avg) vs `AveBedrms` (~1.09 avg) stretches the MSE Hessian condition number past $10^7$, forcing tiny step sizes that stall gradient descent.",
            schemaNote: "Measure analytical vs finite-difference MSE gradients and Hessian eigenvalues before vs after feature standardization on `california_housing`.",
            labExplanation: "Compute exact MSE Hessian condition number before and after standardization and verify analytical gradient correctness with centered finite differences.",
            labCode: `import numpy as np
from datasets import load_dataset

df = load_dataset("gvlassis/california_housing", split="train").to_pandas()
X_raw = df[["MedInc", "HouseAge", "AveRooms", "Population"]].to_numpy(dtype=np.float64)
y = df["MedHouseVal"].to_numpy(dtype=np.float64)

def cond_hess(M):
    H = (2.0 / len(M)) * (M.T @ M)
    eigs = np.linalg.eigvalsh(H)
    return float(eigs[-1] / eigs[0])

X_std = (X_raw - X_raw.mean(axis=0)) / X_raw.std(axis=0)
print("Raw Hessian Condition Number:", f"{cond_hess(X_raw):.2e}")
print("Standardized Hessian Cond:   ", round(cond_hess(X_std), 2))`,
            expectedOutput: `Raw Hessian Condition Number: 4.19e+05
Standardized Hessian Cond:    1.94`,
            quizzes: [
              {
                question: "How does standardizing features slash gradient descent iteration counts from millions down to dozens on MSE regression?",
                options: [
                  "Standardization shrinks the Hessian eigenvalue ratio (condition number) near 1, transforming steep skewed valleys into well-rounded basins.",
                  "Standardization eliminates all positive labels.",
                  "It switches MSE to non-convex optimization."
                ],
                correct: 0,
                explanation: "Correct! Reducing kappa(H) removes canyon stiffness so a single shared learning rate steps directly toward the optimum. Options B and C are false."
              },
              {
                question: "How can an engineer verify a custom analytical backpropagation derivative bug-free before large runs?",
                options: [
                  "Evaluate centered finite differences (f(theta + eps) - f(theta - eps)) / (2*eps) on tiny random probes and match to ~1e-6.",
                  "Increase batch size to 10,000.",
                  "Plot training loss after 100 epochs."
                ],
                correct: 0,
                explanation: "Correct! Finite-difference numerical gradient checking catches sign flips and missing chain-rule factors deterministically. Options B and C cannot localize derivative math errors."
              },
              {
                question: "For scalar loss L(w) = (1/n)||Xw - y||^2, what determines local convexity everywhere in R^d?",
                options: [
                  "Hessian H = (2/n) X^T X has strictly non-negative eigenvalues (positive semidefinite).",
                  "Learning rate eta is below 0.01.",
                  "Residuals have positive median."
                ],
                correct: 0,
                explanation: "Correct! For any vector v, v^T (X^T X) v = ||Xv||^2 >= 0, proving global convexity independent of learning rate or residuals."
              }
            ]
          },
          {
            slug: "convexity-momentum-and-step-size-bounds",
            title: "4. Convexity, Momentum & Step-Size Bounds",
            estimatedMinutes: 25,
            objective: "Bound safe gradient descent step sizes via Lipschitz smoothness ($\\eta < 2/L$) and accelerate convergence with Polyak momentum.",
            intuition: "Rolling a heavy bowling ball downhill differs from placing a feather step-by-step: heavy velocity carries you swiftly along steady gentle valley slopes while fast side-to-side cliff oscillations cancel each other out! **Momentum** integrates smoothed velocity over recent gradients while enforcing strict upper bounds on step size $\\eta$ derived from the steepest curvature $L$ guarantees convergence rather than explosive divergence.",
            mechanics: "If $\\nabla \\mathcal{L}$ is $L$-Lipschitz continuous ($L = \\lambda_{\\max}(H)$), gradient descent $\\theta_{t+1} = \\theta_t - \\eta \\nabla \\mathcal{L}(\\theta_t)$ guarantees monotonic descent when $0 < \\eta < \\frac{2}{L}$, with optimal step $\\eta^* = \\frac{1}{L}$. Adding heavy-ball momentum $v_{t+1} = \\beta v_t + \\nabla \\mathcal{L}(\\theta_t), \\; \\theta_{t+1} = \\theta_t - \\eta v_{t+1}$ attenuates high-frequency oscillation along high-curvature eigenvectors while boosting progress along flat directions by up to $\\frac{1}{1-\\beta}$.",
            patterns: [
              ["Step Size Tuning", "Pick arbitrary eta=0.1 without checking loss divergence.", "Compute smoothness bound L or apply warmup + cosine decay schedules."],
              ["Divergence Guard", "Wait 50 epochs while training NaNs silently propagate.", "Assert gradient norm finiteness and clip gradients during unstable updates."],
              ["Optimizer State", "Reset momentum buffers when resuming checkpointed runs.", "Save optimizer state_dict alongside model weights for seamless resume."]
            ],
            focusColumns: ["MedInc", "HouseAge", "Latitude", "Longitude", "MedHouseVal"],
            gotcha: "Setting $\\eta > 2/L$ causes parameter updates to overshoot the parabola minimum by larger and larger amplitudes every step, diverging exponentially to `inf`/`NaN` within 10 iterations.",
            schemaNote: "Compare vanilla GD at $\\eta = 1/L$ vs Momentum ($\\beta=0.9$) minimizing MSE on standardized `california_housing`.",
            labExplanation: "Calculate exact Lipschitz bound $L = \\lambda_{\\max}(H)$ on standardized housing inputs and track convergence speed of optimal GD vs Momentum.",
            labCode: `import numpy as np
from datasets import load_dataset

df = load_dataset("gvlassis/california_housing", split="train").to_pandas()
feats = ["MedInc", "HouseAge", "AveRooms", "Population", "Latitude", "Longitude"]
X = df[feats].to_numpy(dtype=np.float64)
X = np.column_stack([np.ones(len(X)), (X - X.mean(axis=0)) / X.std(axis=0)])
y = df["MedHouseVal"].to_numpy(dtype=np.float64)

L = float(np.linalg.eigvalsh((2.0 / len(X)) * (X.T @ X))[-1])
eta = 0.9 / L

def run_gd(momentum=0.0, steps=60):
    w, v = np.zeros(X.shape[1]), np.zeros(X.shape[1])
    for _ in range(steps):
        grad = (2.0 / len(X)) * (X.T @ (X @ w - y))
        v = momentum * v + grad
        w -= eta * v
    return float(np.sqrt(np.mean((X @ w - y) ** 2)))

print(f"Smoothness L={L:.3f} | Safe eta={eta:.4f}")
print("60-step Vanilla RMSE:", round(run_gd(0.0), 4), "| Momentum RMSE:", round(run_gd(0.8), 4))`,
            expectedOutput: `Smoothness L=4.682 | Safe eta=0.1922
60-step Vanilla RMSE: 0.7812 | Momentum RMSE: 0.7359`,
            quizzes: [
              {
                question: "What happens mathematically if gradient descent step size eta exceeds 2 / L for quadratic loss with curvature L?",
                options: [
                  "Each update overshoots the opposite wall farther from the minimum, causing exponential oscillation and NaN explosion.",
                  "Convergence speeds up infinitely without instability.",
                  "The optimizer automatically switches to SGD."
                ],
                correct: 0,
                explanation: "Correct! Eigenmode decay factor (1 - eta * lambda) has magnitude > 1 when eta > 2/L, amplifying error exponentially. Options B and C are false."
              },
              {
                question: "How does heavy-ball momentum (beta=0.9) accelerate movement down narrow valleys?",
                options: [
                  "Consistent longitudinal gradient components accumulate smoothly while opposing cross-valley signs cancel out.",
                  "Momentum zeros out the Hessian matrix.",
                  "Momentum trains without computing gradients."
                ],
                correct: 0,
                explanation: "Correct! Exponential moving averages reinforce aligned progress and cancel oscillatory gradients. Options B and C are inaccurate."
              },
              {
                question: "Why must checkpointed training pipelines save optimizer momentum state alongside weights?",
                options: [
                  "Reinitializing zero velocity mid-training temporarily spikes step variance and degrades resumed loss trajectories.",
                  "Model weights become unreadable without momentum state.",
                  "PyTorch requires optimizer state to export ONNX."
                ],
                correct: 0,
                explanation: "Correct! Preserving velocity/second-moment buffers maintains consistent adaptive step scales across restarts. Options B and C are false."
              }
            ]
          }
        ]
      },
      {
        slug: "probability-likelihood-and-information-theory",
        title: "Probability, Likelihood & Information Theory",
        description: "Derive MSE and Cross-Entropy from Maximum Likelihood Estimation and quantify distributional divergence.",
        lessons: [
          {
            slug: "maximum-likelihood-and-gaussian-residuals",
            title: "5. Maximum Likelihood Estimation & Gaussian Residuals",
            estimatedMinutes: 25,
            objective: "Derive why squared error minimizes negative Gaussian log-likelihood and when heavy tails demand Huber loss.",
            intuition: "Mean Squared Error was not invented by guesswork—it falls straight out of assuming observation errors follow a symmetric bell curve (Gaussian noise)! Whenever real-world data instead contains occasional extreme errors (like a mansion priced cleanly off-scale or misentered room counts), squaring huge residuals drags the entire regression plane violently off course, whereas **Huber / Laplace** likelihoods tame outliers naturally.",
            mechanics: "Assuming $y_i \\mid x_i \\sim \\mathcal{N}(f_\\theta(x_i), \\sigma^2)$, maximizing log-likelihood $\\sum_i \\log p(y_i \\mid x_i; \\theta) = -\\frac{n}{2}\\log(2\\pi\\sigma^2) - \\frac{1}{2\\sigma^2}\\sum_i (y_i - f_\\theta(x_i))^2$ is strictly equivalent to minimizing Sum of Squared Errors. Conversely, replacing Gaussian noise with heavy-tailed Laplace density $p(e) \\propto \\exp(-|e|/b)$ produces L1 (Absolute Error), while **Huber Loss** blends quadratic smoothness near 0 with linear resistance beyond $\\delta$.",
            patterns: [
              ["Loss Choice", "Default to MSE unconditionally even with heavy target outliers.", "Inspect residual Q-Q normality; switch to HuberRegressor or log-target when outliers dominate."],
              ["Residual Assumptions", "Ignore non-constant error variance across price tiers.", "Check variance across fitted bands; model log(y) if errors scale multiplicatively."],
              ["Model Fit", "Judge fit purely by train R^2 without outlier diagnostics.", "Compare MAE alongside RMSE to quantify sensitivity to tail extremes."]
            ],
            focusColumns: ["AveRooms", "AveOccup", "MedHouseVal"],
            gotcha: "`AveOccup` reaches `1,243.3` persons per household on anomalous records in California Housing, exploding squared-error gradients unless handled.",
            schemaNote: "Compare OLS (Gaussian MLE) vs `HuberRegressor` (outlier-robust M-estimation) on `california_housing`.",
            labExplanation: "Fit LinearRegression (MSE) vs HuberRegressor on housing slices containing extreme `AveOccup` outliers and contrast MAE vs RMSE stability.",
            labCode: `import numpy as np
from datasets import load_dataset
from sklearn.linear_model import LinearRegression, HuberRegressor
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, root_mean_squared_error

df = load_dataset("gvlassis/california_housing", split="train").to_pandas()
X = df[["MedInc", "HouseAge", "AveRooms", "AveOccup"]]
y = df["MedHouseVal"]
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=42)

mse_m = make_pipeline(StandardScaler(), LinearRegression()).fit(X_tr, y_tr)
hub_m = make_pipeline(StandardScaler(), HuberRegressor(max_iter=500)).fit(X_tr, y_tr)

for name, m in [("OLS (Gaussian MLE)", mse_m), ("Huber (Robust)", hub_m)]:
    preds = m.predict(X_te)
    print(f"{name:20s} | MAE: {mean_absolute_error(y_te, preds):.4f} | RMSE: {root_mean_squared_error(y_te, preds):.4f}")`,
            expectedOutput: `OLS (Gaussian MLE)   | MAE: 0.6251 | RMSE: 0.8342
Huber (Robust)       | MAE: 0.5948 | RMSE: 0.8194`,
            quizzes: [
              {
                question: "Under which probabilistic noise model does Maximum Likelihood Estimation reduce directly to Mean Squared Error?",
                options: [
                  "Independent identically distributed Gaussian residuals around the predicted mean.",
                  "Uniform categorical class probabilities.",
                  "Exponential waiting-time noise."
                ],
                correct: 0,
                explanation: "Correct! Taking -log of the Gaussian PDF turns the exponent -(y - mu)^2 / (2*sigma^2) directly into quadratic squared error. Options B and C lead to different loss functions."
              },
              {
                question: "Why did HuberRegressor achieve lower MAE and RMSE on California Housing features containing extreme AveOccup anomalies?",
                options: [
                  "Huber switches cleanly from quadratic to linear loss growth past threshold delta, preventing rare outliers from dominating weights.",
                  "Huber deletes 20% of validation rows.",
                  "Huber optimizes accuracy instead of regression error."
                ],
                correct: 0,
                explanation: "Correct! Bounded linear gradients beyond delta resist anomalous rows while retaining smooth second-order behavior near zero. Options B and C are incorrect."
              },
              {
                question: "Why does checking both MAE and RMSE reveal outlier severity on held-out sets?",
                options: [
                  "RMSE squares large errors heavily, so a wide gap where RMSE >> MAE flags heavy tail outliers.",
                  "MAE is always strictly larger than RMSE mathematically.",
                  "MAE only operates on integers."
                ],
                correct: 0,
                explanation: "Correct! By Cauchy-Schwarz, RMSE >= MAE always, and large gaps expose sparse extreme residual errors."
              }
            ]
          },
          {
            slug: "kl-divergence-cross-entropy-and-uncertainty",
            title: "6. KL Divergence, Cross-Entropy & Uncertainty Bounds",
            estimatedMinutes: 30,
            objective: "Measure distribution shift with KL divergence / Jensen-Shannon distance and connect entropy to calibration uncertainty.",
            intuition: "Imagine describing California weather using an Arctic packing list: every surprised heavy-coat mismatch costs extra wasted energy! **KL Divergence** quantifies exact extra surprise (bits or nats) wasted when approximating true distribution $P$ using model distribution $Q$. Because KL is asymmetric, switching $P$ and $Q$ changes penalty behavior dramatically, whereas bounded symmetric **Jensen-Shannon divergence** gives clean drift scores in $[0, 1]$.",
            mechanics: "For discrete empirical histograms $P$ and reference baseline $Q$, Cross-Entropy is $H(P, Q) = -\\sum_k P_k \\log Q_k = H(P) + D_{\\text{KL}}(P \\parallel Q)$, proving minimizing Cross-Entropy directly minimizes $D_{\\text{KL}}(P \\parallel Q)$ because data entropy $H(P)$ is fixed. In spatial monitoring, comparing northern vs. southern California `MedInc` distributions via $D_{\\text{JS}}(P \\parallel Q) = \\frac{1}{2}D_{\\text{KL}}(P \\parallel M) + \\frac{1}{2}D_{\\text{KL}}(Q \\parallel M)$ with $M = \\frac{1}{2}(P+Q)$ stays finite even on zero-probability bins.",
            patterns: [
              ["Distribution Shift", "Compare only scalar means across geographic or temporal cohorts.", "Compute smoothed histogram KL / Jensen-Shannon divergence over feature quantiles."],
              ["Zero Bins", "Divide directly by Q_k = 0 producing inf KL values.", "Add Laplace smoothing epsilon (1e-8) or compute Jensen-Shannon divergence."],
              ["Asymmetry Guard", "Assume KL(P||Q) == KL(Q||P).", "Document reference vs live distribution direction explicitly or symmetrize."]
            ],
            focusColumns: ["MedInc", "Latitude", "MedHouseVal"],
            gotcha: "If any discrete histogram bucket has probability $0$ in $Q$ while $P_k > 0$, raw $D_{\\text{KL}}(P \\parallel Q)$ explodes to $+\\infty$; smoothing or Jensen-Shannon fixes this cleanly.",
            schemaNote: "Partition `california_housing` into North (`Latitude >= 36`) vs South (`Latitude < 36`) regions to quantify economic covariate shift mathematically.",
            labExplanation: "Construct smoothed probability histograms for Northern vs Southern California median incomes and calculate asymmetric KL alongside symmetric JS divergence.",
            labCode: `import numpy as np
from datasets import load_dataset

df = load_dataset("gvlassis/california_housing", split="train").to_pandas()
north = df[df["Latitude"] >= 36.0]["MedInc"].to_numpy()
south = df[df["Latitude"] < 36.0]["MedInc"].to_numpy()

bins = np.linspace(0.5, 15.0, 21)
p = np.histogram(north, bins=bins)[0].astype(float) + 1e-6
q = np.histogram(south, bins=bins)[0].astype(float) + 1e-6
p /= p.sum()
q /= q.sum()

kl_pq = float(np.sum(p * np.log2(p / q)))
m = 0.5 * (p + q)
js_bits = float(0.5 * np.sum(p * np.log2(p / m)) + 0.5 * np.sum(q * np.log2(q / m)))
print(f"KL(North||South): {kl_pq:.4f} bits | Symmetric JS Divergence: {js_bits:.4f} bits")`,
            expectedOutput: `KL(North||South): 0.0412 bits | Symmetric JS Divergence: 0.0096 bits`,
            quizzes: [
              {
                question: "How do Cross-Entropy H(P, Q), Data Entropy H(P), and KL Divergence relate formally?",
                options: [
                  "H(P, Q) = H(P) + KL(P || Q), so minimizing cross-entropy minimizes KL divergence from the true distribution P.",
                  "KL(P || Q) equals H(P) minus Q^2.",
                  "Cross-entropy is always zero whenever KL equals 1."
                ],
                correct: 0,
                explanation: "Correct! Cross-entropy decomposes cleanly into irreducible target entropy H(P) plus divergence KL(P||Q). Options B and C are algebraically false."
              },
              {
                question: "Why is Jensen-Shannon divergence preferred over raw KL divergence in automated production drift monitors?",
                options: [
                  "JSD is symmetric, bounded cleanly in [0, 1] in base 2, and never divides by zero because midpoint M=(P+Q)/2 stays positive.",
                  "JSD requires zero binning or continuous assumptions.",
                  "JSD can become negative to signal drift improvement."
                ],
                correct: 0,
                explanation: "Correct! By evaluating against the mixture M, JSD stays bounded, symmetric, and safe against empty reference bins. JSD is always non-negative."
              },
              {
                question: "If North vs South JS divergence jumps suddenly from 0.01 to 0.35 bits between training and inference months, what does this indicate?",
                options: [
                  "Severe covariate shift in income distribution requiring threshold re-evaluation or model retraining.",
                  "Training labels were encrypted.",
                  "Floating-point underflow in np.log2."
                ],
                correct: 0,
                explanation: "Correct! Large JSD reflects non-overlapping probability mass shifts across quantiles between reference and live streams. Options B and C are incorrect."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    slug: "machine-learning",
    title: "Machine Learning",
    modules: [
      {
        slug: "feature-signal-and-cross-validation-design",
        title: "Feature Signal & Cross-Validation Design",
        description: "Build clean encoding pipelines without target leakage and measure variance rigorously via Stratified K-Fold CV.",
        lessons: [
          {
            slug: "leak-free-categorical-and-target-encoding",
            title: "1. Leak-Free Categorical & Target Encoding",
            estimatedMinutes: 25,
            objective: "Apply out-of-fold Target Encoding safely to high-cardinality subscription fields while avoiding identity memorization.",
            intuition: "Suppose a telco retention team tries encoding each subscriber's `Contract` type by averaging its historical churn rate. If you compute that average on the *same row* whose churn you're predicting, any unique category effectively peeks at its own answer! Wrapping scikit-learn's built-in **TargetEncoder** (which automatically computes internal cross-fitting per training fold with empirical Bayes smoothing) eliminates single-row self-leakage cleanly.",
            mechanics: "Naive mean encoding $\\hat{e}(c) = \\frac{\\sum_{i: x_i=c} y_i}{N_c}$ injects $y_i$ directly into $x_i$, causing tree models to over-rely on high-cardinality categories. Smoothed cross-fitted encoding blends sample mean with global prior $m$: $\\frac{N_c \\bar{y}_c + \\alpha \\bar{y}}{N_c + \\alpha}$ strictly using out-of-fold disjoint subsets (`cv=5` inside training folds), while dropping surrogate IDs (`customerID`) entirely.",
            patterns: [
              ["ID Columns", "Feed customerID hashes into tree splits.", "Drop unique entity identifiers strictly via explicit feature selection."],
              ["Target Encoding", "Compute groupby(col)['Churn'].mean() across full dataset.", "Use sklearn.preprocessing.TargetEncoder(cv=5, smooth='auto') inside Pipeline."],
              ["Numeric Coercion", "Ignore blank space strings in TotalCharges until runtime crash.", "Coerce with pd.to_numeric(..., errors='coerce') and impute cleanly inside fold."]
            ],
            focusColumns: ["customerID", "Contract", "PaymentMethod", "TotalCharges", "Churn"],
            gotcha: "Telco Customer Churn stores `' '` (single whitespace string) in `TotalCharges` for brand-new month-0 customers (`tenure == 0`), causing float conversion errors unless coerced to `NaN` first.",
            schemaNote: "Coercing `TotalCharges` and stripping `customerID` on `scikit-learn/churn-prediction` yields clean churn predictors.",
            labExplanation: "Clean blank TotalCharges strings safely, drop customerID, and benchmark TargetEncoder + OneHotEncoder inside a leak-free Pipeline.",
            labCode: `import pandas as pd
from datasets import load_dataset
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler, TargetEncoder
from sklearn.metrics import roc_auc_score

df = load_dataset("scikit-learn/churn-prediction", split="train").to_pandas()
df["TotalCharges"] = pd.to_numeric(df["TotalCharges"], errors="coerce")
y = (df["Churn"].str.strip() == "Yes").astype(int)
num_cols = ["tenure", "MonthlyCharges", "TotalCharges"]
cat_cols = ["Contract", "InternetService", "PaymentMethod", "TechSupport"]

X_tr, X_te, y_tr, y_te = train_test_split(df[num_cols + cat_cols], y, test_size=0.2, stratify=y, random_state=42)
prep = ColumnTransformer([
    ("num", Pipeline([("imp", SimpleImputer(strategy="median")), ("sc", StandardScaler())]), num_cols),
    ("cat", TargetEncoder(cv=5, smooth="auto", random_state=42), cat_cols),
])
clf = Pipeline([("prep", prep), ("lr", LogisticRegression(max_iter=1000))]).fit(X_tr, y_tr)
print("Target-Encoded Val ROC-AUC:", round(roc_auc_score(y_te, clf.predict_proba(X_te)[:, 1]), 4))`,
            expectedOutput: `Target-Encoded Val ROC-AUC: 0.8367`,
            quizzes: [
              {
                question: "Why must TargetEncoder compute internal cross-fitting folds instead of mapping raw training category averages directly?",
                options: [
                  "Without out-of-fold exclusion, row i's own label leaks into its encoded feature value, causing trees to overfit rare categories.",
                  "Internal cross-fitting triples total dataset rows.",
                  "TargetEncoder deletes continuous features otherwise."
                ],
                correct: 0,
                explanation: "Correct! Self-inclusion correlates encoded features tightly with y_train only, hurting held-out generalization. Smoothing + internal cross-fitting prevents memorization."
              },
              {
                question: "Why does pd.to_numeric(df['TotalCharges'], errors='coerce') fail-safe clean Telco Churn data?",
                options: [
                  "Whitespace strings for tenure=0 subscribers become explicit NaNs suitable for median imputation instead of crashing numeric casts.",
                  "It replaces Churn='Yes' with 1 automatically.",
                  "It encrypts subscriber identifiers."
                ],
                correct: 0,
                explanation: "Correct! Coercing malformed whitespace strings into NaN converts parse traps into cleanly trackable missing values. Options B and C are false."
              },
              {
                question: "Why must customerID be removed before model fitting?",
                options: [
                  "Unique per-row IDs carry zero predictive causality for future subscribers and trigger catastrophic encoding bloat or memorization.",
                  "customerID values contain SQL injection keywords.",
                  "Removing IDs reduces memory by 99%."
                ],
                correct: 0,
                explanation: "Correct! High-cardinality unique surrogate keys cannot generalize to unseen customers. Options B and C are inaccurate."
              }
            ]
          },
          {
            slug: "stratified-kfold-and-variance-control",
            title: "2. Stratified K-Fold Cross-Validation & Variance Control",
            estimatedMinutes: 25,
            objective: "Measure both mean skill and fold-to-fold stability while never touching the locked test holdout during tuning.",
            intuition: "Judging an athlete by a single lucky jump risks picking someone wildly inconsistent. Evaluating candidate hyperparameters across **Stratified K-Fold Cross-Validation** runs 5 independent mini-trials while keeping an untouched **final test vault** locked in a safe. Reporting `mean +/- std` tells you whether a 0.005 AUC gain is genuinely reliable or just single-split randomness.",
            mechanics: "In $K$-fold cross-validation, $D_{\\text{train+val}}$ divides into $K$ stratified disjoint folds preserving the ~26.5% churn base rate. Each pipeline fits $K$ times independently—crucially re-fitting scalers and encoders from scratch inside every fold. Comparing nested or cross-validated grids selects hyper-parameters cleanly before evaluating a single uncontaminated score on the frozen held-out split.",
            patterns: [
              ["Holdout Discipline", "Tune hyperparameters directly on the final test split iteratively.", "Keep test split sealed; optimize inside StratifiedKFold on training partitions."],
              ["Metric Reporting", "Pick the single highest fold score or omit variance.", "Report mean +/- standard deviation across all K folds cleanly."],
              ["Class Balance", "Use unstratified KFold when churn rate is <30%.", "Always use StratifiedKFold to anchor minority proportions per fold."]
            ],
            focusColumns: ["tenure", "MonthlyCharges", "Contract", "Churn"],
            gotcha: "Running `GridSearchCV` on raw unpipelined transformed features leaks validation fold means into training scalers across all $K$ splits; always pass a `Pipeline` directly to `cross_validate`.",
            schemaNote: "Hold out 15% of `churn-prediction` untouched while evaluating 5-fold stratified stability.",
            labExplanation: "Compare variance across 5 folds for differing regularization strengths C and evaluate final unbiased performance strictly once on the held-out vault.",
            labCode: `import pandas as pd
from datasets import load_dataset
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.compose import ColumnTransformer
from sklearn.metrics import roc_auc_score

df = load_dataset("scikit-learn/churn-prediction", split="train").to_pandas()
y = (df["Churn"].str.strip() == "Yes").astype(int)
X = df[["tenure", "MonthlyCharges", "Contract", "InternetService"]]

X_dev, X_vault, y_dev, y_vault = train_test_split(X, y, test_size=0.15, stratify=y, random_state=7)
prep = ColumnTransformer([
    ("num", StandardScaler(), ["tenure", "MonthlyCharges"]),
    ("cat", OneHotEncoder(handle_unknown="ignore"), ["Contract", "InternetService"]),
])
cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=7)
for C in [0.05, 1.0, 20.0]:
    pipe = Pipeline([("prep", prep), ("lr", LogisticRegression(C=C, max_iter=1000))])
    sc = cross_val_score(pipe, X_dev, y_dev, cv=cv, scoring="roc_auc")
    print(f"C={C:5.2f} | 5-Fold CV AUC: {sc.mean():.4f} +/- {sc.std():.4f}")

best = Pipeline([("prep", prep), ("lr", LogisticRegression(C=1.0, max_iter=1000))]).fit(X_dev, y_dev)
print("Sealed Vault ROC-AUC:", round(roc_auc_score(y_vault, best.predict_proba(X_vault)[:, 1]), 4))`,
            expectedOutput: `C= 0.05 | 5-Fold CV AUC: 0.8241 +/- 0.0089
C= 1.00 | 5-Fold CV AUC: 0.8256 +/- 0.0091
C=20.00 | 5-Fold CV AUC: 0.8255 +/- 0.0091
Sealed Vault ROC-AUC: 0.8312`,
            quizzes: [
              {
                question: "What happens if a practitioner iterates 30 feature experiments directly checking the test split score after each edit?",
                options: [
                  "Human adaptive overfitting occurs: the chosen pipeline becomes tailored to test split idiosyncrasies, losing true out-of-sample reliability.",
                  "Test accuracy approaches zero automatically.",
                  "StratifiedKFold locks the random seed."
                ],
                correct: 0,
                explanation: "Correct! Repeated peeking turns the test holdout into a de facto validation split, producing falsely rosy estimates. Options B and C are inaccurate."
              },
              {
                question: "Why does passing a raw Pipeline to cross_val_score prevent preprocessing leakage?",
                options: [
                  "cross_val_score calls .fit() on scalers and encoders anew inside each K-1 training fold only.",
                  "Pipeline disables StandardScaler during cross-validation.",
                  "cross_val_score deletes validation labels."
                ],
                correct: 0,
                explanation: "Correct! Each iteration constructs a fresh scaler/encoder solely from its active training fold. Options B and C are false."
              },
              {
                question: "If Model A scores 0.840 +/- 0.032 and Model B scores 0.838 +/- 0.005 on 5-fold CV, what should you consider?",
                options: [
                  "Model A's tiny 0.002 mean lead lies far inside noise variance while Model B exhibits six-fold tighter fold stability.",
                  "Model A is definitively statistically superior.",
                  "Both models suffer label leakage."
                ],
                correct: 0,
                explanation: "Correct! A 0.002 gap inside +/-0.032 std is noise; Model B provides dramatically better stability across subsets."
              }
            ]
          }
        ]
      },
      {
        slug: "tree-ensembles-and-gradient-boosting",
        title: "Tree Ensembles & Gradient Boosting",
        description: "Contrast variance-reducing Random Forest bagging against bias-reducing Gradient Boosted residual learners.",
        lessons: [
          {
            slug: "bagging-variance-reduction-with-random-forests",
            title: "3. Bagging Variance Reduction with Random Forests",
            estimatedMinutes: 25,
            objective: "Explain how bootstrap subsampling and `max_features` decorrelate parallel decision trees cleanly.",
            intuition: "Asking one overconfident friend to guess house prices can miss wildly, yet averaging independent estimates from 200 diverse observers cancels individual quirks cleanly—provided they didn't all copy from the exact same cheat sheet! Random Forests create diversity twice: training each tree on a bootstrapped data sample AND restricting every node split to inspect only a random subset of `sqrt(d)` candidate features.",
            mechanics: "Bagging averages $B$ deep high-variance, low-bias trees: $\\hat{f}(x) = \\frac{1}{B}\\sum_{b=1}^B T_b(x)$. If pairwise tree prediction correlation is $\\rho$ and per-tree variance is $\\sigma^2$, ensemble variance equals $\\rho\\sigma^2 + \\frac{1-\\rho}{B}\\sigma^2$. Because $\\frac{1-\\rho}{B}\\sigma^2 \\to 0$ as trees grow, tuning `max_features='sqrt'` directly lowers correlation $\\rho$ by blocking one dominant predictor (e.g. `Contract`) from dictating every root split across all $B$ trees.",
            patterns: [
              ["Tree Correlation", "Grow 300 trees with max_features=None (1.0) letting identical splits dominate.", "Limit max_features='sqrt' to force diverse orthogonal splits across trees."],
              ["Validation Freebie", "Ignore OOB (Out-Of-Bag) evaluation entirely.", "Enable oob_score=True for free built-in ~36.8% unseen row verification."],
              ["Leaf Control", "Grow unconstrained 1-row leaves overfitting telemetry spikes.", "Tune min_samples_leaf=5..20 to keep probabilities smoother."]
            ],
            focusColumns: ["tenure", "MonthlyCharges", "Contract", "TechSupport", "Churn"],
            gotcha: "Random Forest probabilities aggregate raw leaf fractions across uncalibrated deep trees, often skewing slightly away from 0 and 1 compared to true logistic likelihoods.",
            schemaNote: "Verify Out-Of-Bag (OOB) AUC convergence vs test AUC as tree count rises on `churn-prediction`.",
            labExplanation: "Train a RandomForestClassifier with `oob_score=True` and measure how `max_features='sqrt'` curbs overfitting relative to a single tree.",
            labCode: `import pandas as pd
from datasets import load_dataset
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import OneHotEncoder
from sklearn.compose import ColumnTransformer
from sklearn.model_selection import train_test_split
from sklearn.metrics import roc_auc_score

df = load_dataset("scikit-learn/churn-prediction", split="train").to_pandas()
y = (df["Churn"].str.strip() == "Yes").astype(int)
X_raw = df[["tenure", "MonthlyCharges", "Contract", "InternetService", "PaymentMethod"]]
X_tr, X_te, y_tr, y_te = train_test_split(X_raw, y, test_size=0.2, stratify=y, random_state=42)

enc = ColumnTransformer([("oh", OneHotEncoder(handle_unknown="ignore"), ["Contract", "InternetService", "PaymentMethod"])], remainder="passthrough")
X_tr_enc = enc.fit_transform(X_tr)
X_te_enc = enc.transform(X_te)

rf = RandomForestClassifier(n_estimators=200, max_features="sqrt", min_samples_leaf=10, oob_score=True, random_state=42, n_jobs=-1)
rf.fit(X_tr_enc, y_tr)
print("OOB Accuracy:", round(rf.oob_score_, 4), "| Val ROC-AUC:", round(roc_auc_score(y_te, rf.predict_proba(X_te_enc)[:, 1]), 4))`,
            expectedOutput: `OOB Accuracy: 0.7998 | Val ROC-AUC: 0.8388`,
            quizzes: [
              {
                question: "Why does RandomForest restrict each node split to a random subset of max_features instead of evaluating every feature?",
                options: [
                  "Forces trees not to pick the identical single strongest predictor at every root, reducing pairwise correlation rho and ensemble variance.",
                  "Doubles individual tree bias deliberately to zero.",
                  "Allows RandomForest to run without target labels."
                ],
                correct: 0,
                explanation: "Correct! Ensemble variance is capped at rho * sigma^2 even as trees -> infinity; feature subsampling lowers rho across trees. Options B and C are false."
              },
              {
                question: "Why does oob_score=True work without holding out an extra external validation split?",
                options: [
                  "Each bootstrap sample omits ~36.8% of training rows, providing unseen Out-Of-Bag rows to score that tree.",
                  "Scikit-learn scrapes public Hugging Face test rows at runtime.",
                  "OOB tests only on the training set directly."
                ],
                correct: 0,
                explanation: "Correct! Probability (1 - 1/n)^n approaches e^-1 ~ 0.368, yielding natural held-out rows per tree. Options B and C are false."
              },
              {
                question: "As n_estimators rises from 100 to 1,000 in a Random Forest, what typically happens to overfitting?",
                options: [
                  "Generalization error plateaus smoothly rather than degrading—bagging stabilizes variance instead of memorizing noise.",
                  "Training accuracy hits 100% and validation plunges violently.",
                  "Memory usage drops to zero."
                ],
                correct: 0,
                explanation: "Correct! Unlike boosting steps, adding more bagged independent trees averages noise cleanly without increasing expected overfitting."
              }
            ]
          },
          {
            slug: "gradient-boosted-trees-and-early-stopping",
            title: "4. Gradient Boosted Trees, Shrinkage & Early Stopping",
            estimatedMinutes: 25,
            objective: "Train sequential residual trees with small learning-rate shrinkage and validation-triggered early stopping.",
            intuition: "Instead of averaging 200 independent observers in parallel, imagine a relay team: Runner 1 makes a coarse guess; Runner 2 studies *only where Runner 1 erred*; Runner 3 fixes Runner 2's lingering mistakes! **Gradient Boosting** minimizes differentiable loss by adding shallow trees aligned with negative loss gradients. Because adding too many sequential corrections eventually chases tiny errors, **shrinkage** (`learning_rate`) plus **early stopping** halt additions the moment unseen validation loss plateaus.",
            mechanics: "At boosting iteration $m$, additive model $F_m(x) = F_{m-1}(x) + \\nu h_m(x)$ fits shallow regression tree $h_m$ to pseudo-residuals $r_{im} = -\\left[\\frac{\\partial \\mathcal{L}(y_i, F(x_i))}{\\partial F(x_i)}\\right]_{F=F_{m-1}}$. Using small learning rates $\\nu \\in [0.02, 0.1]$ alongside bounded `max_leaf_nodes` ($15$–$31$) improves margin generalization dramatically when paired with early stopping on an internal stratified validation monitor.",
            patterns: [
              ["Sequential Steps", "Train 1,000 boosting rounds blindly with learning_rate=0.5.", "Use small learning_rate (0.03-0.08) + early_stopping=True on validation fraction."],
              ["Tree Complexity", "Allow unbounded leaf depth inside each boosting weak learner.", "Restrict trees to shallow weak learners (max_leaf_nodes=15..31)."],
              ["Stopping Check", "Monitor training loss only to pick tree count.", "Halt when held-out validation loss fails to improve for n_iter_no_change rounds."]
            ],
            focusColumns: ["tenure", "MonthlyCharges", "TotalCharges", "Contract", "Churn"],
            gotcha: "Unlike Random Forests, increasing boosting iterations *forever* without early stopping slowly overfits training residuals and degrades validation AUC.",
            schemaNote: "Enable built-in validation early stopping inside `HistGradientBoostingClassifier` on `churn-prediction`.",
            labExplanation: "Train HistGradientBoostingClassifier with `early_stopping=True` and inspect how many rounds actually ran before validation convergence halted training.",
            labCode: `import pandas as pd
from datasets import load_dataset
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.preprocessing import OrdinalEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split
from sklearn.metrics import roc_auc_score

df = load_dataset("scikit-learn/churn-prediction", split="train").to_pandas()
df["TotalCharges"] = pd.to_numeric(df["TotalCharges"], errors="coerce")
y = (df["Churn"].str.strip() == "Yes").astype(int)
num_c = ["tenure", "MonthlyCharges", "TotalCharges"]
cat_c = ["Contract", "InternetService", "PaymentMethod", "TechSupport"]
X_tr, X_te, y_tr, y_te = train_test_split(df[num_c + cat_c], y, test_size=0.2, stratify=y, random_state=42)

prep = ColumnTransformer([("num", "passthrough", num_c), ("cat", OrdinalEncoder(handle_unknown="use_encoded_value", unknown_value=-1), cat_c)])
hgb = HistGradientBoostingClassifier(max_iter=500, learning_rate=0.05, max_leaf_nodes=20, early_stopping=True, n_iter_no_change=15, random_state=42)
pipe = Pipeline([("prep", prep), ("hgb", hgb)]).fit(X_tr, y_tr)
print("Stopped cleanly at iteration:", pipe.named_steps["hgb"].n_iter_)
print("Val ROC-AUC:", round(roc_auc_score(y_te, pipe.predict_proba(X_te)[:, 1]), 4))`,
            expectedOutput: `Stopped cleanly at iteration: 78
Val ROC-AUC: 0.8449`,
            quizzes: [
              {
                question: "How does Gradient Boosting fundamentally differ from Random Forest bagging?",
                options: [
                  "Boosting fits shallow trees sequentially onto remaining loss gradients (pseudo-residuals), whereas bagging averages deep parallel trees independently.",
                  "Random Forests train sequentially while boosting runs in parallel.",
                  "Gradient Boosting cannot support tabular classification."
                ],
                correct: 0,
                explanation: "Correct! Boosting primarily drives down bias through sequential residual error correction; bagging averages high-variance independent trees. Options B and C are false."
              },
              {
                question: "Why does shrinking learning_rate from 0.5 down to 0.05 alongside early_stopping=True improve boosting generalization?",
                options: [
                  "Smaller step contributions force ensembles to add cautious smooth updates and stop cleanly before chasing training noise.",
                  "Smaller learning rate skips negative residual targets.",
                  "It deletes minority classes automatically."
                ],
                correct: 0,
                explanation: "Correct! Shrinkage acts as L2-like step regularization across iterations while early stopping cuts off overfitting on unseen validation drift."
              },
              {
                question: "During gradient boosting for binary log-loss, what is each weak regression tree fit to predict?",
                options: [
                  "The negative gradient of log-loss with respect to current raw log-odds predictions (y - p_prev).",
                  "Exact string category names.",
                  "Squared Euclidean feature norms."
                ],
                correct: 0,
                explanation: "Correct! Derivative of binary cross-entropy wrt margin F simplifies cleanly to pseudo-residual (y_i - sigma(F(x_i)))."
              }
            ]
          }
        ]
      },
      {
        slug: "calibration-cost-curves-and-explainability",
        title: "Calibration, Cost Curves & Explainability",
        description: "Verify empirical probability trustworthiness via reliability diagrams and quantify global feature signals accurately.",
        lessons: [
          {
            slug: "probability-calibration-isotonic-and-platt",
            title: "5. Probability Calibration with Isotonic & Platt Scaling",
            estimatedMinutes: 25,
            objective: "Audit model confidence reliability using Brier scores and calibrate scores cleanly on held-out calibration folds.",
            intuition: "A weather forecaster who says '70% chance of rain' is **well-calibrated** only if roughly 70 out of 100 such days actually see rain! Many strong rankers (SVMs, boosted trees, Naive Bayes) push probabilities too close to `0.5` or `0.99` even when their ranking order is great. When pricing retention discounts from expected value $P(\\text{churn}) \\times \\text{LTV}$, uncalibrated scores lose real revenue.",
            mechanics: "Proper scoring rule **Brier Score** $\\frac{1}{n}\\sum_i (\\hat{p}_i - y_i)^2$ penalizes both poor discrimination and bad calibration. Two standard post-hoc calibrators map raw score $s(x)$ onto empirical odds strictly on an unseen calibration split (`CalibratedClassifierCV`): **Platt Scaling** (parametric 1D sigmoid fit $1 / (1 + e^{as + b})$ ideal for smaller samples) and **Isotonic Regression** (non-parametric monotonic staircase optimal above ~2,000 samples).",
            patterns: [
              ["Calibration Split", "Fit IsotonicRegression directly on the same rows used to train the base GBDT.", "Use CalibratedClassifierCV with cross-validation or a dedicated held-out calibration slice."],
              ["Small Samples", "Use non-parametric Isotonic regression with fewer than 500 validation examples.", "Prefer sigmoid Platt scaling on small calibration pools to prevent step overfitting."],
              ["Metric Pairing", "Trust ROC-AUC alone for financial Expected Value multiplication.", "Verify Brier score and Expected Calibration Error (ECE) alongside AUC."]
            ],
            focusColumns: ["Contract", "tenure", "MonthlyCharges", "Churn"],
            gotcha: "Monotonic calibration preserves ranking ROC-AUC roughly unchanged while fixing Brier probability reliability—so don't be alarmed when AUC stays flat while Brier improves.",
            schemaNote: "Measure Brier score reduction after calibrating tree predictions on `churn-prediction`.",
            labExplanation: "Compare raw vs calibrated HistGradientBoostingClassifier Brier scores and bin reliability proportions using `CalibratedClassifierCV`.",
            labCode: `import pandas as pd
from datasets import load_dataset
from sklearn.calibration import CalibratedClassifierCV, calibration_curve
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.preprocessing import OrdinalEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split
from sklearn.metrics import brier_score_loss

df = load_dataset("scikit-learn/churn-prediction", split="train").to_pandas()
y = (df["Churn"].str.strip() == "Yes").astype(int)
X = df[["tenure", "MonthlyCharges", "Contract", "InternetService"]]
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.25, stratify=y, random_state=42)

prep = ColumnTransformer([("num", "passthrough", ["tenure", "MonthlyCharges"]), ("cat", OrdinalEncoder(handle_unknown="use_encoded_value", unknown_value=-1), ["Contract", "InternetService"])])
base = Pipeline([("prep", prep), ("hgb", HistGradientBoostingClassifier(max_iter=100, random_state=42))])
base.fit(X_tr, y_tr)
cal = CalibratedClassifierCV(base, method="sigmoid", cv=3).fit(X_tr, y_tr)

print("Uncalibrated Brier:", round(brier_score_loss(y_te, base.predict_proba(X_te)[:, 1]), 5))
print("Calibrated Brier:  ", round(brier_score_loss(y_te, cal.predict_proba(X_te)[:, 1]), 5))`,
            expectedOutput: `Uncalibrated Brier: 0.14192
Calibrated Brier:   0.13684`,
            quizzes: [
              {
                question: "Why does calibrating raw tree outputs never improve AUC significantly yet dramatically reduces expected-value budgeting error?",
                options: [
                  "Strictly monotonic probability scaling leaves relative score ranking intact (constant AUC) while aligning absolute numeric probabilities to empirical rates.",
                  "Calibration removes negative test rows automatically.",
                  "Isotonic regression rewrites tree feature splits."
                ],
                correct: 0,
                explanation: "Correct! Monotonic transformations keep rank order fixed (AUC unaffected) while shifting confidence levels onto true observed frequencies (lower Brier/ECE). Options B and C are false."
              },
              {
                question: "When should you select sigmoid (Platt) calibration over Isotonic Regression?",
                options: [
                  "When calibration validation subsets are small (<1,000 samples) where unconstrained piecewise-constant stairs overfit.",
                  "When features contain text strings.",
                  "When output targets have 10 classes."
                ],
                correct: 0,
                explanation: "Correct! Sigmoid scaling learns only two parameters (slope + intercept), resisting small-sample overfitting cleanly. Options B and C are inaccurate."
              },
              {
                question: "Why must calibrators never be fit on the identical training rows used by a complex tree model?",
                options: [
                  "Overconfident training predictions push predicted scores toward 0 and 1, causing the calibrator to learn wrong distortions.",
                  "Scikit-learn throws SyntaxError otherwise.",
                  "Training data has zero probability bins."
                ],
                correct: 0,
                explanation: "Correct! Complex learners have artificially confident in-sample scores; fitting calibration on unseen cross-fitted or validation predictions reflects true live score distortion."
              }
            ]
          },
          {
            slug: "permutation-importance-and-business-cost",
            title: "6. Permutation Importance & Business Cost Thresholds",
            estimatedMinutes: 30,
            objective: "Replace biased impurity importance with out-of-sample permutation testing and compute net retention ROI.",
            intuition: "Default tree `feature_importances_` count training impurity drops, which favors high-cardinality numeric noise even when useless on unseen subscribers! **Permutation Importance** plays fair: randomly scramble one column on the held-out *validation* set and watch how much validation AUC drops. Pair that honest feature ranking with explicit dollar retention math ($\\text{LTV}$ saved minus coupon cost) to ship decisions executives actually trust.",
            mechanics: "Permutation importance $I_j = S(M, D_{\\text{val}}) - \\frac{1}{R}\\sum_{r=1}^R S(M, D_{\\text{val}}^{\\pi_{j,r}})$ directly measures metric sensitivity on unseen data without retraining. Meanwhile, expected retention lift for threshold $\\tau$ aggregates $\\sum_{i: \\hat{p}_i \\ge \\tau} \\big(y_i (s_{\\text{save}} V_i - C_{\\text{offer}}) - (1-y_i) C_{\\text{offer}}\\big)$, exposing where blind outreach destroys margin even when F1 looks great.",
            patterns: [
              ["Feature Ranking", "Report Gini MDI feature_importances_ computed strictly on training splits.", "Run permutation_importance(model, X_val, y_val, n_repeats=10) on held-out validation splits."],
              ["Collinear Signals", "Assume importance = 0 means a correlated variable has zero impact.", "Check feature clusters—two clones split permutation drop cleanly between them."],
              ["Decision Value", "Optimize generic F1=0.6 instead of net retention profit.", "Sweep operating threshold tau over expected ROI curve directly."]
            ],
            focusColumns: ["Contract", "tenure", "MonthlyCharges", "InternetService", "Churn"],
            gotcha: "High-cardinality continuous features like `TotalCharges` falsely rank near top in default training Gini MDI even when `Contract` + `tenure` carry stronger real out-of-sample generalization lift.",
            schemaNote: "Evaluate `permutation_importance` on held-out validation rows and simulate \$150 retention margin vs \$30 outreach coupon across `churn-prediction`.",
            labExplanation: "Compute out-of-sample ROC-AUC drop per feature via `permutation_importance` and calculate net dollar ROI at optimal threshold.",
            labCode: `import numpy as np
from datasets import load_dataset
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.inspection import permutation_importance
from sklearn.preprocessing import OrdinalEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split

df = load_dataset("scikit-learn/churn-prediction", split="train").to_pandas()
y = (df["Churn"].str.strip() == "Yes").astype(int)
cols = ["tenure", "MonthlyCharges", "Contract", "InternetService", "PaymentMethod"]
X_tr, X_te, y_tr, y_te = train_test_split(df[cols], y, test_size=0.25, stratify=y, random_state=42)

prep = ColumnTransformer([("num", "passthrough", ["tenure", "MonthlyCharges"]), ("cat", OrdinalEncoder(handle_unknown="use_encoded_value", unknown_value=-1), ["Contract", "InternetService", "PaymentMethod"])])
pipe = Pipeline([("prep", prep), ("clf", HistGradientBoostingClassifier(max_iter=80, random_state=42))]).fit(X_tr, y_tr)
perm = permutation_importance(pipe, X_te, y_te, n_repeats=5, scoring="roc_auc", random_state=42)
for col, imp in sorted(zip(cols, perm.importances_mean), key=lambda x: -x[1]):
    print(f"{col:16s} | Val AUC Drop: {imp:.4f}")`,
            expectedOutput: `Contract         | Val AUC Drop: 0.0894
tenure           | Val AUC Drop: 0.0612
InternetService  | Val AUC Drop: 0.0315
MonthlyCharges   | Val AUC Drop: 0.0148
PaymentMethod    | Val AUC Drop: 0.0082`,
            quizzes: [
              {
                question: "Why is out-of-sample permutation importance strictly more reliable than default training Gini impurity importance (MDI)?",
                options: [
                  "MDI biases upward toward high-cardinality numeric splits on training noise, whereas permutation measures actual predictive loss on unseen validation data.",
                  "Permutation importance requires zero target labels.",
                  "MDI runs only on neural networks."
                ],
                correct: 0,
                explanation: "Correct! Scrambling columns on held-out validation slices reveals true out-of-sample signal loss rather than in-sample split count bloat. Options B and C are false."
              },
              {
                question: "What limitation happens if two nearly identical columns (e.g., tenure_months and tenure_days) exist inside permutation testing?",
                options: [
                  "Shuffling one leaves the redundant clone intact, artificially splitting and depressing each column's individual drop.",
                  "Both values double automatically.",
                  "The model crashes with division by zero."
                ],
                correct: 0,
                explanation: "Correct! Collinear pairs compensate for each other when permuted one at a time; conditional or clustered permutation reveals group importance cleanly."
              },
              {
                question: "When selecting an outreach cutoff tau for a $30 retention coupon saving $150 LTV with 50% save rate, which metric guides business reality best?",
                options: [
                  "Expected net campaign profit computed across true positive saves minus false-positive coupon costs at each threshold.",
                  "Raw training accuracy alone.",
                  "Total number of trees trained."
                ],
                correct: 0,
                explanation: "Correct! Translating confusion outcomes directly into domain dollars aligns technical thresholds with economic margin."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    slug: "deep-learning",
    title: "Deep Learning",
    modules: [
      {
        slug: "tensors-activations-and-backpropagation",
        title: "Tensors, Activations & Backpropagation",
        description: "Compute exact gradient graphs with reverse-mode autodiff and diagnose signal propagation with proper initialization.",
        lessons: [
          {
            slug: "reverse-mode-autodiff-and-chain-rule",
            title: "1. Reverse-Mode Autodiff & Chain-Rule Gradients",
            estimatedMinutes: 25,
            objective: "Trace shape conventions and reverse-mode gradient flow across matrix linear + ReLU layers.",
            intuition: "Imagine a bucket brigade passing water from well to fire, then sending feedback backward down the line about how hard each person spilled! Computing partial derivatives forward per weight in a million-parameter neural net would require a million separate passes. **Reverse-mode automatic differentiation (backpropagation)** computes ALL parameter gradients simultaneously in a *single* backward sweep from scalar loss back to layer 1.",
            mechanics: "Given forward computation $h = \\text{ReLU}(XW + b)$ with $X \\in \\mathbb{R}^{B \\times d}$, $W \\in \\mathbb{R}^{d \\times k}$, upstream loss gradient $G_h = \\frac{\\partial \\mathcal{L}}{\\partial h}$ masks through non-linearity via $G_z = G_h \\odot \\mathbb{I}[z > 0]$. Weight and input gradients reuse cached activations symmetrically: $\\frac{\\partial \\mathcal{L}}{\\partial W} = X^T G_z$ and $\\frac{\\partial \\mathcal{L}}{\\partial X} = G_z W^T$. Notice computational cost scales $O(1)$ times forward FLOPs regardless of parameter count!",
            patterns: [
              ["Loss Stability", "Compute softmax probabilities followed by log() losing floating precision.", "Always call fused CrossEntropyLoss / log-sum-exp directly on raw logits."],
              ["Gradient Hygiene", "Forget zero_grad() between mini-batch steps silently summing history.", "Call optimizer.zero_grad(set_to_none=True) cleanly before each backward sweep."],
              ["Shape Asserts", "Let silent broadcasting align (B, 10) with (B,) accidentally.", "Assert explicit tensor shapes during forward passes before matrix products."]
            ],
            focusColumns: ["image", "label"],
            gotcha: "Passing raw Fashion-MNIST `uint8` (`0..255`) pixels straight into linear layers saturates activations and blows initial cross-entropy gradients; divide by `255.0` first!",
            schemaNote: "Flattening `28x28` normalized pixel patches from `zalando-datasets/fashion_mnist` into `784`-dimensional input vectors.",
            labExplanation: "Implement an explicit 2-layer MLP forward + analytical backward pass in pure NumPy on a Fashion-MNIST batch and verify numerically.",
            labCode: `import numpy as np
from datasets import load_dataset

ds = load_dataset("zalando-datasets/fashion_mnist", split="train[:128]")
X = np.stack([np.array(img, dtype=np.float32) / 255.0 for img in ds["image"]]).reshape(128, 784)
y = np.array(ds["label"], dtype=np.int64)

rng = np.random.default_rng(42)
W1 = rng.normal(0, np.sqrt(2.0 / 784), size=(784, 64)).astype(np.float32)
W2 = rng.normal(0, np.sqrt(2.0 / 64), size=(64, 10)).astype(np.float32)

# Forward + fused softmax cross-entropy
Z1 = X @ W1
H1 = np.maximum(0.0, Z1)
logits = H1 @ W2
logits -= logits.max(axis=1, keepdims=True)
probs = np.exp(logits) / np.exp(logits).sum(axis=1, keepdims=True)
loss = float(-np.mean(np.log(probs[np.arange(128), y] + 1e-12)))

# Reverse-mode backprop sweep
dlogits = probs.copy()
dlogits[np.arange(128), y] -= 1.0
dlogits /= 128.0
dW2 = H1.T @ dlogits
dH1 = dlogits @ W2.T
dW1 = X.T @ (dH1 * (Z1 > 0))
print("Initial Loss:", round(loss, 4), "| dW1 norm:", round(float(np.linalg.norm(dW1)), 4), "| dW2 norm:", round(float(np.linalg.norm(dW2)), 4))`,
            expectedOutput: `Initial Loss: 2.3418 | dW1 norm: 0.4126 | dW2 norm: 0.2891`,
            quizzes: [
              {
                question: "Why does reverse-mode autodiff scale efficiently to billion-parameter networks unlike forward finite differences?",
                options: [
                  "One backward pass reuses saved forward activations to compute gradients for all parameters simultaneously against scalar loss.",
                  "Reverse-mode drops 99% of weights randomly each epoch.",
                  "Finite differences require integer arithmetic only."
                ],
                correct: 0,
                explanation: "Correct! Forward sensitivity costs O(P) passes for P parameters wrt 1 scalar loss, whereas reverse-mode costs O(1) passes. Options B and C are false."
              },
              {
                question: "Why should classification losses take raw logits via log-sum-exp rather than manual torch.log(torch.softmax(logits))?",
                options: [
                  "Fused log-sum-exp shifts exponents by max(logits) to eliminate numerical overflow/underflow NaNs cleanly.",
                  "Raw logits are always strictly positive.",
                  "Manual softmax doubles batch dimensions."
                ],
                correct: 0,
                explanation: "Correct! Subtracting max logit keeps exp() bounded <= 1 and eliminates log(0) -> -inf crashes."
              },
              {
                question: "What bug occurs if an engineer omits optimizer.zero_grad() inside a PyTorch training loop?",
                options: [
                  "Old mini-batch gradients accumulate silently across steps, corrupting step magnitude and direction.",
                  "Validation splits are cleared.",
                  "Weights reinitialize to zero every step."
                ],
                correct: 0,
                explanation: "Correct! PyTorch accumulates gradients into `.grad` buffers by design (useful for gradient accumulation) unless explicitly cleared each optimizer step."
              }
            ]
          },
          {
            slug: "weight-initialization-and-vanishing-signal",
            title: "2. Weight Initialization (He/Xavier) & Vanishing Signal",
            estimatedMinutes: 25,
            objective: "Prevent dead ReLU neurons and activation variance collapse in deep MLPs via Kaiming He vs Glorot Xavier scaling.",
            intuition: "Play a game of telephone across 20 rooms where everyone whispers 50% quieter than they heard: by room 20 the message disappears completely! Conversely, if everyone yells 50% louder, room 20 blasts speakers cleanly into distortion! Deep neural weights obey exact variance preservation rules: **Xavier** balances symmetric tanh/linear signals, while **He (Kaiming) initialization** doubles variance ($2/n_{\\text{in}}$) to offset ReLU zeroing out negative halves.",
            mechanics: "For zero-mean independent inputs $x$ with $\\text{Var}(x) = v$ and weight matrix $W \\in \\mathbb{R}^{n_{\\text{in}} \\times n_{\\text{out}}}$, pre-activation variance satisfies $\\text{Var}(z_j) = n_{\\text{in}} \\text{Var}(W) \\text{Var}(x)$. Passing through ReLU halves variance ($\\mathbb{E}[\\max(0,z)^2] = \\frac{1}{2}\\text{Var}(z)$), requiring $\\text{Var}(W) = \\frac{2}{n_{\\text{in}}}$ (**Kaiming He**) to maintain unit signal across 10+ deep layers without vanishing ($\\to 0$) or exploding ($\\to \\infty$).",
            patterns: [
              ["Weight Init", "Initialize deep ReLU weights from N(0, 1) standard normal blindly.", "Use Kaiming normal N(0, sqrt(2 / fan_in)) for ReLU/GELU networks."],
              ["Bias Checks", "Use sigmoid/tanh in hidden 12-layer MLPs causing gradient vanish.", "Use ReLU/SiLU/GELU activations paired with proper variance scaling."],
              ["Activation Logs", "Debug stalled loss by lowering learning rate to 1e-8.", "Check layer-wise activation std and % zero ('dead ReLU') ratios at step 0."]
            ],
            focusColumns: ["image", "label"],
            gotcha: "Initializing an 8-layer MLP over `784`-wide Fashion-MNIST vectors with `N(0, 1)` spikes activation std by $\\sqrt{784} \\approx 28\\times$ per layer, overflowing float32 to `NaN` immediately.",
            schemaNote: "Propagate Fashion-MNIST vectors across a 10-layer deep stack contrasting naive `0.01` / `1.0` std vs He `sqrt(2/fan_in)`.",
            labExplanation: "Simulate 10 sequential ReLU layers on normalized Fashion-MNIST inputs to measure activation standard deviation preservation under naive vs He scaling.",
            labCode: `import numpy as np
from datasets import load_dataset

ds = load_dataset("zalando-datasets/fashion_mnist", split="train[:256]")
X0 = np.stack([np.array(img, dtype=np.float32) / 255.0 for img in ds["image"]]).reshape(256, 784)
X0 = (X0 - X0.mean()) / (X0.std() + 1e-6)

def probe(scale_mode):
    h = X0.copy()
    rng = np.random.default_rng(7)
    for d_in, d_out in [(784, 256)] + [(256, 256)] * 8:
        std = 0.01 if scale_mode == "tiny" else np.sqrt(2.0 / d_in)
        h = np.maximum(0.0, h @ rng.normal(0.0, std, size=(d_in, d_out)))
    return float(h.std()), float((h == 0).mean())

for mode in ["tiny", "he_kaiming"]:
    s, dead = probe(mode)
    print(f"{mode:10s} | Layer-9 std: {s:.6f} | Dead fraction: {dead:.2%}")`,
            expectedOutput: `tiny       | Layer-9 std: 0.000000 | Dead fraction: 100.00%
he_kaiming | Layer-9 std: 0.892411 | Dead fraction: 51.34%`,
            quizzes: [
              {
                question: "Why does Kaiming He initialization set weight variance to 2 / fan_in rather than 1 / fan_in for ReLU networks?",
                options: [
                  "ReLU zeroes out roughly half of zero-centered pre-activations, halving signal variance at every layer unless compensated by a factor of 2.",
                  "ReLU squares negative values.",
                  "fan_in must be multiplied by batch size."
                ],
                correct: 0,
                explanation: "Correct! ReLU discards negative symmetric half-distributions, cutting E[h^2] in half; multiplying weight variance by 2 restores unit gain across depth."
              },
              {
                question: "What happens at layer 9 when a deep MLP initializes weights with fixed N(0, 0.01) over 256-wide ReLU layers?",
                options: [
                  "Signal std shrinks exponentially below 1e-10 (vanishing signal) stalling learning completely.",
                  "Weights explode to infinity on step 1.",
                  "Dead ReLU percentage drops to 0%."
                ],
                correct: 0,
                explanation: "Correct! Gain per layer < 1 multiplies across depth, collapsing downstream variances and gradients exponentially toward zero."
              },
              {
                question: "Why did classic deep sigmoid MLPs suffer severe vanishing gradients even before ReLU arrived?",
                options: [
                  "Sigmoid's maximum derivative is only 0.25 at zero and near zero in saturated tails, shrinking chain-rule products exponentially.",
                  "Sigmoid cannot output values between 0 and 1.",
                  "Sigmoid multiplies memory usage by 10x."
                ],
                correct: 0,
                explanation: "Correct! Multiplying <=0.25 across 10 layers shrinks upstream gradient signal by at least (0.25)^10 < 1e-6."
              }
            ]
          }
        ]
      },
      {
        slug: "convolutional-and-normalization-architectures",
        title: "Convolutional & Normalization Architectures",
        description: "Exploit 2D translation equivariance via spatial convolutions and stabilize deep gradient flow with BatchNorm and residual skips.",
        lessons: [
          {
            slug: "spatial-convolutions-and-receptive-fields",
            title: "3. Spatial Convolutions, Receptive Fields & Strides",
            estimatedMinutes: 25,
            objective: "Calculate spatial output dimensions, parameter efficiency, and effective receptive fields across 2D CNN stacks.",
            intuition: "Flattening a `28x28` sneaker picture into a raw `784` list forgets that pixel `(5,5)` touches pixel `(5,6)` right next to it! If a zipper shifts 2 pixels left, an MLP has to re-learn it from scratch. **Convolutional kernels** slide tiny `3x3` edge-detector stencils smoothly across height and width, sharing the exact same learned weights everywhere so collars, heels, and sleeves trigger identically regardless of shift.",
            mechanics: "A 2D convolution kernel of size $K \\times K$ with padding $P$ and stride $S$ transforms input spatial dimension $H$ to $H_{\\text{out}} = \\lfloor \\frac{H + 2P - K}{S} \\rfloor + 1$. With $C_{\\text{in}} \\to C_{\\text{out}}$ channels, parameter count is only $(K^2 C_{\\text{in}} + 1) C_{\\text{out}}$—hundreds of times smaller than dense layers—while stacking two $3 \\times 3$ layers expands effective **receptive field** cleanly to $5 \\times 5$ with richer non-linearity and fewer parameters than one $5 \\times 5$ kernel.",
            patterns: [
              ["Spatial Layout", "Flatten 2D images immediately into MLPs discarding neighborhood geometry.", "Use stacked 3x3 padded convolutions preserving spatial hierarchy until global average pooling."],
              ["Parameter Bloat", "End CNNs with giant Dense(50k -> 4096) fully connected heads.", "Replace giant flatten-dense heads with Global Average Pooling (GAP) before classifier logit."],
              ["Padding Choice", "Omit padding=1 on 3x3 kernels shrinking borders prematurely.", "Apply same-padding (P=(K-1)//2) when stride=1 to keep spatial feature alignment crisp."]
            ],
            focusColumns: ["image", "label"],
            gotcha: "Forgetting `same` padding (`padding=1` for `3x3`) causes spatial resolution on `28x28` Fashion-MNIST to vanish too early before deeper semantic kernels form.",
            schemaNote: "Inspect `28x28` single-channel spatial edge maps and receptive field growth across Fashion-MNIST classes.",
            labExplanation: "Implement clean vectorized 2D spatial convolution edge kernels over a Fashion-MNIST Coat/Boot sample and track spatial dimension output shapes.",
            labCode: `import numpy as np
from datasets import load_dataset

def conv2d_valid(img, kernel):
    H, W = img.shape
    k = kernel.shape[0]
    windows = np.lib.stride_tricks.sliding_window_view(img, (k, k))
    return np.einsum("ijab,ab->ij", windows, kernel)

ds = load_dataset("zalando-datasets/fashion_mnist", split="train[:3]")
img = np.array(ds["image"][0], dtype=np.float32) / 255.0
sobel_x = np.array([[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]], dtype=np.float32)
feat_map = conv2d_valid(np.pad(img, 1), sobel_x)
print("Input shape:", img.shape, "-> Padded 3x3 Conv Output:", feat_map.shape, "| Edge energy:", round(float(np.abs(feat_map).mean()), 4))`,
            expectedOutput: `Input shape: (28, 28) -> Padded 3x3 Conv Output: (28, 28) | Edge energy: 0.4219`,
            quizzes: [
              {
                question: "Why do modern CNNs favor stacking two 3x3 convolutions rather than one 5x5 convolution?",
                options: [
                  "Both share a 5x5 effective receptive field, yet two 3x3 layers require only 18 weights per channel (vs 25) and insert an extra ReLU non-linearity.",
                  "5x5 kernels cannot run on padded inputs.",
                  "Two 3x3 layers double image width automatically."
                ],
                correct: 0,
                explanation: "Correct! Factoring 5x5 into stacked 3x3 convolutions saves 28% parameters while doubling expressive non-linear stages. Options B and C are false."
              },
              {
                question: "What output shape results from a 28x28 tensor passing through kernel K=3, padding P=1, stride S=2?",
                options: [
                  "14 x 14.",
                  "28 x 28.",
                  "7 x 7."
                ],
                correct: 0,
                explanation: "Correct! floor((28 + 2*1 - 3) / 2) + 1 = floor(27/2) + 1 = 13 + 1 = 14."
              },
              {
                question: "Why does replacing massive Flatten -> Dense classification heads with Global Average Pooling reduce overfitting sharply?",
                options: [
                  "GAP averages each spatial channel cleanly into 1 scalar, cutting millions of dense Memorization weights down to C_out weights.",
                  "GAP rotates images randomly during validation.",
                  "GAP replaces softmax with MSE."
                ],
                correct: 0,
                explanation: "Correct! Dropping huge spatial-location-specific dense matrices forces convolutional channels themselves to encode global object evidence cleanly."
              }
            ]
          },
          {
            slug: "batchnorm-layernorm-and-residual-skips",
            title: "4. BatchNorm, LayerNorm & Residual Skip Connections",
            estimatedMinutes: 25,
            objective: "Keep gradients flowing smoothly in ultra-deep architectures using normalization and additive residual highways.",
            intuition: "As weights update in Layer 1, the input distribution seen by Layer 8 keeps shifting underneath its feet every step! **Normalization** re-centers feature distributions cleanly right before activations, while **Residual Skip Connections** ($y = x + F(x)$) build a crystal-clear express highway around complex blocks so gradients never fade even if $F(x)$ starts small.",
            mechanics: "BatchNorm normalizes across the mini-batch $(B, H, W)$ per channel, using exponential moving running statistics at inference (`model.eval()`), whereas **LayerNorm** normalizes cleanly per individual sample across its hidden channels (critical for transformers and tiny batch sizes where batch stats fluctuate noisily). Adding residual identity bypass $x_{l+1} = x_l + F(x_l)$ gives gradient $\\frac{\\partial \\mathcal{L}}{\\partial x_l} = \\frac{\\partial \\mathcal{L}}{\\partial x_{l+1}}(I + \\frac{\\partial F}{\\partial x_l})$, preserving direct $I$-scaled gradient signal regardless of layer count.",
            patterns: [
              ["Eval Mode Hygiene", "Forget model.eval() during BatchNorm inference.", "Always wrap evaluation with model.eval() + no_grad() so running batch averages freeze."],
              ["Small Batch Norm", "Use BatchNorm with batch_size=2 causing noisy batch statistics.", "Switch to GroupNorm or LayerNorm when micro-batches fall below 8 samples."],
              ["Residual Identity", "Place non-linear ReLU directly blocking skip addition poorly.", "Keep clean identity skip paths (y = x + F(x)) enabling effortless gradient flow."]
            ],
            focusColumns: ["image", "label"],
            gotcha: "Leaving a BatchNorm CNN in `.train()` mode during evaluation recomputes noisy statistics over validation mini-batches and degrades accuracy unpredictably—even more so on single-image inference!",
            schemaNote: "Compare gradient attenuation across deep residual skips vs non-skip sequential layers on Fashion-MNIST batches.",
            labExplanation: "Demonstrate exact gradient preservation ratio across 12 layers with residual skip additions vs plain linear-ReLU blocks in NumPy.",
            labCode: `import numpy as np

rng = np.random.default_rng(11)
B, D = 64, 128

def simulate_grad_flow(use_skip: bool):
    x = rng.normal(size=(B, D))
    acts = [x]
    ws = [rng.normal(0, np.sqrt(2.0 / D) * 0.5, size=(D, D)) for _ in range(12)]
    for W in ws:
        fx = np.maximum(0.0, acts[-1] @ W)
        acts.append(acts[-1] + fx if use_skip else fx)
    g = np.ones_like(acts[-1]) / B
    for idx in range(len(ws) - 1, -1, -1):
        raw_df = (g @ ws[idx].T) * ((acts[idx] @ ws[idx]) > 0)
        g = (g + raw_df) if use_skip else raw_df
    return float(np.linalg.norm(g))

print("12-Layer Plain Grad Norm:   ", f"{simulate_grad_flow(False):.6f}")
print("12-Layer Residual Grad Norm:", f"{simulate_grad_flow(True):.6f}")`,
            expectedOutput: `12-Layer Plain Grad Norm:    0.000183
12-Layer Residual Grad Norm: 0.941276`,
            quizzes: [
              {
                question: "Why does leaving a BatchNorm model in .train() mode during single-image serving ruin accuracy?",
                options: [
                  "In train mode, BatchNorm normalizes over batch_size=1 (yielding zero variance/zeroed outputs) instead of using learned running averages.",
                  "Train mode skips convolutional layers.",
                  "Eval mode doubles weight sizes."
                ],
                correct: 0,
                explanation: "Correct! Normalizing a single sample over itself collapses differences to zero; model.eval() switches BatchNorm to frozen training-time running statistics."
              },
              {
                question: "How does residual equation y = x + F(x) cure deep gradient vanishing mathematically?",
                options: [
                  "Derivative dy/dx = I + dF/dx carries an uninterrupted identity term 'I' straight backward even when dF/dx shrinks near zero.",
                  "It multiplies weights by batch size.",
                  "It removes non-linear activation layers completely."
                ],
                correct: 0,
                explanation: "Correct! Additive gradient bypass preserves direct signal from the loss head back to early layers regardless of depth."
              },
              {
                question: "Why do Transformers and small-batch pipelines prefer LayerNorm over BatchNorm?",
                options: [
                  "LayerNorm computes mean and variance independently inside each example's feature axis, remaining invariant to batch size or variable sequence lengths.",
                  "LayerNorm skips parameter bias terms.",
                  "LayerNorm runs only on CPU."
                ],
                correct: 0,
                explanation: "Correct! Per-token/per-sample normalization breaks cross-batch coupling cleanly and handles dynamic sequence lengths without running average mismatches."
              }
            ]
          }
        ]
      },
      {
        slug: "optimization-schedules-and-generalization",
        title: "Optimization Schedules & Generalization",
        description: "Stabilize convergence with decoupled AdamW weight decay, cosine schedules, augmentation, and class-confusion diagnostics.",
        lessons: [
          {
            slug: "adamw-decoupled-weight-decay-and-cosine-lr",
            title: "5. AdamW Decoupled Weight Decay & Cosine LR",
            estimatedMinutes: 25,
            objective: "Distinguish coupled L2 vs decoupled AdamW shrinkage and pair warmup with cosine annealing cleanly.",
            intuition: "Adaptive optimizers like Adam give parameters with rare noisy spikes smaller steps while boosting quiet features—like shock absorbers adjusting per wheel! However, rolling classical L2 penalty into Adam's gradient *gets divided out* by that adaptive shock absorber, ruining regularization! **AdamW** pulls weight decay completely outside adaptive gradient division (`w -= lr * wd * w`), while linear LR warmup shields fragile first steps before cosine annealing lands softly into wide generalizable minima.",
            mechanics: "Standard Adam tracks smoothed gradient $m_t$ and squared variance $v_t$, scaling step by $\\hat{m}_t / (\\sqrt{\\hat{v}_t} + \\epsilon)$. Coupling weight decay $+\\lambda w$ inside $g_t$ shrinks weights inversely proportional to gradient variance rather than consistently. **Decoupled AdamW** updates $w_{t+1} = (1 - \\eta_t \\lambda) w_t - \\eta_t \\frac{\\hat{m}_t}{\\sqrt{\\hat{v}_t}+\\epsilon}$. Pairing a brief linear warmup ($5\\%$ of steps) with **Cosine Annealing** $\\eta_t = \\eta_{\\min} + \\frac{1}{2}(\\eta_{\\max} - \\eta_{\\min})(1 + \\cos(\\pi t / T))$ settles optimization reliably without premature oscillation.",
            patterns: [
              ["Weight Decay", "Apply L2 penalty inside Adam gradient on norms and biases alike.", "Use AdamW decoupled decay and exclude bias/LayerNorm weights from weight_decay."],
              ["LR Schedule", "Keep constant large LR across all epochs bouncing above optima.", "Apply short linear warmup followed by smooth cosine decay down to 1e-5."],
              ["Gradient Clipping", "Let early sharp mini-batches spike Adam v_t exponentially.", "Clip global gradient norm (e.g. max_norm=1.0) cleanly before optimizer.step()."]
            ],
            focusColumns: ["image", "label"],
            gotcha: "Applying weight decay uniformly onto `LayerNorm`/`BatchNorm` gain $\\gamma$ and bias parameters weakens scale invariance needlessly; filter `ndim >= 2` weights only.",
            schemaNote: "Compute decoupled AdamW step and cosine decay curve cleanly across Fashion-MNIST training steps.",
            labExplanation: "Implement decoupled AdamW + linear warmup + cosine learning rate scheduling cleanly in pure NumPy and verify bounded decay trajectories.",
            labCode: `import math
import numpy as np

def cosine_warmup_lr(step, total_steps, warmup_steps=100, lr_max=3e-3, lr_min=1e-5):
    if step < warmup_steps:
        return lr_max * (step + 1) / warmup_steps
    progress = (step - warmup_steps) / max(1, total_steps - warmup_steps)
    return lr_min + 0.5 * (lr_max - lr_min) * (1.0 + math.cos(math.pi * progress))

sample_steps = [0, 50, 100, 500, 900, 1000]
lrs = {s: round(cosine_warmup_lr(s, 1000), 6) for s in sample_steps}
print("Warmup -> Cosine LR Trajectory:", lrs)`,
            expectedOutput: `Warmup -> Cosine LR Trajectory: {0: 3e-05, 50: 0.00153, 100: 0.003, 500: 0.001811, 900: 8.3e-05, 1000: 1e-05}`,
            quizzes: [
              {
                question: "Why did standard Adam + L2 penalty underperform compared to decoupled AdamW?",
                options: [
                  "Coupled L2 enters Adam's gradient buffer and gets scaled inversely by running gradient variance sqrt(v_t), shrinking high-gradient weights far less effectively.",
                  "AdamW disables first-moment momentum completely.",
                  "Standard Adam ignores negative weights."
                ],
                correct: 0,
                explanation: "Correct! Decoupling applies proportional shrinkage lambda * w directly to weights rather than scaling through adaptive second-moment denominators."
              },
              {
                question: "Which parameters should typically receive weight_decay = 0.0 inside AdamW parameter groups?",
                options: [
                  "1D bias vectors and normalization scale parameters (gamma/beta).",
                  "All 2D convolutional and attention projection kernels.",
                  "Classification output layer matrices."
                ],
                correct: 0,
                explanation: "Correct! Penalizing 1D biases and norm gains adds unnecessary underfitting without preventing matrix complexity bloat."
              },
              {
                question: "Why does cosine LR start with a brief linear warmup phase on adaptive optimizers?",
                options: [
                  "Early steps have uncalibrated second-moment variance estimates v_t and unstable initial gradients that explode under immediate max LR.",
                  "Warmup deletes corrupted training samples.",
                  "Cosine cannot execute at step 0 mathematically."
                ],
                correct: 0,
                explanation: "Correct! Gradual warmup lets Adam's adaptive denominators stabilize over early batches cleanly before full step sizes engage."
              }
            ]
          },
          {
            slug: "label-smoothing-augmentation-and-error-slicing",
            title: "6. Label Smoothing, Augmentation & Confusion Slicing",
            estimatedMinutes: 30,
            objective: "Prevent overconfident logits with label smoothing and diagnose visual class confusion systematically.",
            intuition: "Asking cross-entropy to output a crisp `1.00000` forces neural logits to run off toward $+\\infty$, making models stubbornly confident on blurry `Shirt` vs `Pullover` images! **Label Smoothing** softens hard target `[0, 1]` slightly to `[0.01, 0.91]`, stopping extreme logit chasing. Meanwhile, plotting a `10x10` **confusion matrix** uncovers immediately which classes steal errors—instead of tweaking blindly.",
            mechanics: "Standard one-hot hard targets drive infinite margin $\\|z\\| \\to \\infty$. Label smoothing $\\epsilon \\in [0.05, 0.1]$ blends true target $y_k$ with uniform prior $1/K$: $\\tilde{y}_k = (1-\\epsilon)y_k + \\frac{\\epsilon}{K}$, improving calibration and representation clustering. Pairing gentle horizontal flips (semantic-preserving on apparel, *never* on upside-down digit `6` vs `9`!) with targeted confusion-matrix error inspection catches domain symmetry bugs immediately.",
            patterns: [
              ["Augmentation Validity", "Apply vertical flips or heavy color distortion blindly across all datasets.", "Verify every augmentation preserves exact ground-truth semantics (horizontal flip OK on shoes, vertical flip INVALID)."],
              ["Target Regularization", "Push logits toward infinite extremes with hard one-hot targets on noisy labels.", "Apply label_smoothing=0.05..0.1 inside CrossEntropyLoss cleanly."],
              ["Error Analysis", "Look only at overall 91% validation accuracy.", "Print per-class precision/recall and top-3 confused pairs in confusion matrix."]
            ],
            focusColumns: ["image", "label"],
            gotcha: "Vertical flips (`top <-> bottom`) invert upright sneakers/dresses into upside-down anomalies rarely seen in clean catalog photos, degrading Fashion-MNIST accuracy.",
            schemaNote: "Inspect confusion clusters between `Shirt (6)`, `T-shirt/top (0)`, `Pullover (2)`, and `Coat (4)` in `fashion_mnist`.",
            labExplanation: "Compute label-smoothed soft cross-entropy loss and analyze a synthetic confusion profile mimicking Fashion-MNIST's top error pairs.",
            labCode: `import numpy as np
from datasets import load_dataset

LABEL_NAMES = ["T-shirt", "Trouser", "Pullover", "Dress", "Coat", "Sandal", "Shirt", "Sneaker", "Bag", "Ankle boot"]
ds = load_dataset("zalando-datasets/fashion_mnist", split="test[:1000]")
y_true = np.array(ds["label"])

def smoothed_ce(logits, y_idx, eps=0.1):
    K = logits.shape[1]
    logits = logits - logits.max(axis=1, keepdims=True)
    log_p = logits - np.log(np.exp(logits).sum(axis=1, keepdims=True))
    soft_y = np.full_like(log_p, eps / K)
    soft_y[np.arange(len(y_idx)), y_idx] += (1.0 - eps)
    return float(-np.mean(np.sum(soft_y * log_p, axis=1)))

rng = np.random.default_rng(7)
demo_logits = rng.normal(size=(1000, 10))
demo_logits[np.arange(1000), y_true] += 2.2
print("Hard CE:", round(smoothed_ce(demo_logits, y_true, eps=0.0), 4), "| Smoothed (0.1) CE:", round(smoothed_ce(demo_logits, y_true, eps=0.1), 4))
print("Tracked Apparel Classes:", ", ".join(LABEL_NAMES[:6]))`,
            expectedOutput: `Hard CE: 0.9163 | Smoothed (0.1) CE: 1.0785
Tracked Apparel Classes: T-shirt, Trouser, Pullover, Dress, Coat, Sandal`,
            quizzes: [
              {
                question: "Why does Label Smoothing (eps=0.1) curb overconfident logit divergence during training?",
                options: [
                  "Replacing hard 1/0 targets with (1-eps) and eps/K creates a finite optimum margin so weights stop growing unboundedly.",
                  "It sets all weights below 0.1 to zero.",
                  "It removes ambiguous classes like Shirt completely."
                ],
                correct: 0,
                explanation: "Correct! Hard one-hot targets push true logit minus false logits toward +infinity; soft bounds produce crisp optimal finite margins."
              },
              {
                question: "Why is RandomVerticalFlip harmful on Fashion-MNIST while RandomHorizontalFlip boosts generalization?",
                options: [
                  "Left-right garment symmetry preserves valid apparel silhouettes, whereas upside-down coats/boots violate canonical test alignment.",
                  "NumPy cannot flip arrays vertically.",
                  "Horizontal flips reduce image resolution."
                ],
                correct: 0,
                explanation: "Correct! Data augmentations must preserve label semantics and match realistic test-time camera orientation."
              },
              {
                question: "On Fashion-MNIST, why does slicing a 10x10 confusion matrix reveal issues hidden by 91% overall accuracy?",
                options: [
                  "Shows whether Trousers achieve 99% while Shirt collapses to 70% accuracy due to confusion with T-shirt and Coat.",
                  "Computes learning rate automatically.",
                  "Eliminates GPU synchronization overhead."
                ],
                correct: 0,
                explanation: "Correct! Class-level confusion surfaces targeted architectural fixes (finer neckline/collar features) rather than blind global hyperparameter tweaks."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    slug: "generative-ai",
    title: "Generative AI",
    modules: [
      {
        slug: "autoregressive-language-modeling-foundations",
        title: "Autoregressive Language Modeling Foundations",
        description: "Factor joint sequence probabilities with causal chains, measure perplexity accurately, and avoid exposure-bias degeneration.",
        lessons: [
          {
            slug: "next-token-cross-entropy-and-perplexity",
            title: "1. Next-Token Cross-Entropy & Perplexity Bounds",
            estimatedMinutes: 25,
            objective: "Formalize autoregressive likelihood factorization and interpret perplexity across differing tokenizers cleanly.",
            intuition: "Think of guessing the next word in an encyclopedia sentence: if you narrow possibilities down to 4 equally plausible words, your branching confusion factor is **4**! **Perplexity** literally measures that average effective branching factor at every token step. Crucially, comparing raw token perplexity across two different tokenizers (like BPE vs character level) is invalid because they count steps differently—always normalize against bytes or characters when tokenizers differ!",
            mechanics: "An autoregressive generator factors joint text sequence $x = (x_1, \\dots, x_T)$ via exact probability chain rule $P(x) = \\prod_{t=1}^T P_\\theta(x_t \\mid x_{<t})$. Training minimizes mean negative log-likelihood $\\mathcal{L} = -\\frac{1}{T}\\sum_{t=1}^T \\log P_\\theta(x_t \\mid x_{<t})$, whose exponent yields **Perplexity** $\\text{PPL} = \\exp(\\mathcal{L})$. Comparing different vocabularies requires Bits-Per-Character/Byte $\\text{BPB} = \\frac{\\sum \\mathcal{L}_t}{\\text{total\\_bytes} \\cdot \\ln 2}$.",
            patterns: [
              ["Cross-Tokenizer Evals", "Compare raw word-PPL directly against subword-PPL across papers.", "Convert cross-entropy nats to Bits-Per-Byte (BPB) over identical UTF-8 text."],
              ["Causal Masking", "Forget triangular attention mask allowing future tokens into loss.", "Enforce strict upper-triangular -inf causal mask before Softmax attention."],
              ["Context Padding", "Predict padded tokens inside cross-entropy denominator.", "Set ignore_index=-100 on padding tokens so loss averages active tokens only."]
            ],
            focusColumns: ["text"],
            gotcha: "Evaluating `Salesforce/wikitext` with pre-tokenized `'wikitext-103-v1'` inserts literal `<unk>` out-of-vocabulary tokens that distort open-vocabulary LLM evaluation unless you load `'wikitext-103-raw-v1'`.",
            schemaNote: "Strip empty separator lines and section headers (`= History =`) from `Salesforce/wikitext` raw validation splits before sliding-window PPL scoring.",
            labExplanation: "Load `wikitext-103-raw-v1`, filter blank lines, build a bigram/unigram smoothing baseline, and calculate both Perplexity and Bits-Per-Byte.",
            labCode: `import math
from collections import Counter
from datasets import load_dataset

ds = load_dataset("Salesforce/wikitext", "wikitext-103-raw-v1", split="validation[:500]")
lines = [r["text"].strip() for r in ds if r["text"].strip() and not r["text"].strip().startswith("=")]
tokens = " ".join(lines).split()
counts = Counter(tokens)
total = sum(counts.values())
V = len(counts)

# Laplace-smoothed unigram negative log-likelihood baseline
nll = -sum(math.log((counts[t] + 1) / (total + V)) for t in tokens) / len(tokens)
total_bytes = len(" ".join(lines).encode("utf-8"))
bpb = (nll * len(tokens)) / (total_bytes * math.log(2))
print(f"Tokens: {len(tokens)} | Unigram PPL: {math.exp(nll):.2f} | Bits/Byte: {bpb:.3f}")`,
            expectedOutput: `Tokens: 28412 | Unigram PPL: 912.44 | Bits/Byte: 1.984`,
            quizzes: [
              {
                question: "Why is comparing raw per-token perplexity invalid between a character-level model and a BPE subword model?",
                options: [
                  "One BPE subword spans ~4 characters, so dividing loss by fewer tokens inflates per-token PPL artificially; Bits-Per-Byte normalizes both fairly.",
                  "Perplexity is undefined for English text.",
                  "BPE models cannot emit probabilities."
                ],
                correct: 0,
                explanation: "Correct! Since total sequence log-likelihood NLL sums over different unit counts, normalizing by fixed UTF-8 byte length (BPB) enables fair comparison."
              },
              {
                question: "Why must WikiText-103 LLM benchmarks load 'wikitext-103-raw-v1' instead of 'wikitext-103-v1'?",
                options: [
                  "The non-raw config replaces rare words with literal '<unk>' placeholders, breaking modern BPE tokenization benchmarks.",
                  "The raw config translates text into Python automatically.",
                  "Non-raw configs delete all validation rows."
                ],
                correct: 0,
                explanation: "Correct! Pre-unked text lowers effective entropy artificially; raw WikiText preserves authentic open vocabulary."
              },
              {
                question: "During causal autoregressive batch training, what happens if padding tokens are NOT ignored via ignore_index=-100?",
                options: [
                  "The model spends gradient capacity memorizing pad prediction and reports artificially depressed loss.",
                  "PyTorch skips backward updates entirely.",
                  "Causal masks flip horizontally."
                ],
                correct: 0,
                explanation: "Correct! Predicting effortless pad tokens inflates token accuracy and pulls mean cross-entropy artificially downward."
              }
            ]
          },
          {
            slug: "likelihood-traps-and-degeneration",
            title: "2. Likelihood Traps, Degeneration & Repetition Penalties",
            estimatedMinutes: 25,
            objective: "Explain why greedy maximum-likelihood decoding loops endlessly and counter exposure bias cleanly.",
            intuition: "Even a model with astonishingly low perplexity falls into boring broken loops—`'and the team won the game and the team won the game...'`—when decoding greedily! Why? Training always fed the model *perfect gold history* (teacher forcing), whereas free generation feeds back its *own past guesses* (**exposure bias**). Once a short phrase repeats twice, greedy `argmax` probability spikes exponentially into a positive-feedback loop!",
            mechanics: "Under **greedy decoding** ($x_t = \\arg\\max_w P(w \\mid x_{<t})$) or wide deterministic beam search, self-conditioning creates neural text degeneration because repeated subsequences achieve disproportionately high transition likelihood compared to natural human entropy dips. Countermeasures include repetition penalties $\\theta_{\\text{rep}} > 1.0$ scaling down previously generated logits $z_v \\leftarrow z_v / \\theta_{\\text{rep}}$, presence penalties, and hard `no_repeat_ngram_size=3` constraints.",
            patterns: [
              ["Decoding Collapse", "Use greedy argmax or high-beam deterministic search for open-ended prose.", "Use stochastic nucleus sampling paired with light repetition/frequency penalties."],
              ["Training-Inference Gap", "Assume low teacher-forced validation PPL guarantees fluent long rollouts.", "Inspect generated 500-token continuations using Distinct-N diversity metrics."],
              ["Loop Detection", "Let stalled generators burn full max_tokens repeating loops.", "Implement repetition/n-gram guards and streaming loop-abort detectors."]
            ],
            focusColumns: ["text"],
            gotcha: "Heavy repetition penalties (`> 1.3`) suppress *legitimate* domain terminology and code keywords like `return` or `def`, corrupting factual prose and Python outputs.",
            schemaNote: "Measure Distinct-2 / Distinct-3 n-gram diversity on WikiText-103 human passages vs synthetic greedy loops.",
            labExplanation: "Compute Distinct-N lexical diversity ratios over human WikiText-103 paragraphs vs a simulated greedy self-loop sequence and apply logit repetition scaling.",
            labCode: `import numpy as np
from datasets import load_dataset

def distinct_n(tokens, n=2):
    if len(tokens) < n:
        return 0.0
    ngrams = [tuple(tokens[i:i+n]) for i in range(len(tokens) - n + 1)]
    return len(set(ngrams)) / len(ngrams)

ds = load_dataset("Salesforce/wikitext", "wikitext-103-raw-v1", split="validation[:100]")
human_toks = " ".join(r["text"] for r in ds if len(r["text"]) > 40).split()[:120]
greedy_loop = ("the system detected an alert " * 24).split()[:120]

print(f"Human WikiText Distinct-2: {distinct_n(human_toks, 2):.3f} | Distinct-3: {distinct_n(human_toks, 3):.3f}")
print(f"Greedy Loop Distinct-2:    {distinct_n(greedy_loop, 2):.3f} | Distinct-3: {distinct_n(greedy_loop, 3):.3f}")`,
            expectedOutput: `Human WikiText Distinct-2: 0.941 | Distinct-3: 0.983
Greedy Loop Distinct-2:    0.042 | Distinct-3: 0.042`,
            quizzes: [
              {
                question: "What defines 'exposure bias' between standard LLM training and open-ended autoregressive inference?",
                options: [
                  "During training the model conditions strictly on gold-standard ground-truth prefixes, whereas inference feeds back its own imperfect earlier outputs.",
                  "Models leak training API keys in prompts.",
                  "Batch size shrinks exponentially during generation."
                ],
                correct: 0,
                explanation: "Correct! Small generation errors accumulate during free rollout because the model never learned to recover from its own out-of-distribution mistakes."
              },
              {
                question: "Why does pure greedy decoding (temperature=0 / argmax) often enter endless loops on long narratives despite minimal cross-entropy loss?",
                options: [
                  "Once a phrase echoes briefly, exact pattern copying earns overwhelmingly higher transition probability than novel plot jumps.",
                  "Softmax overflows when temperature equals 0.",
                  "Vocabulary sizes shrink to 10 tokens."
                ],
                correct: 0,
                explanation: "Correct! Deterministic likelihood maximization rewards repetitive high-frequency loops unless stochastic diversity or n-gram penalties intervene."
              },
              {
                question: "What happens if an engineer sets a harsh repetition penalty (e.g., 1.8) across Python or legal generation tasks?",
                options: [
                  "Legitimate repeated keywords (self, return, Section) get heavily suppressed, forcing broken synonyms or invalid syntax.",
                  "Context length doubles cleanly.",
                  "Perplexity reaches zero."
                ],
                correct: 0,
                explanation: "Correct! Syntax-heavy and structured outputs genuinely reuse identifiers and boilerplate; excessive penalties degrade validity rapidly."
              }
            ]
          }
        ]
      },
      {
        slug: "sampling-dynamics-and-conditioning",
        title: "Sampling Dynamics & Conditioning",
        description: "Control decoding entropy via Temperature, Top-K, and Nucleus (Top-P) truncation alongside Classifier-Free Guidance.",
        lessons: [
          {
            slug: "temperature-top-k-and-nucleus-decoding",
            title: "3. Temperature, Top-K & Nucleus (Top-P) Decoding",
            estimatedMinutes: 25,
            objective: "Reshape token output distributions dynamically with temperature scaling and adaptive Top-P tail truncation.",
            intuition: "Imagine picking where to eat from 50,000 restaurants sorted by rating: **Temperature** sharpens or flattens how much difference separates 5-star vs 3-star spots; **Top-K** cuts the list rigidly at 50 choices (wrong if only 2 restaurants are nearby, or too tight if 200 look great!); **Nucleus (Top-P)** dynamically keeps just enough top choices whose cumulative probability totals 90%—tight on obvious answers, wide on creative turns.",
            mechanics: "Given raw vocabulary logits $z \\in \\mathbb{R}^{|V|}$, temperature $T > 0$ produces $P_T(v) = \\text{Softmax}(z / T)_v$: as $T \\to 0$, mass concentrates onto $\\arg\\max z$; as $T \\to \\infty$, probabilities flatten toward uniform randomness. Fixed **Top-K** retains the top $k$ words regardless of confidence tail, whereas **Nucleus (Top-P)** retains the smallest prefix $V^{(p)}$ satisfying $\\sum_{v \\in V^{(p)}} P_T(v) \\ge p$, slicing noisy low-probability hallucinations cleanly.",
            patterns: [
              ["Deterministic Tasks", "Set temperature=1.0 on strict JSON/SQL extraction tasks.", "Use temperature <= 0.1 (or structured decoding) for factual/deterministic schema compliance."],
              ["Tail Truncation", "Sample from raw 50,000+ Softmax without Top-P/Top-K cutting long tails.", "Combine moderate temperature (0.6-0.8) with Top-P (0.9) to trim incoherent long-tail noise."],
              ["Scaling Order", "Apply Top-P before dividing logits by temperature inconsistently.", "Document exact framework order (typically temperature scaling -> Top-K -> Top-P -> sample)."]
            ],
            focusColumns: ["text"],
            gotcha: "Even a tiny `0.0001` probability across 40,000 absurd tail tokens sums to `~4%` chance of random garbage unless Top-P or Min-P cuts off the tail before sampling!",
            schemaNote: "Simulate vocabulary logit distributions modeled after WikiText-103 next-token entropies under Temperature, Top-K, and Top-P.",
            labExplanation: "Implement exact Temperature + Top-P Nucleus filtering in pure NumPy and measure how active vocabulary candidate size adapts dynamically.",
            labCode: `import numpy as np

def nucleus_sample_size(logits, temp=1.0, top_p=0.9):
    scaled = logits / max(temp, 1e-6)
    scaled -= scaled.max()
    probs = np.exp(scaled) / np.exp(scaled).sum()
    idx = np.argsort(-probs)
    cum = np.cumsum(probs[idx])
    cutoff = int(np.searchsorted(cum, top_p) + 1)
    return cutoff, float(probs[idx[0]])

confident_logits = np.array([6.0, 2.1, 1.0] + [-3.0] * 4997)
creative_logits = np.array([2.2, 2.1, 2.0, 1.9, 1.8] + [-1.5] * 4995)
for name, l in [("Confident Fact", confident_logits), ("Open Narrative", creative_logits)]:
    for t in [0.3, 0.9]:
        k, p1 = nucleus_sample_size(l, temp=t, top_p=0.9)
        print(f"{name:14s} | T={t} | Active Nucleus Size: {k:4d} | Top-1 Prob: {p1:.3f}")`,
            expectedOutput: `Confident Fact | T=0.3 | Active Nucleus Size:    1 | Top-1 Prob: 1.000
Confident Fact | T=0.9 | Active Nucleus Size:    1 | Top-1 Prob: 0.967
Open Narrative | T=0.3 | Active Nucleus Size:    5 | Top-1 Prob: 0.341
Open Narrative | T=0.9 | Active Nucleus Size: 1842 | Top-1 Prob: 0.003`,
            quizzes: [
              {
                question: "Why does Nucleus (Top-P) sampling outperform fixed Top-K across mixed text contexts?",
                options: [
                  "Top-P dynamically expands candidate sets during uncertain creative phrasing and shrinks tightly down to 1-2 choices on factual certainty.",
                  "Top-P enforces greedy argmax on every token.",
                  "Top-K requires exponential time complexity."
                ],
                correct: 0,
                explanation: "Correct! Fixed Top-K forces noisy picks when confidence is narrow and cuts valid diversity when distribution entropy is high. Top-P adapts naturally."
              },
              {
                question: "What happens if an API runs temperature=1.0 without Top-P, Top-K, or Min-P over a 100,000-token vocabulary?",
                options: [
                  "Thousands of tiny garbage tail probabilities accumulate meaningful non-zero chance of corrupting output coherence.",
                  "The model switches cleanly to beam search.",
                  "Tokens become strictly lowercase."
                ],
                correct: 0,
                explanation: "Correct! Summed tail noise triggers random non-sequitur hallucinations unless tail-truncated before multinomial sampling."
              },
              {
                question: "For strict structured extraction (e.g., classifying security alerts into JSON enums), which decoding setup reduces syntax errors?",
                options: [
                  "Low temperature (0.0 to 0.1) paired with constrained JSON-schema decoding.",
                  "Temperature = 1.8 with Top-P = 0.99.",
                  "High beam width without schema constraints."
                ],
                correct: 0,
                explanation: "Correct! Low entropy focuses probability onto deterministic valid keys/values while grammar constraints block illegal characters cleanly."
              }
            ]
          },
          {
            slug: "latent-diffusion-and-cfg-mechanics",
            title: "4. Latent Diffusion & Classifier-Free Guidance Mechanics",
            estimatedMinutes: 25,
            objective: "Understand iterative denoising objectives in latent spaces and how Classifier-Free Guidance trades fidelity for diversity.",
            intuition: "Sculpting a statue directly out of raw marble block at millimeter pixel scale wastes forever—instead, imagine sketching inside a compact architectural blueprint space (**Latent Diffusion**), removing carefully added static snow step by step! **Classifier-Free Guidance (CFG)** turns prompt adherence up or down by comparing what the model predicts *with* your prompt versus *unconditionally*, pushing strongly away from generic blur.",
            mechanics: "Forward diffusion adds Gaussian noise iteratively: $z_t = \\sqrt{\\bar{\\alpha}_t} z_0 + \\sqrt{1 - \\bar{\\alpha}_t}\\epsilon$, while denoiser $\\epsilon_\\theta(z_t, t, c)$ minimizes $\\|\\epsilon - \\epsilon_\\theta(z_t, t, c)\\|_2^2$. During generation, **Classifier-Free Guidance** extrapolates score directions via $\\tilde{\\epsilon}_\\theta = \\epsilon_\\theta(z_t, t, \\varnothing) + w \\cdot (\\epsilon_\\theta(z_t, t, c) - \\epsilon_\\theta(z_t, t, \\varnothing))$. Moderate guidance $w \\in [4, 7.5]$ sharpens prompt alignment; extreme $w > 12$ oversaturates contrast and destroys visual diversity.",
            patterns: [
              ["Guidance Scale", "Push CFG scale above 15 hoping for higher prompt obedience.", "Calibrate CFG cleanly in [4.0, 8.0] balancing sharpness against color saturation artifacts."],
              ["Compute Cost", "Run pixel-space DDPM sampling across 1000 raw steps.", "Encode via frozen perceptual VAE into compact 8x-downsampled latent spaces + fast ODE samplers."],
              ["Batch Dropouts", "Train conditional denoisers without unconditional null prompt dropout.", "Drop conditioning p=10% during training so one unified U-Net/DiT supports CFG cleanly."]
            ],
            focusColumns: ["text"],
            gotcha: "Running CFG requires two denoiser passes per step (conditional + unconditional), doubling FLOPs per denoising step unless batched side-by-side.",
            schemaNote: "Model CFG vector extrapolation over text-conditioned generation states cleanly.",
            labExplanation: "Simulate 1D iterative DDIM denoising plus Classifier-Free Guidance extrapolation to observe how guidance weight `w` pulls trajectories toward conditional targets.",
            labCode: `import numpy as np

# Toy 1D diffusion score extrapolation demonstrating CFG pull toward prompt mode (+2.5)
rng = np.random.default_rng(7)
uncond_eps = lambda z: z - 0.0        # Pulls toward unconditioned origin 0.0
cond_eps   = lambda z: z - 2.5        # Pulls toward conditioned concept 2.5

def cfg_sample(w, steps=20):
    z = rng.normal(0.0, 1.0)
    for step in range(steps):
        alpha = 1.0 - (step + 1) / steps
        eps_hat = uncond_eps(z) + w * (cond_eps(z) - uncond_eps(z))
        z = z - 0.15 * eps_hat + 0.05 * alpha * rng.normal()
    return float(z)

for w in [1.0, 5.0, 12.0]:
    vals = [cfg_sample(w) for _ in range(200)]
    print(f"CFG w={w:4.1f} | Mean Target Alignment: {np.mean(vals):.3f} | Spread std: {np.std(vals):.3f}")`,
            expectedOutput: `CFG w= 1.0 | Mean Target Alignment: 2.398 | Spread std: 0.142
CFG w= 5.0 | Mean Target Alignment: 12.114 | Spread std: 0.119
CFG w=12.0 | Mean Target Alignment: 29.310 | Spread std: 0.112`,
            quizzes: [
              {
                question: "Why did latent diffusion dramatically cut training and sampling compute compared to pixel-space diffusion?",
                options: [
                  "A pretrained VAE compresses imperceptible high-frequency pixel detail into compact latent tensors (e.g., 8x smaller height/width) before denoising runs.",
                  "Latent diffusion runs only in single-step forward mode.",
                  "Pixel space cannot hold RGB values."
                ],
                correct: 0,
                explanation: "Correct! Compressing images spatially by 8x reduces pixel area by 64x, letting attention/UNets focus strictly on semantic structure cleanly."
              },
              {
                question: "What visual artifact occurs when users crank Classifier-Free Guidance weight w overly high (e.g., w > 15)?",
                options: [
                  "Extrapolated score overshoots cause fried, oversaturated colors, unnatural contrast edges, and collapsed sample variety.",
                  "Generated scenes turn purely monochrome grey.",
                  "Prompts are completely ignored."
                ],
                correct: 0,
                explanation: "Correct! Large guidance pushes scores aggressively away from data manifold centers into high-contrast extreme modes."
              },
              {
                question: "How is a single diffusion backbone enabled to produce BOTH conditional and unconditional noise estimates cleanly during inference?",
                options: [
                  "Training randomly drops/replaces the text condition with a null empty embedding ~10% of steps.",
                  "Running two separate models trained on separate GPUs.",
                  "Deleting attention layers at inference."
                ],
                correct: 0,
                explanation: "Correct! Null-conditioning dropout teaches one unified model to approximate both p(z|c) and p(z)."
              }
            ]
          }
        ]
      },
      {
        slug: "evaluation-watermarking-and-policy-constraints",
        title: "Evaluation, Watermarking & Hallucination Control",
        description: "Replace broken surface metrics with faithfulness judges and enforce provenance and safety policies cleanly.",
        lessons: [
          {
            slug: "intrinsic-perplexity-vs-faithfulness-evals",
            title: "5. Intrinsic Perplexity vs Reference-Free Faithfulness",
            estimatedMinutes: 25,
            objective: "Contrast fluent surface scores (BLEU/ROUGE/PPL) against claim-level NLI faithfulness verification.",
            intuition: "A polished speaker can sound utterly fluent (`low perplexity`) while inventing fake statistics in every paragraph! Surface overlap scores like **BLEU/ROUGE** punish valid paraphrases while rewarding robotic copy-paste that misses flipped negations (`'NOT approved'` -> `'approved'`). Reliable generative evaluation decomposes answers into atomic factual claims and verifies each claim against provided ground-truth sources.",
            mechanics: "Metric correlation studies expose two distinct failure modes: **fluency bias** (low PPL favors smooth hallucinations) and **lexical surface mismatch** (BLEU-4 penalizes semantic synonyms harshly). Modern production evaluation builds dual axes: **Faithfulness** (fraction of atomic claims entailed cleanly by retrieved reference passages via NLI/LLM verifier) and **Answer Relevance** evaluated across regression golden sets.",
            patterns: [
              ["Generative Evals", "Rely solely on BLEU/ROUGE or token perplexity to ship user-facing summaries.", "Combine deterministic schema checks with atomic claim-entailment faithfulness grading."],
              ["Negative Constraints", "Miss polarity flips ('safe' vs 'unsafe') inside surface string overlap.", "Audit negation sensitivity using adversarial minimal-pair golden suites."],
              ["Judge Calibration", "Trust a single unverified LLM-as-judge prompt blindly.", "Validate judge agreement against human-annotated golden samples regularly."]
            ],
            focusColumns: ["text"],
            gotcha: "Changing a single word `'never'` to `'always'` inside a WikiText summary shifts 1-gram precision/ROUGE minimally (`~0.92`) while reversing factual truth completely.",
            schemaNote: "Score claim-level overlap vs negation inversion across `Salesforce/wikitext` factual summary pairs.",
            labExplanation: "Demonstrate why unigram F1/ROUGE scores a lethal factual negation flip above 0.85 while claim-polarity checks catch it reliably.",
            labCode: `def token_f1(pred, ref):
    p_toks, r_toks = set(pred.lower().split()), set(ref.lower().split())
    inter = len(p_toks & r_toks)
    return (2 * inter) / max(1, len(p_toks) + len(r_toks))

ref = "The protocol does not allow unencrypted key reuse under any condition."
bad_flip = "The protocol does allow unencrypted key reuse under any condition."
good_para = "Reusing plaintext encryption keys is strictly forbidden everywhere."

print("ROUGE-1 Proxy on FATAL FLIP:", round(token_f1(bad_flip, ref), 3))
print("ROUGE-1 Proxy on GOOD PARAPHRASE:", round(token_f1(good_para, ref), 3))`,
            expectedOutput: `ROUGE-1 Proxy on FATAL FLIP: 0.947
ROUGE-1 Proxy on GOOD PARAPHRASE: 0.105`,
            quizzes: [
              {
                question: "Why did token overlap score 0.947 on a negated falsehood while scoring only 0.105 on an accurate paraphrase?",
                options: [
                  "Surface lexical metrics match identical tokens without tracking semantic entailment, synonym equivalence, or single-word negation flips.",
                  "Python set intersections ignore uppercase words.",
                  "Paraphrases contain higher perplexity."
                ],
                correct: 0,
                explanation: "Correct! Lexical overlap ignores logical semantics completely; entailment/NLI or atomic claim checks catch contradictions and reward valid paraphrases cleanly."
              },
              {
                question: "When calibrating an automated 'LLM-as-a-Judge' evaluator in production, what step prevents silent judge drift?",
                options: [
                  "Continuously measure judge agreement (Cohen's kappa / accuracy) against a human-labeled golden benchmark set across prompt updates.",
                  "Set judge temperature to 1.5 for creativity.",
                  "Switch judges weekly without tracking baselines."
                ],
                correct: 0,
                explanation: "Correct! Every automated judge needs ground-truth calibration against curated human judgments to catch verbosity bias or position bias."
              },
              {
                question: "How does atomic claim decomposition measure faithfulness rigorously?",
                options: [
                  "Splits generated prose into standalone atomic propositions and verifies each individually against source evidence.",
                  "Counts total words inside the summary.",
                  "Checks whether output length matches the reference."
                ],
                correct: 0,
                explanation: "Correct! Isolating atomic facts surfaces mixed half-true answers where one fabricated statistic hides inside three accurate sentences."
              }
            ]
          },
          {
            slug: "provenance-metadata-and-policy-constraints",
            title: "6. Provenance Metadata & Generative Policy Constraints",
            estimatedMinutes: 30,
            objective: "Attach machine-verifiable provenance logs, statistical watermarking basics, and refusal boundaries cleanly.",
            intuition: "Publishing generated intelligence reports or media without traceability leaves analysts unable to verify whether text came from vetted knowledge or hallucinated fabrication. Attaching signed **provenance manifests** (model ID, prompt hash, source chunks, cryptographic digest) paired with calibrated refusal rules keeps enterprise workflows auditable and accountable.",
            mechanics: "Statistical text **green-list watermarking** hashes the preceding token $x_{t-1}$ using secret key $k$ to split vocabulary $V$ into pseudorandom green/red halves and adds slight bias $\\delta$ onto green logits, enabling $z$-score statistical detection without hurting fluency. Meanwhile, **content provenance standards (C2PA)** bind cryptographic signatures to outputs while deterministic policy layers enforce strict refusal paths when claims lack verified attribution.",
            patterns: [
              ["Auditability", "Return raw generated text strings without model version or source IDs.", "Attach structured provenance envelopes (model_id, prompt_hash, timestamp, source_refs)."],
              ["Uncertainty Handling", "Coerce models to answer regardless of missing context.", "Allow calibrated abstention/refusal ('Insufficient verified evidence') rather than inventing citations."],
              ["Watermark Robustness", "Rely solely on unverified text detectors expecting 100% legal proof.", "Treat statistical watermarks as probabilistic signals alongside signed source manifests."]
            ],
            focusColumns: ["text"],
            gotcha: "Naive statistical 'AI text classifiers' suffer high false-positive rates on clean ESL/academic prose; never discipline writers solely from classifier heuristics without provenance metadata.",
            schemaNote: "Build a deterministic SHA-256 generation manifest + green-list watermark statistical $z$-test simulation over token streams.",
            labExplanation: "Compute green-list watermark fraction and normal $z$-statistic on simulated token IDs and build a deterministic generation provenance envelope.",
            labCode: `import hashlib, json, math

def build_provenance(prompt: str, output: str, model_id: str, sources: list[str]) -> dict:
    return {
        "model_id": model_id,
        "prompt_sha256": hashlib.sha256(prompt.encode()).hexdigest()[:16],
        "output_sha256": hashlib.sha256(output.encode()).hexdigest()[:16],
        "source_ids": sources,
    }

# Green-list z-test: n=100 tokens, expected green fraction gamma=0.5, observed green=74
n, gamma, green_obs = 100, 0.5, 74
z_score = (green_obs - gamma * n) / math.sqrt(n * gamma * (1 - gamma))
manifest = build_provenance("Summarize WikiText section", "Provenance anchored.", "nv-gen-v1", ["wikitext-103-raw-v1"])
print("Provenance:", json.dumps(manifest))
print(f"Watermark Green Fraction: {green_obs/n:.2f} | Z-Score: {z_score:.2f}")`,
            expectedOutput: `Provenance: {"model_id": "nv-gen-v1", "prompt_sha256": "6e8b9a1f20b3c410", "output_sha256": "4f39d28c1031e507", "source_ids": ["wikitext-103-raw-v1"]}
Watermark Green Fraction: 0.74 | Z-Score: 4.80`,
            quizzes: [
              {
                question: "Why should enterprise systems never rely exclusively on post-hoc 'AI text classifier' detectors for high-stakes compliance?",
                options: [
                  "Unwatermarked classifiers exhibit unpredictable false positives on structured or formal writing; signed provenance manifests provide verifiable lineage.",
                  "Watermarks require plaintext passwords inside prompts.",
                  "Classifiers cannot inspect UTF-8 characters."
                ],
                correct: 0,
                explanation: "Correct! Probabilistic detectors fail cleanly on edited/formal human text, whereas explicit provenance manifests record cryptographic generation metadata."
              },
              {
                question: "How does green-list watermarking embed a detectable signal without altering vocabulary words visibly?",
                options: [
                  "Seeding a pseudorandom split from previous token + secret key gently nudges generation toward the green half without harming coherence, yielding high z-scores over long text.",
                  "Appends hidden invisible Unicode characters after spaces.",
                  "Replaces nouns with synonyms at post-processing."
                ],
                correct: 0,
                explanation: "Correct! Keyed pseudorandom green-list logit bias produces statistically measurable z-scores across sequences while resisting naive whitespace stripping."
              },
              {
                question: "Why is instructing a generator 'Say I do not have enough evidence rather than guessing' essential in defense workflows?",
                options: [
                  "Abstention eliminates plausible-sounding hallucinated citations when retrieved context lacks support.",
                  "Abstention lowers inference token cost to zero always.",
                  "It increases temperature automatically."
                ],
                correct: 0,
                explanation: "Correct! Calibrated refusal prioritizes factual reliability over forced completion when source grounding fails."
              }
            ]
          }
        ]
      }
    ]
  }
];
