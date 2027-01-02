import { useState } from 'react';
import { storefrontTemplates, templateKeys, type StoreTemplate } from '@servicedunia/contracts';
import { storePalette } from '@/components/quote/StoreBanner';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { Button } from '@/components/ui/Button';

// Abstract wireframes stay inside the management bundle.
function Thumbnail({ template }: { template: StoreTemplate }) {
  const [, kind, theme] = storefrontTemplates[template];
  const banner = kind === 'banners';
  const count = banner ? template === 'bento' ? 3 : 1 : template === 'compact' ? 6 : kind === 'promotions' ? 2 : 4;
  return (
    <div aria-hidden className={`@container flex aspect-[2.3] gap-2 overflow-hidden rounded-xl border border-[var(--brand-border)] p-3 ${storePalette[theme]}`}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={`relative flex flex-col gap-[3cqw] rounded-lg bg-current/5 p-[2cqw] ${template === 'rail' ? 'w-[29%] shrink-0' : 'flex-1'}
          ${banner && !i ? 'justify-center' : ''}`}>
          <div className={`bg-current/15 ${banner ? 'absolute inset-y-0 right-0 w-[46%] rounded-lg' : 'flex-1 rounded-md'}
            ${template === 'brands' || template === 'minimal' ? 'rounded-full' : ''}
            ${template === 'full' || template === 'carousel' ? 'w-full' : ''}`} />
          <div className="h-[2.8cqw] w-1/2 rounded-full bg-current/80" />
          <div className="h-[1.4cqw] w-2/3 rounded-full bg-current/30" />
          {template === 'specs' && <div className="h-[1.4cqw] rounded-full bg-current/30" />}
          {banner && <div className="h-[5cqw] w-1/4 rounded-full bg-current/60" />}
        </div>
      ))}
      {['rail', 'carousel'].includes(template) && <span className="self-center text-2xl">›</span>}
    </div>
  );
}

export function TemplateLibrary({ group, choose }: { group?: string; choose: (template: StoreTemplate) => void }) {
  const [preview, setPreview] = useState<StoreTemplate>();
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {templateKeys.filter(key => !group || storefrontTemplates[key][1] === group).map(key => (
        <article key={key} className="space-y-3 rounded-2xl border border-[var(--brand-border)] bg-white p-4">
          <Thumbnail template={key} />
          <div>
            <p className="text-xs capitalize text-[var(--brand-muted)]">{storefrontTemplates[key][1]}</p>
            <h2 className="font-semibold tracking-tight">{storefrontTemplates[key][0]}</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setPreview(key)}>Preview</Button>
            <Button onClick={() => choose(key)}>Use Template</Button>
          </div>
        </article>
      ))}
      {preview && <ModalDialog title={storefrontTemplates[preview][0]} open onClose={() => setPreview(undefined)}>
        <Thumbnail template={preview} />
        <p className="my-4 text-sm">Choose this layout to preview your content at desktop, tablet and mobile widths.</p>
        <Button onClick={() => choose(preview)}>Use Template</Button>
      </ModalDialog>}
    </div>
  );
}
