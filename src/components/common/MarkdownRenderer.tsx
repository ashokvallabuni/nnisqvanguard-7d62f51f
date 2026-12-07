import React, { useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import DOMPurify from 'dompurify';

// Mermaid is dynamically imported on demand only when a mermaid code block exists.
// This prevents bundling ~3.5MB of Elk/Cytoscape into the initial client bundle.
const MermaidChart = ({ chart }: { chart: string }) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    if (ref.current && chart) {
      import("mermaid").then(({ default: mermaid }) => {
        if (!active) return;
        mermaid.initialize({
          startOnLoad: false,
          theme: "base",
          themeVariables: {
            fontFamily: "Inter, sans-serif",
            primaryColor: "#0052cc",
            primaryTextColor: "#ffffff",
            primaryBorderColor: "#0052cc",
            lineColor: "#3b82f6",
            secondaryColor: "#1e293b",
            tertiaryColor: "#0f172a",
          },
          securityLevel: "strict",
        });
        const id = `mermaid-${Math.random().toString(36).substring(2, 9)}`;
        return mermaid.render(id, chart);
      }).then((result) => {
        if (active && ref.current && result?.svg) {
          ref.current.innerHTML = DOMPurify.sanitize(result.svg, {
            USE_PROFILES: { svg: true, svgFilters: true },
          });
        }
      }).catch((error) => {
        console.error("Mermaid parsing failed", error);
        if (active && ref.current) {
          ref.current.innerHTML = `<div class="text-destructive text-sm p-4 border border-destructive/20 rounded bg-destructive/10">Diagram syntax error</div>`;
        }
      });
    }
    return () => {
      active = false;
    };
  }, [chart]);

 return (
 <div className="my-8">
 <div 
 ref={ref} 
 className="mermaid-diagram flex justify-center bg-card/50 p-6 rounded-xl border border-border/60 overflow-x-auto shadow-sm" 
 />
 <div className="text-center mt-2 text-xs text-muted-foreground">Interactive Security Architecture Diagram</div>
 </div>
 );
};

export const MarkdownRenderer = ({ content }: { content: string }) => {
  return (
    <div className="prose prose-slate dark:prose-invert max-w-none min-w-0 break-words prose-headings:text-foreground prose-p:text-foreground/90 prose-a:text-primary prose-a:break-all prose-strong:text-foreground prose-li:text-foreground/90 prose-headings:font-display prose-h2:text-xl sm:prose-h2:text-2xl prose-h2:border-b prose-h2:border-border/60 prose-h2:pb-2 prose-h3:text-lg sm:prose-h3:text-xl prose-img:max-w-full prose-img:h-auto prose-img:rounded-lg">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          pre(props) {
            return (
              <pre
                {...props}
                className="my-4 w-full max-w-full overflow-x-auto rounded-xl border border-border bg-[#050b14] p-3.5 sm:p-4 font-mono text-xs leading-relaxed text-slate-100 not-prose"
              />
            );
          },
          code(props) {
            const { children, className, node: _node, ...rest } = props;
            const match = /language-(\w+)/.exec(className || "");
            if (match && match[1] === "mermaid") {
              return <MermaidChart chart={String(children).replace(/\n$/, "")} />;
            }
            const isBlock = Boolean(className?.includes("language-")) || String(children).includes("\n");
            if (isBlock) {
              return (
                <code {...rest} className={`${className ?? ""} font-mono text-xs text-slate-100 whitespace-pre`}>
                  {children}
                </code>
              );
            }
            return (
              <code
                {...rest}
                className={`${className ?? ""} bg-muted px-1.5 py-0.5 rounded-md font-mono text-xs sm:text-sm text-primary break-words`}
              >
                {children}
              </code>
            );
          },
          img(props) {
            return (
              <img
                {...props}
                loading="lazy"
                decoding="async"
                className="max-w-full h-auto rounded-xl border border-border my-4"
              />
            );
          },
          blockquote(props) {
            return (
              <blockquote className="border-l-4 border-primary bg-primary/5 pl-4 py-3 pr-4 rounded-r-lg my-6 not-prose">
                <div className="text-foreground/90 italic font-medium">{props.children}</div>
              </blockquote>
            );
          },
          table(props) {
            return (
              <div className="w-full max-w-full overflow-x-auto my-6 border border-border rounded-lg">
                <table className="w-full text-left text-xs sm:text-sm" {...props} />
              </div>
            );
          },
          th(props) {
            return <th className="bg-muted px-3 sm:px-4 py-2.5 sm:py-3 font-semibold text-foreground whitespace-nowrap" {...props} />;
          },
          td(props) {
            return <td className="px-3 sm:px-4 py-2.5 sm:py-3 border-t border-border/50 text-foreground/80" {...props} />;
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};
