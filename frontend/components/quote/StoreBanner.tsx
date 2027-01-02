import Link from 'next/link';
import type { StoreSection } from '@servicedunia/contracts';
import { buildResponsiveImageProps } from '@/lib/media';

export const storePalette = {
  surface: 'bg-[var(--brand-surface)] text-[var(--brand-text)]',
  ink: 'bg-[var(--brand-text)] text-white',
  primary: 'bg-[var(--brand-primary)] text-white',
  tint: 'bg-[var(--brand-primary-light)] text-[var(--brand-text)]',
};
type Tile = StoreSection['tiles'][number];

function Art({ item, priority }: { item: Tile; priority: boolean }) {
  const image = item.desktop;
  if (!image) return null;
  const mobile = item.mobile && buildResponsiveImageProps(item.mobile.secure_url, [375, 640, 960], '100vw');
  return (
    <picture className="absolute inset-0">
      {mobile && <source media="(max-width: 639px)" srcSet={mobile.srcSet || mobile.src} sizes="100vw" />}
      <img {...buildResponsiveImageProps(image.secure_url, [480, 768, 1200, 1600], '(max-width: 639px) 100vw, 75vw')}
        alt={image.alt} width={image.width} height={image.height} decoding="async"
        loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'}
        className={`size-full ${item.fit === 'cover' ? 'object-cover' : 'object-contain'}`}
        style={{ objectPosition: item.x + '% ' + item.y + '%' }} />
    </picture>
  );
}

export function StoreBanner({ section, item, priority = false }: { section: StoreSection; item: Tile; priority?: boolean }) {
  const { theme, template } = section;
  const full = template === 'full' || template === 'carousel';
  const small = ['cards', 'support', 'bento'].includes(template);
  const headingOnly = !small && !item.desktop && !item.actions.length && !item.subtitle && !item.description;
  if (headingOnly) return <h2 className={`rounded-xl px-4 py-3 text-xl font-bold tracking-tight ${storePalette[theme]}`}>{item.heading}</h2>;
  const lightText = theme === 'ink' || theme === 'primary' || full;
  const align = item.align === 'center' ? 'text-center items-center mx-auto' : item.align === 'right' ? 'text-right items-end ml-auto' : 'items-start';
  return (
    <article className={`@container relative isolate min-w-0 overflow-hidden rounded-2xl border border-[var(--brand-border)] ${storePalette[theme]}`}>
      {full && <><Art item={item} priority={priority} /><div className={`absolute inset-0 ${theme === 'primary' ? 'bg-[var(--brand-primary-hover)]/85' : 'bg-[var(--brand-text)]/70'}`} /></>}
      <div className={`relative flex h-full flex-col ${item.align === 'right' ? '@min-[520px]:flex-row' : '@min-[520px]:flex-row-reverse'}`}>
        {!full && item.desktop && (
          <div className={`relative min-h-40 @min-[520px]:min-h-56 ${template === 'split' ? '@min-[520px]:w-1/2' : '@min-[520px]:w-[44%]'}
            ${template === 'vibrant' ? '@min-[520px]:rounded-[3rem] @min-[520px]:m-4 @min-[520px]:overflow-hidden' : ''}`}>
            <Art item={item} priority={priority} />
          </div>
        )}
        <div className={`flex min-w-0 flex-1 flex-col justify-center gap-3 [overflow-wrap:anywhere] ${align}
          ${full ? 'min-h-64 max-w-3xl px-12 py-10 text-white @min-[720px]:min-h-80' : small ? 'p-5' : 'p-6 @min-[720px]:p-10'}`}>
          {item.subtitle && <p className="text-xs font-bold uppercase tracking-[0.13em]">{item.subtitle}</p>}
          <h2 className={`text-balance font-bold leading-[1.08] tracking-tight ${small ? 'text-xl' : 'text-[clamp(1.5rem,4cqw,3.25rem)]'}`}>{item.heading}</h2>
          {item.description && <p className="max-w-prose text-sm leading-relaxed">{item.description}</p>}
          {item.actions.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-2">
              {item.actions.map((action, index) => (
                <Link key={index} href={action.href} prefetch={false}
                  className={`inline-flex min-h-11 items-center border px-4 py-2 text-sm font-semibold hover:underline
                    ${action.style === 'rounded' ? 'rounded-full' : 'rounded-lg'}
                    ${action.style === 'outline' ? 'border-current' : lightText ? 'border-white bg-white text-[var(--brand-text)]' :
                      'border-transparent bg-[var(--brand-primary)] text-white'}`}>
                  {action.label}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
