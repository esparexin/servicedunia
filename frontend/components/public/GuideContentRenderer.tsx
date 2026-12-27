import Link from 'next/link';
import type { ReactNode } from 'react';
import type { VerificationSourceDto } from '@servicedunia/contracts';
import { parseGuideBlocks, parseInlineTokens } from '@/lib/guideMarkdown';

function renderInline(text: string): ReactNode[] {
  return parseInlineTokens(text).map((token, idx) => {
    if (token.kind === 'strong') {
      return (
        <strong key={idx} className="font-semibold text-[var(--brand-text)]">
          {token.value}
        </strong>
      );
    }
    if (token.kind === 'code') {
      return (
        <code key={idx} className="px-1.5 py-0.5 rounded bg-[var(--brand-bg)] border border-[var(--brand-border)] text-[0.875em] font-mono text-[var(--brand-text)] break-words">
          {token.value}
        </code>
      );
    }
    if (token.kind === 'link') {
      if (token.href.startsWith('/') || token.href.startsWith('#')) {
        return (
          <Link key={idx} href={token.href} className="font-medium text-[var(--brand-primary)] underline underline-offset-4 hover:text-[var(--brand-primary-hover)]">
            {token.label}
          </Link>
        );
      }
      return (
        <a key={idx} href={token.href} target="_blank" rel="noopener noreferrer" className="font-medium text-[var(--brand-primary)] underline underline-offset-4 hover:text-[var(--brand-primary-hover)]">
          {token.label}
        </a>
      );
    }
    return token.value;
  });
}

export function GuideContentRenderer({
  quickAnswer,
  dataPreservationNotice,
  verificationSources,
  content,
}: {
  quickAnswer?: string;
  dataPreservationNotice?: string;
  verificationSources?: VerificationSourceDto[];
  content: string;
}) {
  const blocks = parseGuideBlocks(content);

  return (
    <div className="space-y-4 sm:space-y-5 max-w-[65ch]">
      {quickAnswer && (
        <aside aria-label="Quick answer" className="border-l-2 border-[var(--brand-green)] pl-4 py-0.5 space-y-1">
          <p className="text-xs font-bold uppercase tracking-wide text-[var(--brand-green)]">Quick Answer</p>
          <p className="text-base sm:text-[17px] text-[var(--brand-text)] leading-relaxed text-pretty">{quickAnswer}</p>
        </aside>
      )}
      {dataPreservationNotice && (
        <aside aria-label="Data preservation notice" className="border-l-2 border-amber-600 pl-4 py-0.5 space-y-1">
          <p className="text-xs font-bold uppercase tracking-wide text-amber-700">Data Safety Notice</p>
          <p className="text-sm sm:text-[15px] text-[var(--brand-text)] leading-relaxed text-pretty">{dataPreservationNotice}</p>
        </aside>
      )}
      {blocks.map((block, idx) => {
        if (block.kind === 'h2') {
          return <h2 key={idx} className="text-xl sm:text-2xl font-bold text-[var(--brand-text)] pt-4 scroll-mt-20 text-balance">{block.text}</h2>;
        }
        if (block.kind === 'h3') {
          return <h3 key={idx} className="text-base sm:text-lg font-bold text-[var(--brand-text)] pt-2 scroll-mt-20 text-balance">{block.text}</h3>;
        }
        if (block.kind === 'h4') {
          return <h4 key={idx} className="text-sm sm:text-base font-bold text-[var(--brand-text)] pt-1">{block.text}</h4>;
        }
        if (block.kind === 'blockquote') {
          return <blockquote key={idx} className="border-l-2 border-[var(--brand-border-strong)] pl-4 text-sm sm:text-base text-[var(--brand-muted)] leading-relaxed text-pretty">{renderInline(block.text)}</blockquote>;
        }
        if (block.kind === 'table') {
          return (
            <div key={idx} className="overflow-x-auto -mx-1 px-1 py-1">
              <table className="min-w-full border-collapse text-sm text-left">
                <thead>
                  <tr>
                    {block.headers.map((head, hIdx) => (
                      <th key={hIdx} scope="col" className="border-b border-[var(--brand-border-strong)] py-2 pr-4 font-semibold text-[var(--brand-text)] text-balance">
                        {renderInline(head)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="border-b border-[var(--brand-border)] py-2 pr-4 text-[var(--brand-muted)] align-top">
                          {renderInline(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        if (block.kind === 'ul' || block.kind === 'ol') {
          const ListTag = block.kind === 'ol' ? 'ol' : 'ul';
          const listStyle = block.kind === 'ol' ? 'list-decimal' : 'list-disc';
          return (
            <ListTag key={idx} className={`${listStyle} pl-5 space-y-2 text-[15.5px] sm:text-[17px] text-[var(--brand-text)]/90 leading-[1.7] marker:text-[var(--brand-primary)] marker:font-semibold`}>
              {block.items.map((item, k) => (
                <li key={k}>{renderInline(item)}</li>
              ))}
            </ListTag>
          );
        }
        return (
          <p key={idx} className="text-[15.5px] sm:text-[17px] text-[var(--brand-text)]/90 leading-[1.72] text-pretty">
            {renderInline(block.text)}
          </p>
        );
      })}
      {verificationSources && verificationSources.length > 0 && (
        <aside aria-label="Reference sources" className="border-t border-[var(--brand-border)] pt-4 space-y-1.5 text-xs text-[var(--brand-muted)]">
          <p className="font-semibold text-[var(--brand-text)]">Manufacturer &amp; Technical References</p>
          <ul className="space-y-1">
            {verificationSources.map((src) => (
              <li key={src.url}>
                <a href={src.url} target="_blank" rel="noopener noreferrer" className="text-[var(--brand-primary)] hover:underline">
                  {src.label} ↗
                </a>
              </li>
            ))}
          </ul>
        </aside>
      )}
    </div>
  );
}
