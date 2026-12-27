export type GuideBlock =
  | { kind: 'h2'; text: string }
  | { kind: 'h3'; text: string }
  | { kind: 'h4'; text: string }
  | { kind: 'ul'; items: string[] }
  | { kind: 'ol'; items: string[] }
  | { kind: 'blockquote'; text: string }
  | { kind: 'table'; headers: string[]; rows: string[][] }
  | { kind: 'p'; text: string };

export type InlineToken =
  | { kind: 'text'; value: string }
  | { kind: 'strong'; value: string }
  | { kind: 'code'; value: string }
  | { kind: 'link'; label: string; href: string };

const UNORDERED_RE = /^[-*]\s+/;
const ORDERED_RE = /^\d+\.\s+/;
const TABLE_SEP_RE = /^\|?(?:\s*:?-{3,}:?\s*\|)+\s*:?-{0,}:?\s*\|?$/;

function peekNextNonEmpty(lines: string[], startIndex: number): number {
  let idx = startIndex;
  while (idx < lines.length && !lines[idx].trim()) idx += 1;
  return idx;
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

/** Parse structured Markdown guide content, preserving list continuity across blank lines and responsive tables. */
export function parseGuideBlocks(content: string): GuideBlock[] {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: GuideBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i += 1;
      continue;
    }
    if (line.startsWith('#### ')) {
      blocks.push({ kind: 'h4', text: line.slice(5).trim() });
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
    if (line.startsWith('> ')) {
      const quote: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quote.push(lines[i].trim().slice(2).trim());
        i += 1;
      }
      blocks.push({ kind: 'blockquote', text: quote.join(' ') });
      continue;
    }
    if (line.includes('|') && i + 1 < lines.length && TABLE_SEP_RE.test(lines[i + 1].trim())) {
      const headers = splitTableRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes('|')) {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      blocks.push({ kind: 'table', headers, rows });
      continue;
    }
    if (UNORDERED_RE.test(line) || ORDERED_RE.test(line)) {
      const isOrdered = ORDERED_RE.test(line);
      const matcher = isOrdered ? ORDERED_RE : UNORDERED_RE;
      const items: string[] = [];
      while (i < lines.length) {
        const cur = lines[i].trim();
        if (matcher.test(cur)) {
          items.push(cur.replace(matcher, ''));
          i += 1;
          continue;
        }
        if (!cur) {
          const nextIdx = peekNextNonEmpty(lines, i + 1);
          if (nextIdx < lines.length && matcher.test(lines[nextIdx].trim())) {
            i = nextIdx;
            continue;
          }
        }
        break;
      }
      blocks.push({ kind: isOrdered ? 'ol' : 'ul', items });
      continue;
    }
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{2,4}\s+|>\s+|[-*]\s+|\d+\.\s+)/.test(lines[i].trim()) &&
      !(lines[i].includes('|') && i + 1 < lines.length && TABLE_SEP_RE.test(lines[i + 1].trim()))
    ) {
      para.push(lines[i].trim());
      i += 1;
    }
    if (para.length > 0) blocks.push({ kind: 'p', text: para.join(' ') });
  }
  return blocks;
}

function isSafeHref(href: string): boolean {
  const clean = href.trim();
  return /^(\/|#|https?:\/\/|mailto:)/i.test(clean);
}

/** Parse inline bold, code, and safe markdown links without raw HTML injection. */
export function parseInlineTokens(text: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ kind: 'text', value: text.slice(lastIndex, match.index) });
    }
    const raw = match[0];
    if (raw.startsWith('**') && raw.endsWith('**') && raw.length > 4) {
      tokens.push({ kind: 'strong', value: raw.slice(2, -2) });
    } else if (raw.startsWith('`') && raw.endsWith('`') && raw.length > 2) {
      tokens.push({ kind: 'code', value: raw.slice(1, -1) });
    } else {
      const linkMatch = raw.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch && isSafeHref(linkMatch[2])) {
        tokens.push({ kind: 'link', label: linkMatch[1], href: linkMatch[2].trim() });
      } else {
        tokens.push({ kind: 'text', value: raw });
      }
    }
    lastIndex = match.index + raw.length;
  }
  if (lastIndex < text.length) {
    tokens.push({ kind: 'text', value: text.slice(lastIndex) });
  }
  return tokens;
}
