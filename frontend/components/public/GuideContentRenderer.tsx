import type { ReactNode } from 'react';

function renderInlineText(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) =>
    part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
      <strong key={idx} className="font-semibold text-[var(--brand-text)]">
        {part.slice(2, -2)}
      </strong>
    ) : (
      part
    ),
  );
}

type Block =
  | { kind: 'h2'; text: string }
  | { kind: 'h3'; text: string }
  | { kind: 'ul'; items: string[] }
  | { kind: 'ol'; items: string[] }
  | { kind: 'p'; text: string };

function parseContentBlocks(content: string): Block[] {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i += 1;
      continue;
    }
    if (line.startsWith('### ')) {
      blocks.push({ kind: 'h3', text: line.slice(4).trim() });
      i += 1;
      continue;
    }
    if (line.startsWith('## ')) {
      blocks.push({ kind: 'h2', text: line.slice(3).trim() });
      i += 1;
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i += 1;
      }
      blocks.push({ kind: 'ul', items });
      continue;
    }
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push({ kind: 'ol', items });
      continue;
    }
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(## |### |[-*]\s+|\d+\.\s+)/.test(lines[i].trim())
    ) {
      para.push(lines[i].trim());
      i += 1;
    }
    if (para.length > 0) blocks.push({ kind: 'p', text: para.join(' ') });
  }
  return blocks;
}

export function GuideContentRenderer({
  quickAnswer,
  content,
}: {
  quickAnswer?: string;
  content: string;
}) {
  const blocks = parseContentBlocks(content);

  return (
    <div className="space-y-4 sm:space-y-5 max-w-[68ch]">
      {quickAnswer && (
        <aside
          aria-label="Quick answer"
          className="rounded-xl bg-[var(--brand-accent-light)] border border-[var(--brand-border)] border-l-4 border-l-[var(--brand-green)] p-4 space-y-1"
        >
          <p className="text-xs font-bold uppercase tracking-wide text-[var(--brand-green)]">Quick Answer</p>
          <p className="text-sm sm:text-base text-[var(--brand-text)] leading-relaxed">{quickAnswer}</p>
        </aside>
      )}
      {blocks.map((block, idx) => {
        if (block.kind === 'h2') {
          return (
            <h2 key={idx} className="text-lg sm:text-xl font-bold text-[var(--brand-text)] pt-2 text-balance">
              {block.text}
            </h2>
          );
        }
        if (block.kind === 'h3') {
          return (
            <h3 key={idx} className="text-base font-bold text-[var(--brand-text)] pt-1">
              {block.text}
            </h3>
          );
        }
        if (block.kind === 'ul') {
          return (
            <ul key={idx} className="list-disc pl-5 space-y-1.5 text-sm sm:text-base text-[var(--brand-muted)] leading-relaxed">
              {block.items.map((item, k) => (
                <li key={k}>{renderInlineText(item)}</li>
              ))}
            </ul>
          );
        }
        if (block.kind === 'ol') {
          return (
            <ol key={idx} className="list-decimal pl-5 space-y-1.5 text-sm sm:text-base text-[var(--brand-muted)] leading-relaxed">
              {block.items.map((item, k) => (
                <li key={k}>{renderInlineText(item)}</li>
              ))}
            </ol>
          );
        }
        return (
          <p key={idx} className="text-sm sm:text-base text-[var(--brand-muted)] leading-relaxed text-pretty">
            {renderInlineText(block.text)}
          </p>
        );
      })}
    </div>
  );
}
