import {
  resolveServiceTechnicalGuide,
  type ServiceDto,
  type ServiceTechnicalGuideDto,
} from '@servicedunia/contracts';

export type ServiceTechnicalGuide = ServiceTechnicalGuideDto;

export function getServiceTechnicalGuide(service: ServiceDto, categorySlug: string): ServiceTechnicalGuide {
  return resolveServiceTechnicalGuide(service, categorySlug);
}
