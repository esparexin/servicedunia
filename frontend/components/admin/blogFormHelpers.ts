import type {
  ContentStatus,
  ContentType,
  FaqItemDto,
  GalleryImageDto,
  KnowledgeTopic,
  OsPlatform,
  SafetyScope,
  VerificationSourceDto,
} from '@servicedunia/contracts';
import { resolveAssetUrl, type Blog } from '@/lib/api';
import { resolveGalleryImages } from '@/lib/media';

export interface BlogFormValues {
  title: string;
  content: string;
  excerpt: string;
  quickAnswer: string;
  seoTitle: string;
  seoDescription: string;
  author: string;
  image: string;
  imageAlt: string;
  images: GalleryImageDto[];
  contentType: ContentType;
  topic?: KnowledgeTopic;
  osPlatforms: OsPlatform[];
  safetyScope?: SafetyScope;
  dataPreservationNotice: string;
  relatedBrandSlugsText: string;
  relatedServiceSlugsText: string;
  relatedModelIds: string[];
  relatedBlogSlugsText: string;
  lastVerifiedAt: string;
  reviewedBy: string;
  verificationSourcesText: string;
  navVisible: boolean;
  status: ContentStatus;
  tagsText: string;
  faqItems: FaqItemDto[];
}

export function formatVerificationSources(sources?: VerificationSourceDto[]): string {
  return (sources || []).map((s) => `${s.label} | ${s.url}`).join('\n');
}

export function parseVerificationSources(raw: string): VerificationSourceDto[] {
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [label, url] = line.split('|').map((p) => p.trim());
      return { label: label || url || 'Reference', url: url || '' };
    })
    .filter((item) => /^https?:\/\//i.test(item.url));
}

export function parseCsvTokens(raw: string, max: number = 15): string[] {
  return Array.from(new Set(raw.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean))).slice(0, max);
}

export function toBlogFormValues(b: Blog, status: ContentStatus): BlogFormValues {
  return {
    title: b.title,
    content: b.content,
    excerpt: b.excerpt || '',
    quickAnswer: b.quickAnswer || '',
    seoTitle: b.seoTitle || '',
    seoDescription: b.seoDescription || '',
    author: b.author || 'ServiceDunia Team',
    image: b.image || '',
    imageAlt: b.imageAlt || '',
    images: resolveGalleryImages({
      images: b.images,
      legacyUrl: b.image,
      legacyAlt: b.imageAlt,
      fallbackAlt: `${b.title} — ServiceDunia Macherla`,
      resolveUrl: resolveAssetUrl,
    }),
    contentType: b.contentType || 'blog',
    topic: b.topic,
    osPlatforms: b.osPlatforms || [],
    safetyScope: b.safetyScope,
    dataPreservationNotice: b.dataPreservationNotice || '',
    relatedBrandSlugsText: (b.relatedBrandSlugs || []).join(', '),
    relatedServiceSlugsText: (b.relatedServiceSlugs || []).join(', '),
    relatedModelIds: b.relatedModelIds || [],
    relatedBlogSlugsText: (b.relatedBlogSlugs || []).join(', '),
    lastVerifiedAt: b.lastVerifiedAt ? b.lastVerifiedAt.slice(0, 10) : '',
    reviewedBy: b.reviewedBy || '',
    verificationSourcesText: formatVerificationSources(b.verificationSources),
    navVisible: b.navVisible !== false,
    status,
    tagsText: (b.tags || []).join(', '),
    faqItems: b.faqItems || [],
  };
}

export function buildBlogSubmitPayload(form: BlogFormValues, isSuperAdmin: boolean) {
  const {
    tagsText,
    status,
    navVisible,
    relatedBrandSlugsText,
    relatedServiceSlugsText,
    relatedModelIds,
    relatedBlogSlugsText,
    verificationSourcesText,
    lastVerifiedAt,
    reviewedBy,
    dataPreservationNotice,
    ...rest
  } = form;
  return {
    ...rest,
    tags: Array.from(new Set(tagsText.split(',').map((t) => t.trim()).filter(Boolean))).slice(0, 15),
    relatedBrandSlugs: parseCsvTokens(relatedBrandSlugsText, 25),
    relatedServiceSlugs: parseCsvTokens(relatedServiceSlugsText, 8),
    relatedModelIds: relatedModelIds.slice(0, 25),
    relatedBlogSlugs: parseCsvTokens(relatedBlogSlugsText, 8),
    verificationSources: parseVerificationSources(verificationSourcesText),
    ...(dataPreservationNotice.trim() ? { dataPreservationNotice: dataPreservationNotice.trim() } : {}),
    ...(reviewedBy.trim() ? { reviewedBy: reviewedBy.trim() } : {}),
    ...(lastVerifiedAt ? { lastVerifiedAt: new Date(lastVerifiedAt).toISOString() } : {}),
    ...(isSuperAdmin ? { status, navVisible } : {}),
  };
}
