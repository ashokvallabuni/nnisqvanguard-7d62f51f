import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy, Terminal, AlertTriangle, Lightbulb, BookOpen } from "lucide-react";
import { toast } from "sonner";

interface LessonContentRendererProps {
  content: string;
  labPath?: string;
  stripSection6List?: boolean;
}

function CodeBlockWithActions({
  language,
  codeText,
  labPath,
}: {
  language: string;
  codeText: string;
  labPath: string;
}) {
  const [copied, setCopied] = useState(false);
  const showLabBridge =
    language === "python" || language === "sql" || language === "bash" || language === "sh";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeText);
      setCopied(true);
      toast.success("Code snippet copied to clipboard.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Please select and copy the code manually.");
    }
  };

  return (
    <div className="my-5 rounded-xl border border-[#CBD5E1] dark:border-border bg-[#050B14] overflow-hidden shadow-xs not-prose">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 bg-[#0F172A] border-b border-slate-800 text-xs">
        <span className="font-mono uppercase tracking-wider text-slate-300 font-semibold">
          {language || "code"}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-slate-100 font-mono text-[11px] transition-colors cursor-pointer"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>

          {showLabBridge && (
            <Link
              to={labPath as any}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#1E3A5F] hover:bg-[#2B5B84] text-white font-mono text-[11px] font-semibold transition-colors"
            >
              <Terminal className="w-3.5 h-3.5 text-sky-300" />
              <span>Run in IVVAB LABS</span>
            </Link>
          )}
        </div>
      </div>

      <pre className="p-4 overflow-x-auto font-mono text-xs sm:text-[13px] leading-relaxed text-slate-100">
        <code className="whitespace-pre">{codeText}</code>
      </pre>
    </div>
  );
}

export function LessonContentRenderer({
  content,
  labPath = "/cyber-range/labs",
  stripSection6List = true,
}: LessonContentRendererProps) {
  // Section 6 is rendered interactively via MasteryQuiz immediately below; avoid duplicating static bullet questions when interactive quiz renders.
  const cleanedMarkdown = stripSection6List
    ? content.replace(/\n## 6\. Active Recall & Mastery Check[\s\S]*$/m, "")
    : content;

  return (
    <article className="max-w-3xl prose prose-slate dark:prose-invert min-w-0 break-words prose-headings:font-display prose-headings:text-[#0F172A] dark:prose-headings:text-foreground prose-h1:text-2xl sm:prose-h1:text-3xl prose-h1:mb-4 prose-h2:text-lg sm:prose-h2:text-xl prose-h2:mt-8 prose-h2:mb-3 prose-h2:pb-2 prose-h2:border-b prose-h2:border-[#E2E8F0] dark:prose-h2:border-border prose-p:text-[#1E293B] dark:prose-p:text-foreground/90 prose-p:leading-7 prose-li:text-[#1E293B] dark:prose-li:text-foreground/90 prose-li:leading-7 prose-strong:text-[#0F172A] dark:prose-strong:text-foreground prose-a:text-[#1E3A5F] dark:prose-a:text-primary prose-a:underline prose-a:break-all">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          pre(props) {
            const child = (props.children as any)?.props;
            const className: string = child?.className || "";
            const langMatch = /language-(\w+)/.exec(className);
            const lang = langMatch ? langMatch[1] : "text";
            const rawCode = String(child?.children ?? "").replace(/\n$/, "");

            // Strict policy: never render Mermaid/SVG flowcharts inside AI lesson content
            if (lang === "mermaid") {
              return null;
            }

            return (
              <CodeBlockWithActions
                language={lang}
                codeText={rawCode}
                labPath={labPath}
              />
            );
          },
          code(props) {
            const { children, className, node: _node, ...rest } = props;
            const isBlock =
              Boolean(className?.includes("language-")) || String(children).includes("\n");
            if (isBlock) {
              return <code {...rest}>{children}</code>;
            }
            return (
              <code
                {...rest}
                className="bg-[#EFF6FF] dark:bg-muted px-1.5 py-0.5 rounded font-mono text-xs sm:text-[13px] text-[#1E3A5F] dark:text-primary border border-[#DBEAFE] dark:border-border/70 break-words"
              >
                {children}
              </code>
            );
          },
          blockquote(props) {
            const textStr = extractText(props.children).toLowerCase();
            const isWarning =
              textStr.includes("warning") ||
              textStr.includes("security") ||
              textStr.includes("gotcha");
            const isObjective = textStr.includes("learning objective");

            const Icon = isWarning
              ? AlertTriangle
              : isObjective
                ? BookOpen
                : Lightbulb;

            return (
              <blockquote
                className={`not-prose my-5 rounded-r-xl border-l-4 p-4 flex items-start gap-3 ${
                  isWarning
                    ? "border-[#B45309] bg-[#FFFBEB] dark:bg-warning/10 text-[#78350F] dark:text-foreground"
                    : "border-[#1E3A5F] dark:border-primary bg-[#EFF6FF]/70 dark:bg-primary/10 text-[#0F172A] dark:text-foreground"
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 mt-1 ${
                    isWarning ? "text-[#B45309]" : "text-[#1E3A5F] dark:text-primary"
                  }`}
                />
                <div className="text-sm leading-relaxed">{props.children}</div>
              </blockquote>
            );
          },
          table(props) {
            return (
              <div className="w-full overflow-x-auto my-6 rounded-xl border border-[#E2E8F0] dark:border-border not-prose shadow-2xs">
                <table className="w-full text-left text-xs sm:text-sm border-collapse" {...props} />
              </div>
            );
          },
          th(props) {
            return (
              <th
                className="bg-[#0F172A] text-white px-4 py-3 font-semibold whitespace-nowrap text-xs uppercase tracking-wider"
                {...props}
              />
            );
          },
          td(props) {
            return (
              <td
                className="px-4 py-3 border-t border-[#E2E8F0] dark:border-border text-[#334155] dark:text-foreground/90 align-top leading-relaxed bg-white dark:bg-card"
                {...props}
              />
            );
          },
        }}
      >
        {cleanedMarkdown}
      </ReactMarkdown>
    </article>
  );
}

function extractText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractText).join(" ");
  if (node && typeof node === "object" && "props" in node) {
    return extractText((node as any).props?.children);
  }
  return "";
}
