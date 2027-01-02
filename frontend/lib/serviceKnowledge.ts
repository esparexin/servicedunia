import {
  resolveServiceTechnicalGuide,
  type ServiceDto,
  type ServiceTechnicalGuideDto,
} from '@servicedunia/contracts';

export type ServiceTechnicalGuide = ServiceTechnicalGuideDto & { costAndWarranty: string };

export function getServiceTechnicalGuide(service: ServiceDto, categorySlug: string): ServiceTechnicalGuide {
  const resolved = resolveServiceTechnicalGuide(service, categorySlug);
  return {
    ...resolved,
    costAndWarranty:
      resolved.costAndWarranty ||
      'Cost and turnaround depend on exact model part availability and fault scope. Written estimates, timelines, and applicable repair warranty terms are shared on your Job Sheet before paid work.',
  };
}
