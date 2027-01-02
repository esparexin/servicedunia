'use client';

import { useState } from 'react';
import {
  QUOTE_PRODUCT_RELATIONSHIP_TYPES,
  type AdminQuoteProductDetailResponse,
  type QuoteProductRelationshipType,
} from '@servicedunia/contracts';
import {
  createAdminQuoteRelationship,
  deleteAdminQuoteRelationship,
} from '@/lib/quote-admin-api';
import { Button } from '@/components/ui/Button';
import { FormSelect } from '@/components/ui/FormField';
import { QuoteProductVariantSection } from './QuoteProductVariantSection';

export function QuoteProductNestedPanel({
  token,
  product,
  allProducts,
  canPricingRead = true,
  canPricingWrite = true,
  canWrite = true,
  onUpdated,
  onError,
}: {
  token: string;
  product: AdminQuoteProductDetailResponse;
  allProducts: Array<{ id: string; name: string }>;
  canPricingRead?: boolean;
  canPricingWrite?: boolean;
  canWrite?: boolean;
  onUpdated: (next: AdminQuoteProductDetailResponse) => void;
  onError: (msg: string) => void;
}) {
  const [targetProductId, setTargetProductId] = useState('');
  const [relType, setRelType] = useState<QuoteProductRelationshipType>('compatible');
  const [busy, setBusy] = useState(false);

  const handleAddRel = async () => {
    if (!targetProductId) return;
    setBusy(true);
    try {
      const updated = await createAdminQuoteRelationship(token, product.id, {
        targetProductId,
        relationshipType: relType,
        confirmedByAdmin: true,
      });
      onUpdated(updated);
      setTargetProductId('');
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Unable to link product.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <QuoteProductVariantSection
        token={token}
        product={product}
        busy={busy}
        setBusy={setBusy}
        canPricingRead={canPricingRead}
        canPricingWrite={canPricingWrite}
        canWrite={canWrite}
        onUpdated={onUpdated}
        onError={onError}
      />

      <div className="border border-[var(--brand-border)] rounded-lg p-3 space-y-2.5">
        <h4 className="text-xs font-bold uppercase text-[var(--brand-muted)]">Relationships ({product.relationships.length})</h4>
        {product.relationships.length > 0 && (
          <ul className="divide-y divide-[var(--brand-border-subtle)] text-xs">
            {product.relationships.map((rel) => (
              <li key={rel.id} className="py-1.5 flex items-center justify-between gap-2">
                <span>{allProducts.find((p) => p.id === rel.targetProductId)?.name || rel.targetProductId} · <strong>{rel.relationshipType}</strong></span>
                {canWrite && (
                  <Button size="sm" variant="ghost" disabled={busy} onClick={() => deleteAdminQuoteRelationship(token, product.id, rel.id).then(onUpdated).catch((e) => onError(e.message))}>
                    Unlink
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
        {canWrite && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
            <FormSelect label="Related Product" value={targetProductId} onChange={(e) => setTargetProductId(e.target.value)}>
              <option value="">Choose product...</option>
              {allProducts.filter((p) => p.id !== product.id).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </FormSelect>
            <FormSelect label="Type" value={relType} onChange={(e) => setRelType(e.target.value as QuoteProductRelationshipType)}>
              {QUOTE_PRODUCT_RELATIONSHIP_TYPES.map((t) => <option key={t} value={t}>{t.replaceAll('_', ' ')}</option>)}
            </FormSelect>
            <Button size="sm" variant="secondary" disabled={busy || !targetProductId} onClick={handleAddRel}>+ Link</Button>
          </div>
        )}
      </div>
    </div>
  );
}
