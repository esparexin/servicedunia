export const BUSINESS_SETTINGS = {
  brandName: 'ServiceDunia',
  domain: 'https://servicedunia.com',
  phoneDisplay: '+91 98765 43210',
  phoneHref: 'tel:+919876543210',
  whatsappNumber: '919876543210',
  whatsappDiagnosisMessage: 'Hi ServiceDunia, I would like a free device diagnosis.',
  email: 'support@servicedunia.com',
  address: {
    street: 'Main Road',
    city: 'Macherla',
    district: 'Palnadu',
    state: 'Andhra Pradesh',
    stateCode: 'AP',
    postalCode: '522426',
    country: 'IN',
  },
  geo: {
    latitude: 16.4789,
    longitude: 79.4357,
  },
  openingHours: {
    label: 'Mon - Sat: 9 AM - 7 PM',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const,
    opens: '09:00',
    closes: '19:00',
  },
  serviceAreas: ['Macherla', 'Narasaraopet', 'Sattenapalle', 'Vinukonda', 'Gurazala', 'Palnadu'] as const,
} as const;

export function buildWhatsAppUrl(message: string = BUSINESS_SETTINGS.whatsappDiagnosisMessage): string {
  return `https://wa.me/${BUSINESS_SETTINGS.whatsappNumber}?text=${encodeURIComponent(message)}`;
}
