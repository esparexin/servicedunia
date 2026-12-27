import { type DeviceType, type FaqItemDto, type GalleryImageDto } from '@servicedunia/contracts';
import { resolveAssetUrl, type ContentStatus, type Service } from '@/lib/api';
import { resolveGalleryImages } from '@/lib/media';

export interface ServiceFormValues {
  title: string;
  categoryId: string;
  shortDescription: string;
  description: string;
  price: string;
  seoTitle: string;
  seoDescription: string;
  city: string;
  state: string;
  isPopular: boolean;
  isSpecialist: boolean;
  deviceTypes: DeviceType[];
  supportedBrands: string[];
  supportedModelFamilies: string[];
  symptomKeys: string[];
  navVisible: boolean;
  status: ContentStatus;
  images: GalleryImageDto[];
  faqItems: FaqItemDto[];
}

export const EMPTY_SERVICE_FORM: ServiceFormValues = {
  title: '',
  categoryId: '',
  shortDescription: '',
  description: '',
  price: '',
  seoTitle: '',
  seoDescription: '',
  city: '',
  state: '',
  isPopular: false,
  isSpecialist: false,
  deviceTypes: [],
  supportedBrands: [],
  supportedModelFamilies: [],
  symptomKeys: [],
  navVisible: true,
  status: 'DRAFT',
  images: [],
  faqItems: [],
};

export function toServiceFormValues(s: Service, status: ContentStatus): ServiceFormValues {
  const categoryId = typeof s.category === 'object' ? s.category._id : s.category;
  const supportedBrands = (s.supportedBrands || []).map((b) => (typeof b === 'string' ? b : b._id));
  return {
    title: s.title,
    categoryId,
    shortDescription: s.shortDescription || '',
    description: s.description || '',
    price: s.price || '',
    seoTitle: s.seoTitle || '',
    seoDescription: s.seoDescription || '',
    city: s.location?.city || '',
    state: s.location?.state || '',
    isPopular: s.isPopular,
    isSpecialist: Boolean(s.isSpecialist),
    deviceTypes: s.deviceTypes || [],
    supportedBrands,
    supportedModelFamilies: s.supportedModelFamilies || [],
    symptomKeys: s.symptomKeys || [],
    navVisible: s.navVisible !== false,
    status,
    images: resolveGalleryImages({
      images: s.images,
      legacyUrl: s.image?.secure_url,
      fallbackAlt: `${s.title} at ServiceDunia Macherla`,
      resolveUrl: resolveAssetUrl,
    }),
    faqItems: s.faqItems || [],
  };
}

export function buildServicePayload(form: ServiceFormValues, isSuperAdmin: boolean) {
  return {
    title: form.title,
    categoryId: form.categoryId,
    shortDescription: form.shortDescription,
    description: form.description,
    price: form.price,
    seoTitle: form.seoTitle,
    seoDescription: form.seoDescription,
    isPopular: form.isPopular,
    isSpecialist: form.isSpecialist,
    deviceTypes: form.deviceTypes,
    supportedBrands: form.supportedBrands,
    supportedModelFamilies: form.supportedModelFamilies,
    symptomKeys: form.symptomKeys,
    ...(isSuperAdmin ? { status: form.status, navVisible: form.navVisible } : {}),
    location: { city: form.city, state: form.state },
    faqItems: form.faqItems,
    images: form.images,
  };
}