import {
  MEDIA_TARGETS, needsReference, storeButtons, storeTargets, type StoreOptions, type StoreTile,
} from '@servicedunia/contracts';
import { Button } from '@/components/ui/Button';
import { FormInput, FormSelect, FormTextarea } from '@/components/ui/FormField';
import { GalleryManagerField } from '@/components/ui/GalleryManagerField';
import { StoreReferences } from './StoreReferences';

type Action = StoreTile['actions'][number];
interface Props {
  item: StoreTile;
  options: StoreOptions;
  token: string;
  patch: (values: Partial<StoreTile>) => void;
  error: (message: string) => void;
}

export function StoreTileFields({ item, options, token, patch, error }: Props) {
  const { actions } = item;
  const update = (index: number, value: Partial<Action>) =>
    patch({ actions: actions.map((action, i) => index === i ? { ...action, ...value } : action) });
  return (
    <div className="space-y-4">
      <FormInput label="Heading" value={item.heading} onChange={e => patch({ heading: e.target.value })} />
      <FormInput label="Subtitle" value={item.subtitle} onChange={e => patch({ subtitle: e.target.value })} />
      <FormTextarea label="Description" value={item.description} onChange={e => patch({ description: e.target.value })} />
      <FormSelect label="Content alignment" value={item.align} onChange={e => patch({ align: e.target.value as StoreTile['align'] })}>
        {['left', 'center', 'right'].map(value => <option key={value}>{value}</option>)}
      </FormSelect>
      <div className="grid gap-3 lg:grid-cols-2">
        {(['desktop', 'mobile'] as const).map(slot => {
          const image = item[slot];
          return (
            <div key={slot} className="min-w-0 space-y-2">
              <GalleryManagerField token={token} target={MEDIA_TARGETS.STOREFRONT} maxItems={1} defaultAlt={item.heading}
                images={image ? [image] : []} label={slot + ' image'} onChange={images => patch({ [slot]: images[0] })} onError={error} />
              {options.images.length > 0 && <details>
                <summary className="cursor-pointer py-2 text-sm font-semibold text-[var(--brand-primary)]">Choose saved {slot} image</summary>
                <div className="grid max-h-48 grid-cols-3 gap-2 overflow-auto">
                  {options.images.map(asset => (
                    <button type="button" key={asset.public_id} onClick={() => patch({ [slot]: asset })}>
                      <img loading="lazy" className="aspect-square w-full rounded-lg object-contain" src={asset.secure_url} alt={asset.alt} />
                    </button>
                  ))}
                </div>
              </details>}
            </div>
          );
        })}
      </div>
      {item.desktop && <div className="grid gap-3 sm:grid-cols-3">
        <FormSelect label="Image fit" value={item.fit} onChange={e => patch({ fit: e.target.value as StoreTile['fit'] })}>
          <option value="contain">Show full image</option><option value="cover">Crop to frame</option>
        </FormSelect>
        {(['x', 'y'] as const).map(axis =>
          <FormInput key={axis} label={`Focus ${axis} · ${item[axis]}%`} type="range" min={0} max={100}
            value={item[axis]} onChange={e => patch({ [axis]: Number(e.target.value) })} />)}
      </div>}
      {actions.map((action, index) => (
        <fieldset className="space-y-3 rounded-xl border border-[var(--brand-border)] p-3" key={index}>
          <legend className="text-sm font-semibold">{index ? 'Secondary' : 'Primary'} button</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            <FormInput label="Label" value={action.label} onChange={e => update(index, { label: e.target.value })} />
            <FormSelect label="Destination" value={action.target} onChange={e => update(index, { target: e.target.value as Action['target'], id: undefined })}>
              {storeTargets.map(target => <option key={target}>{target}</option>)}
            </FormSelect>
            <FormSelect label="Style" value={action.style} onChange={e => update(index, { style: e.target.value as Action['style'] })}>
              {storeButtons.map(style => <option key={style}>{style}</option>)}
            </FormSelect>
          </div>
          {needsReference(action.target) && <StoreReferences single key={action.target} target={action.target} options={options}
            selected={action.id ? [action.id] : []} change={ids => update(index, { id: ids[0] })} />}
          <Button variant="ghost" onClick={() => patch({ actions: actions.filter((_, i) => index !== i) })}>Remove button</Button>
        </fieldset>
      ))}
      {actions.length < 2 && <Button variant="outline" onClick={() => patch({
        actions: [...actions, { label: '', target: 'catalogue', style: actions.length ? 'outline' : 'solid' }],
      })}>Add {actions.length ? 'secondary' : 'primary'} button</Button>}
    </div>
  );
}
