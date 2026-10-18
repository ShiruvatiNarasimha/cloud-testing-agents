"use client";

import { Download } from "lucide-react";
import { CodeBlock, CodeBlockActions, CodeBlockContent, CodeBlockCopyButton, CodeBlockHeader, CodeBlockLine, CodeBlockTitle } from "@/components/ui/code-block";
import { useHighlightedCode } from "@/hooks/use-highlighted-code";
import { cn } from "@/lib/utils";
import { download } from "./evidence";

export function CodeView({
  code,
  language = "typescript",
  file,
  className,
  maxHeight = 460,
  downloadable = true,
}: {
  code: string;
  language?: string;
  file?: string;
  className?: string;
  maxHeight?: number;
  downloadable?: boolean;
}) {
  const lines = useHighlightedCode(code, language);
  return (
    <CodeBlock className={cn("border-line bg-card", className)}>
      {file && (
        <CodeBlockHeader className="border-b border-line pb-2.5">
          <CodeBlockTitle className="font-mono text-[12px] font-normal text-ink-2">{file}</CodeBlockTitle>
          <CodeBlockActions>
            {downloadable && (
              <button
                onClick={() => download(file.split("/").pop() ?? "file.txt", code, "text/plain")}
                className="inline-flex size-6 items-center justify-center rounded-md text-ink-3 hover:bg-paper-2 hover:text-ink"
                aria-label="Download"
              >
                <Download className="size-3.5" />
              </button>
            )}
            <CodeBlockCopyButton value={code} />
          </CodeBlockActions>
        </CodeBlockHeader>
      )}
      <CodeBlockContent lineNumbers className="text-[12px] leading-[1.7]" style={{ maxHeight }}>
        {lines.map((line, i) => (
          <CodeBlockLine key={i}>{line}</CodeBlockLine>
        ))}
      </CodeBlockContent>
    </CodeBlock>
  );
}
