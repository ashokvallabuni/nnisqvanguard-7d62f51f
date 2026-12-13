import { useState } from "react";
import { Database, ExternalLink, Copy, Check, AlertTriangle, ShieldCheck, Layers } from "lucide-react";
import { toast } from "sonner";
import type { AiDatasetMetadata } from "@/shared/constants/ai-datasets.constants";

interface DatasetCardProps {
  dataset: AiDatasetMetadata;
  liveDatasetRecord?: {
    name?: string;
    source_url?: string;
    license?: string;
    format?: string;
    schema_description?: string;
  } | null;
}

export function DatasetCard({ dataset, liveDatasetRecord }: DatasetCardProps) {
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  const displayName = liveDatasetRecord?.name || dataset.name;
  const displayLicense = liveDatasetRecord?.license || dataset.license;
  const displayUrl = liveDatasetRecord?.source_url || dataset.url;
  const displayFormat = liveDatasetRecord?.format || dataset.format;

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(dataset.loadSnippet);
      setCopiedSnippet(true);
      toast.success("Hugging Face loader snippet copied to clipboard.");
      setTimeout(() => setCopiedSnippet(false), 2200);
    } catch {
      toast.error("Could not copy automatically. Please select the snippet manually.");
    }
  };

  return (
    <section
      className="rounded-xl border border-[#E2E8F0] dark:border-border bg-white dark:bg-card overflow-hidden shadow-xs"
      aria-label="Verified Benchmark Dataset"
    >
      {/* Crisp Navy Header (#0F172A) */}
      <div className="bg-[#0F172A] text-white px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="p-2 rounded-lg bg-white/10 text-sky-300 shrink-0 mt-0.5">
            <Database className="w-4 h-4" />
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-widest text-sky-300 font-semibold">
                Verified Benchmark Dataset
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/10 text-slate-200 border border-white/15">
                {displayLicense}
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/10 text-slate-200 border border-white/15">
                {displayFormat}
              </span>
            </div>
            <h3 className="font-display font-bold text-base sm:text-lg text-white truncate">
              {displayName}
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopySnippet}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-mono font-semibold text-white transition-colors cursor-pointer"
          >
            {copiedSnippet ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copiedSnippet ? "Copied Snippet" : "Copy Hugging Face Snippet"}</span>
          </button>

          <a
            href={displayUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg bg-[#2B5B84] hover:bg-[#366FA0] text-xs font-semibold text-white transition-colors"
          >
            <span>Open Dataset</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          {dataset.secondaryUrl && (
            <a
              href={dataset.secondaryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg border border-white/25 hover:bg-white/10 text-xs font-semibold text-slate-100 transition-colors"
            >
              <span>CyberSecEval 3</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>

      {/* Crisp Light Surface Body */}
      <div className="p-5 space-y-4 text-sm text-[#0F172A] dark:text-foreground">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-muted/40 border border-[#E2E8F0] dark:border-border space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#475569] dark:text-muted-foreground font-semibold">
              <Layers className="w-3.5 h-3.5 text-[#1E3A5F] dark:text-primary" />
              <span>Dataset Size & Key Features</span>
            </div>
            <p className="text-xs font-semibold text-[#0F172A] dark:text-foreground">
              {dataset.size}
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {dataset.keyFeatures.map((feat) => (
                <code
                  key={feat}
                  className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#EFF6FF] dark:bg-primary/10 text-[#1E3A5F] dark:text-primary border border-[#BFDBFE] dark:border-primary/20"
                >
                  {feat}
                </code>
              ))}
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-[#FFFBEB] dark:bg-warning/10 border border-[#FDE68A] dark:border-warning/30 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#B45309] dark:text-warning font-semibold">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Data-Cleaning Gotchas</span>
            </div>
            <ul className="space-y-1 text-xs text-[#78350F] dark:text-foreground/90 leading-relaxed list-disc pl-4">
              {dataset.cleaningGotchas.map((g, idx) => (
                <li key={idx}>{g}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Inline Loader Preview */}
        <div className="rounded-lg border border-[#E2E8F0] dark:border-border bg-[#050B14] text-slate-100 p-3.5 overflow-x-auto">
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-2">
            <span>Python Loader Snippet</span>
            <span className="inline-flex items-center gap-1 text-emerald-400">
              <ShieldCheck className="w-3 h-3" />
              {dataset.safetyClassification}
            </span>
          </div>
          <pre className="font-mono text-xs leading-relaxed whitespace-pre">
            <code>{dataset.loadSnippet}</code>
          </pre>
        </div>
      </div>
    </section>
  );
}
