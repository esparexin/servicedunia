import { useState } from 'react';
import { createPortal } from 'react-dom';
import type { StoreSection } from '@servicedunia/contracts';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { Button } from '@/components/ui/Button';
import { StoreLayout } from '@/components/quote/StoreSections';

const sizes = { Desktop: 1200, Tablet: 768, Mobile: 375 };

export function StorePreview({ section, close }: { section: StoreSection; close: () => void }) {
  const [width, setWidth] = useState(sizes.Desktop);
  const [body, setBody] = useState<HTMLElement>();
  return (
    <ModalDialog open onClose={close} title="Storefront preview" maxWidthClass="!max-w-[96vw]">
      <div className="mb-4 flex flex-wrap justify-center gap-2">
        {Object.entries(sizes).map(([label, size]) => (
          <Button key={label} aria-pressed={width === size} variant={width === size ? 'primary' : 'outline'} onClick={() => setWidth(size)}>
            {label} · {size}
          </Button>
        ))}
      </div>
      <div className="overflow-auto rounded-lg bg-[var(--brand-bg)] p-2">
        <iframe title="Section preview" className="mx-auto h-[65dvh] bg-white" width={width} srcDoc="<!doctype html><html lang='en'><head></head><body></body></html>"
          onLoad={event => {
            const doc = event.currentTarget.contentDocument;
            if (!doc) return;
            document.querySelectorAll('link[rel="stylesheet"],style').forEach(node => doc.head.append(node.cloneNode(true)));
            setBody(doc.body);
          }} />
        {body && createPortal(
          <div className="p-3" onClickCapture={event => {
            if ((event.target as Element).closest('a')) event.preventDefault();
          }}>
            <StoreLayout section={section} />
          </div>, body)}
      </div>
    </ModalDialog>
  );
}
