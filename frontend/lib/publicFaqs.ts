import { BUSINESS_SETTINGS, type FaqItemDto } from '@servicedunia/contracts';

const { street, city, district, state, postalCode } = BUSINESS_SETTINGS.address;

export const ABOUT_FAQS: FaqItemDto[] = [
  {
    question: 'Is ServiceDunia an authorised service centre?',
    answer:
      `No. ServiceDunia is an independent computer repair and data recovery centre in ${city}, ${district}, ${state}` +
      '—not a manufacturer-authorised service centre, partner, or affiliate for Apple, Dell, HP, Lenovo, Asus, Acer, MSI, or any printer or storage brand.',
  },
  {
    question: 'Where can I repair my MacBook in Macherla?',
    answer:
      `You can bring your MacBook Air or MacBook Pro (Intel or Apple Silicon) to ServiceDunia at ${street}, ${city}, ${district} (${postalCode}) ` +
      'for independent diagnostics, charging, Retina display, keyboard, thermal, and macOS recovery services. ' +
      'For active AppleCare or in-warranty claims, visit an Apple Authorised Service Provider first.',
  },
  {
    question: 'Can I repair my laptop outside an authorised service centre?',
    answer:
      'Yes. Once your manufacturer warranty expires—or for physical damage, liquid spills, hinge failures, or upgrades not covered by warranty—' +
      'independent repair centres like ServiceDunia can diagnose and service Windows laptops and MacBooks with written estimates before work begins.',
  },
  {
    question: 'Does independent repair affect my existing manufacturer warranty?',
    answer:
      'Disassembly or component replacement by a non-authorised third party can affect remaining manufacturer warranty coverage for affected parts. ' +
      'If your device is still under active manufacturer warranty or accidental damage protection, check official brand support first before opting for independent service.',
  },
  {
    question: 'What happens when my manufacturer warranty expires?',
    answer:
      `Out-of-warranty devices remain fully serviceable. At ServiceDunia ${city}, initial bench diagnosis is free; ` +
      'we inspect the exact failing part (battery, SSD, RAM, display, hinge, fan, or motherboard circuit) and share an itemized written Job Sheet quote for your approval.',
  },
  {
    question: 'Can a laptop motherboard be repaired instead of replaced?',
    answer:
      'Often yes. Localized faults such as shorted power rails, faulty DC/USB-C charging ports, power ICs, or BIOS corruption can frequently be repaired at component level. ' +
      'If PCB layers are burnt or a soldered CPU/GPU die has failed, we disclose that honestly and recommend board replacement instead.',
  },
  {
    question: 'What should I do when a manufacturer recommends device replacement?',
    answer:
      'Ask whether the recommendation is due to active warranty exchange rules or out-of-warranty full assembly replacement. ' +
      'If your warranty has expired and you want a second opinion or need files rescued first, request a free bench inspection at ServiceDunia before replacing the whole device.',
  },
  {
    question: 'Can data be recovered from a damaged laptop, HDD or SSD?',
    answer:
      'In many cases, yes. On dead laptops with removable M.2 NVMe or SATA drives, files can often be extracted read-only provided BitLocker or FileVault keys are available. ' +
      'On clicking hard drives or TRIM-enabled SSDs, recovery limits exist and are explained honestly after inspection.',
  },
  {
    question: 'How can I choose a reliable laptop service centre?',
    answer:
      'Look for transparent upfront inspection, clear written estimates before paid work, honest disclosure of independent vs. authorised status, ' +
      'serial-matched spare parts, data privacy practices, and clear repair warranty terms documented on a Job Sheet.',
  },
  {
    question: 'Where is ServiceDunia located and how is customer data protected?',
    answer:
      `ServiceDunia operates at ${street}, ${city}, ${district}, ${state} (${postalCode}). ` +
      'Standard hardware repairs (screen, battery, keyboard, fan, SMPS) do not erase your drive, and storage recovery scans run read-only under strict privacy.',
  },
];
