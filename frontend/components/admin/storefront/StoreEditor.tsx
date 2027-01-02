import { useState } from 'react';
import {
  API_ENDPOINTS, storeDraftSchema, storeLimit, storePages, storeThemes, storeReferenceType, storefrontTemplates, templateKeys,
  type StoreDraft, type StoreOptions, type StoreRecord, type StoreSection, type StoreTemplate, type StoreTile,
} from '@servicedunia/contracts';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { adminCall } from '@/lib/quote-admin-api';
import { fetchQuoteBrands, fetchQuoteCategories } from '@/lib/quote-api';
import { Button } from '@/components/ui/Button';
import { FormInput, FormSelect } from '@/components/ui/FormField';
import { StateBanner } from '@/components/ui/StateBanner';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { StoreReferences, type Options } from './StoreReferences';
import { StoreTileFields } from './StoreTileFields';
import { StorePreview } from './StorePreview';

const base = API_ENDPOINTS.ADMIN.STOREFRONT;
const blankTile = (): StoreTile => ({
  heading: '', subtitle: '', description: '', align: 'left', fit: 'contain', x: 50, y: 50, actions: [],
});
function newSection(template: StoreTemplate): StoreDraft {
  return {
    template, theme: storefrontTemplates[template][2], page: template === 'support' ? 'product' : 'discovery',
    visible: true, order: 0, references: [], tiles: [blankTile()],
  };
}
function localTime(value?: string) {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

interface Props {
  token: string;
  initial: StoreRecord | StoreTemplate;
  close: (saved?: StoreRecord) => void;
}

export function StoreEditor({ initial, token, close }: Props) {
  const record = typeof initial === 'string' ? undefined : initial;
  const [draft, setDraft] = useState(() => typeof initial === 'string' ? newSection(initial) : initial.draft);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<StoreSection>();
  const guard = useUnsavedChangesGuard(draft !== record?.draft);
  const { template, page, tiles } = draft;
  const kind = storeReferenceType(template);
  const patch = (values: Partial<StoreDraft>) => setDraft(current => ({ ...current, ...values }));
  const options = useAsyncResource<Options | null>(async signal => {
    const [data, categories, brands] = await Promise.all([
      adminCall<StoreOptions>('GET', base + '/options', token, undefined, signal),
      fetchQuoteCategories(signal), fetchQuoteBrands(signal),
    ]);
    return { ...data, categories, brands };
  }, null, [token]);
  async function submit(previewOnly: boolean) {
    const parsed = storeDraftSchema.safeParse(draft);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setError(issue.path.join(' / ') + ' — ' + issue.message);
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (previewOnly) setPreview(await adminCall<StoreSection>('POST', base + '/preview', token, parsed.data));
      else close(await adminCall<StoreRecord>('POST', base, token, {
        id: record?.id, version: record?.version ?? 0, draft: parsed.data,
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process section');
    } finally { setBusy(false); }
  }
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="sticky top-0 z-20 flex flex-wrap items-center gap-2 rounded-xl border border-[var(--brand-border)] bg-white p-3">
        <Button variant="ghost" disabled={busy} onClick={() => guard.guardAction(() => close())}>Back</Button>
        <h2 className="mr-auto font-semibold">{storefrontTemplates[template][0]}</h2>
        <Button variant="outline" disabled={busy} onClick={() => submit(true)}>Preview</Button>
        <Button disabled={busy} onClick={() => submit(false)}>Save draft</Button>
        {error && <div className="w-full"><StateBanner tone="error" message={error} onDismiss={() => setError('')} /></div>}
      </div>
      {options.error && <StateBanner tone="error" message={options.error} onRetry={options.reload} />}
      {options.loading && <StateBanner tone="loading" message="Loading catalogue…" />}
      {options.data && <fieldset disabled={busy} className="min-w-0 space-y-5 rounded-2xl border border-[var(--brand-border)] bg-white p-4 sm:p-6">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <FormSelect label="Template" value={template} onChange={e => {
            const next = e.target.value as StoreTemplate;
            patch({ template: next, theme: storefrontTemplates[next][2], references: storeReferenceType(next) === kind ? draft.references : [] });
          }}>
            {templateKeys.filter(key => storefrontTemplates[key][1] === storefrontTemplates[template][1]).map(key =>
              <option key={key} value={key} disabled={storeLimit(key) < tiles.length}>{storefrontTemplates[key][0]}</option>)}
          </FormSelect>
          <FormSelect label="Theme" value={draft.theme} onChange={e => patch({ theme: e.target.value as StoreDraft['theme'] })}>
            {storeThemes.map(theme => <option key={theme}>{theme}</option>)}
          </FormSelect>
          <FormSelect label="Page" value={page} onChange={e => patch({ page: e.target.value as StoreDraft['page'], categoryId: undefined })}>
            {storePages.map(value => <option key={value}>{value}</option>)}
          </FormSelect>
          <FormInput type="number" label="Display order" value={draft.order} onChange={e => patch({ order: Number(e.target.value) })} />
        </div>
        {page !== 'discovery' && <FormSelect label="Limit to category" value={draft.categoryId || ''} onChange={e => patch({ categoryId: e.target.value || undefined })}>
          <option value="">All categories</option>
          {options.data.categories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
        </FormSelect>}
        <div className="grid items-center gap-3 sm:grid-cols-3">
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" checked={draft.visible} onChange={e => patch({ visible: e.target.checked })} />Visible when published
          </label>
          {(['starts', 'ends'] as const).map(key => <FormInput type="datetime-local" key={key} label={key === 'starts' ? 'Starts (local)' : 'Ends (local)'}
            value={localTime(draft[key])} onChange={e => patch({ [key]: e.target.value ? new Date(e.target.value).toISOString() : undefined })} />)}
        </div>
        {kind && <StoreReferences key={kind} options={options.data} target={kind} selected={draft.references} change={references => patch({ references })} />}
        {tiles.map((item, i) => (
          <div key={i} className="space-y-3 border-t border-[var(--brand-border)] pt-4">
            {tiles.length > 1 && <Button variant="ghost" onClick={() => patch({ tiles: tiles.filter((_, n) => n !== i) })}>Remove item {i + 1}</Button>}
            <StoreTileFields item={item} options={options.data!} token={token} error={setError}
              patch={values => setDraft(current => ({ ...current, tiles: current.tiles.map((tile, n) => n === i ? { ...tile, ...values } : tile) }))} />
          </div>
        ))}
        {tiles.length < storeLimit(template) && <Button variant="secondary" onClick={() => patch({ tiles: [...tiles, blankTile()] })}>Add item</Button>}
      </fieldset>}
      {preview && <StorePreview section={preview} close={() => setPreview(undefined)} />}
      <ConfirmDialog open={guard.confirmOpen} title="Discard changes?" message="Your unsaved edits will be lost."
        onConfirm={guard.confirmDiscard} onCancel={guard.cancelDiscard} />
    </div>
  );
}
