'use client';

import { useSearchParams } from 'next/navigation';
import type { DeviceBrandDto, ServiceDto } from '@servicedunia/contracts';
import { LaptopCatalogueView } from '@/components/public/LaptopCatalogueView';

/** Client bridge reading ?brand= query state without opting CategoryPage out of ISR. */
export function LaptopCatalogueClient({
  services,
  brands,
}: {
  services: ServiceDto[];
  brands: DeviceBrandDto[];
}) {
  const searchParams = useSearchParams();
  const rawBrand = searchParams.get('brand');
  const selectedBrandSlug = rawBrand ? rawBrand.trim().toLowerCase() : undefined;

  return <LaptopCatalogueView services={services} brands={brands} selectedBrandSlug={selectedBrandSlug} />;
}
