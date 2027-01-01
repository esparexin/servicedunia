const { CONTENT_STATUS, CONTENT_TYPES } = require('../../constants');

const SERVICEDUNIA_ARCHIVE_SEO_GUIDES_PART2 = [
  {
    title: 'Hard Drive Warranty Replacement vs Data Recovery: Protect Your Files First',
    slug: 'hard-drive-warranty-replacement-vs-data-recovery',
    contentType: CONTENT_TYPES.KNOWLEDGE_BASE,
    status: CONTENT_STATUS.DRAFT,
    tags: [
      'data-recovery',
      'warranty-replacement',
      'data-loss',
      'storage-not-detected',
      'seagate',
      'western-digital-wd',
      'macherla',
    ],
    relatedServiceSlugs: [
      'hard-drive-ssd-data-recovery-macherla',
      'external-hard-drive-portable-ssd-recovery-macherla',
      'dead-laptop-desktop-storage-extraction-macherla',
    ],
    relatedBrandSlugs: ['seagate', 'western-digital-wd', 'sandisk', 'kingston', 'crucial', 'samsung'],
    excerpt:
      'Why manufacturer RMA swaps replace your Seagate, WD, or SanDisk drive without saving files—and what to do before claiming warranty.',
    quickAnswer:
      'Manufacturer warranty replacements (RMA) exchange a failing HDD or SSD for a replacement unit and do not recover your personal files. Always evaluate read-only data recovery first if photos, Tally backups, or business documents on the drive matter.',
    content: [
      '## Why Drive Warranty Claims Do Not Recover Data',
      '- Standard Seagate, Western Digital (WD), SanDisk, Kingston, and Crucial warranty replacements verify serial/health status and issue a replacement drive—your original unit is wiped or recycled.',
      '## Safe Sequence When a Drive Still Under Warranty Fails',
      '1. **Stop Writing New Files:** Do not format RAW prompts or run repeated disk-repair scans.',
      '2. **Check Read-Only Extraction First:** At ServiceDunia Macherla, we inspect drive visibility read-only and explain honest limits (such as mechanical clicking or SSD TRIM) before any paid work.',
      '3. **Claim Manufacturer RMA Afterward:** Once your important folders are safely backed up, submit the failing hardware through the brand official warranty portal.',
    ].join('\n\n'),
    seoTitle: 'Hard Drive Warranty Replacement vs Data Recovery | ServiceDunia',
    seoDescription:
      'Understand why Seagate, WD & SanDisk warranty replacements erase data—and how to recover files safely first in Macherla.',
    faqItems: [
      {
        question: 'Will Seagate or WD recover my photos during a warranty replacement?',
        answer: 'No. Standard manufacturer warranty RMA replaces faulty storage hardware and does not return your stored files.',
      },
      {
        question: 'Can data be recovered from a damaged HDD or SSD before claiming warranty?',
        answer: 'Readable failing drives and logical partition faults can often be imaged read-only first; severe mechanical clicks or TRIM-cleared SSDs have limits disclosed upfront.',
      },
      {
        question: 'Does checking readability at ServiceDunia erase my drive?',
        answer: 'No. Initial inspection and logical extraction run read-only under strict customer privacy.',
      },
    ],
  },
  {
    title: 'What to Do Before Submitting Your Laptop for Repair: Data & Safety Checklist',
    slug: 'before-submitting-laptop-for-repair-checklist',
    contentType: CONTENT_TYPES.TROUBLESHOOTING,
    status: CONTENT_STATUS.DRAFT,
    tags: [
      'laptop-repair',
      'data-recovery',
      'data-loss',
      'maintenance',
      'macherla',
    ],
    relatedServiceSlugs: [
      'laptop-diagnosis-health-check-macherla',
      'dead-laptop-desktop-storage-extraction-macherla',
    ],
    relatedBrandSlugs: ['dell', 'hp', 'lenovo', 'asus', 'acer', 'apple'],
    excerpt:
      'Five quick steps—backups, BitLocker recovery keys, charger check, and symptom notes—to protect your files before laptop service.',
    quickAnswer:
      'If your laptop still boots, back up important Tally, exam, and photo folders, locate your 48-digit BitLocker or FileVault recovery key, remove external USB/SD cards, and bring your original charger for accurate power diagnosis.',
    content: [
      '## 5-Step Pre-Repair Checklist',
      '1. **Back Up Critical Folders (If Bootable):** Copy essential work and family files onto an external drive or cloud storage.',
      '2. **Save Your BitLocker / FileVault Key:** Windows 11/10 often enables Device Encryption automatically—keep your 48-digit Microsoft recovery key handy.',
      '3. **Remove External Media & Accessories:** Take out SD cards, USB receivers, and pen drives unless they are part of the fault.',
      '4. **Bring Your Original Charger:** Adapter voltage drops or frayed cables frequently mimic dead-motherboard symptoms.',
      '5. **Note Exact Symptoms & Spill Timing:** Tell technicians whether a drop, Windows/BIOS update, or liquid spill occurred first.',
    ].join('\n\n'),
    seoTitle: 'Checklist Before Submitting Your Laptop for Repair | ServiceDunia',
    seoDescription:
      'Protect files, save BitLocker keys, and prepare your charger and symptom notes before laptop repair in Macherla, Palnadu.',
    faqItems: [
      {
        question: 'Do I need to format my laptop before submitting it for hardware repair?',
        answer: 'No. Screen, battery, fan, hinge, and keyboard repairs do not require formatting your SSD or HDD.',
      },
      {
        question: 'Why does BitLocker recovery key matter during repair?',
        answer: 'Firmware updates, motherboard swaps, or external drive extraction may ask for your 48-digit BitLocker recovery key to unlock encrypted Windows drives.',
      },
      {
        question: 'Should I bring my laptop charger to the service centre?',
        answer: 'Yes. Testing your original adapter alongside the laptop helps isolate charger faults from DC jack or motherboard power faults.',
      },
    ],
  },
  {
    title: 'How to Choose a Reliable Laptop Repair Centre in Macherla & Palnadu',
    slug: 'how-to-choose-reliable-laptop-repair-centre-macherla',
    contentType: CONTENT_TYPES.BLOG,
    status: CONTENT_STATUS.DRAFT,
    tags: [
      'laptop-repair',
      'authorised-vs-independent',
      'repair-cost-guide',
      'macherla',
      'palnadu',
    ],
    relatedServiceSlugs: [
      'laptop-diagnosis-health-check-macherla',
      'chip-level-laptop-motherboard-repair-macherla',
      'hard-drive-ssd-data-recovery-macherla',
    ],
    relatedBrandSlugs: ['dell', 'hp', 'lenovo', 'asus', 'acer', 'apple'],
    excerpt:
      'Five practical standards to evaluate any computer service centre in Macherla and Palnadu: written estimates, transparency, data privacy, and parts clarity.',
    quickAnswer:
      'Choose a laptop service centre that discloses whether it is independent or authorised, performs upfront inspection before quoting, gives written Job Sheet estimates, respects your data privacy, and states clear repair warranty terms.',
    content: [
      '## 5 Signs of a Trustworthy Independent Repair Centre',
      '1. **Honest Business Status:** Never claims fake brand authorisation; points in-warranty customers to official brand centres when appropriate.',
      '2. **Inspection Before Pricing:** Explains the diagnosed cause and shares a written quote before opening or ordering parts.',
      '3. **Repair vs. Replacement Transparency:** Evaluates localized board, hinge, or port repair honestly alongside full replacement.',
      '4. **Exact Model & Part Matching:** Confirms RAM slots, eDP screen pins, and battery part codes by serial number.',
      '5. **Written Job Sheet & Data Privacy:** Tracks every check, estimate approval, and repair warranty clearly without altering personal files.',
    ].join('\n\n'),
    seoTitle: 'Choose a Reliable Laptop Repair Centre in Macherla | ServiceDunia',
    seoDescription:
      'What to check before handing over your laptop in Macherla & Palnadu: written quotes, data safety, parts matching & independent transparency.',
    faqItems: [
      {
        question: 'How can I verify if a repair shop is honest about quotes?',
        answer: 'Ask for an itemized written estimate and customer approval record before any repair or part replacement begins.',
      },
      {
        question: 'Does ServiceDunia provide written Job Sheets and invoices in Macherla?',
        answer: 'Yes. Every bench check at ServiceDunia uses a sequential Job Sheet for diagnosis, written approval, billing, and stated repair warranty.',
      },
      {
        question: 'Can customers from Gurazala, Piduguralla, or Rentachintala message before visiting?',
        answer: 'Yes. Share your model and symptoms on WhatsApp (+91 79015 46167) before visiting our Macherla repair centre.',
      },
    ],
  },
];

module.exports = { SERVICEDUNIA_ARCHIVE_SEO_GUIDES_PART2 };
