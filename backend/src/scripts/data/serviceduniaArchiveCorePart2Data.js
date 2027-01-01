const { CONTENT_STATUS, CONTENT_TYPES } = require('../../constants');

const SERVICEDUNIA_ARCHIVE_CORE_PART2_SEED = [
  {
    title: 'Deleted Files or Formatting Prompt? Data Recovery Safety Checklist',
    slug: 'data-recovery-safety-checklist-hdd-ssd',
    contentType: CONTENT_TYPES.TROUBLESHOOTING,
    status: CONTENT_STATUS.DRAFT,
    tags: ['data-recovery', 'data-loss', 'storage-not-detected', 'troubleshooting', 'hard-drive', 'ssd'],
    relatedServiceSlugs: ['hard-drive-ssd-data-recovery-macherla', 'deleted-files-formatted-partition-recovery-macherla', 'dead-laptop-desktop-storage-extraction-macherla'],
    relatedBrandSlugs: ['western-digital-wd', 'seagate', 'sandisk', 'kingston', 'crucial', 'samsung'],
    excerpt: 'Immediate safety steps when drives ask to format, delete files, or click abnormally—plus SSD TRIM reality.',
    quickAnswer: 'Stop saving new files or running chkdsk immediately, power off clicking mechanical hard drives, and bring the drive to ServiceDunia Macherla for read-only sector imaging checks.',
    content: [
      '## Symptoms & Risk Factors',
      '- "You need to format the disk before using it", RAW partition status, 0-byte USB folders, or repeated mechanical clicking.',
      '## Immediate Safety Rules Before Diagnosis',
      '1. Never save downloads, recovery software installers, or OS updates onto the affected drive.',
      '2. Do not run Windows chkdsk /f on unstable drives; it modifies directory tables permanently.',
      '3. Disconnect clicking HDDs right away to avoid platter surface scratching.',
      '## Realistic Feasibility & TRIM Limitations',
      'No recovery outcome can be promised before bench inspection. On modern NVMe or SATA SSDs, Windows/macOS TRIM commands ' +
        'permanently erase deleted blocks shortly after deletion, making software recovery impossible in many cases. All customer files remain strictly private at our Macherla centre.',
      '## SSD vs. HDD Data Recovery Comparison',
      '| Storage Media | Common Failure Patterns | TRIM / Overwrite Behaviour | First Step Before Diagnosis |',
      '|---|---|---|---|',
      '| Mechanical HDD | Accidental format, RAW drive, bad sectors, head/PCB wear ' +
        '| Old sectors stay intact until overwritten or scratched ' +
        '| Unplug clicking drives; explore [HDD & SSD recovery](/services/data-recovery/hard-drive-ssd-data-recovery-macherla) |',
      '| SATA / NVMe SSD | OS crash, deleted partition, controller/power drop | OS TRIM clears deleted blocks quickly on working SSDs | Power off promptly to maximize read-only block capture |',
      '| USB / SD Card | Unplug without eject, RAW prompt, accidentally cleared card | Rewriting new photos overwrites previous file clusters fast | Lock SD tab and avoid shooting more files |',
    ].join('\n\n'),
    seoTitle: 'HDD & SSD Data Recovery Safety Steps',
    seoDescription: 'Avoid overwriting lost files and understand SSD TRIM vs HDD imaging limits before data recovery in Macherla.',
    faqItems: [
      { question: 'Is data recovery 100% guaranteed on any broken drive?', answer: 'No. Recoverability depends on sector readability, mechanical condition, encryption keys, and whether SSD TRIM has cleared deleted blocks.' },
      { question: 'Can I install recovery software onto the same drive I lost files from?', answer: 'No. Installing tools on the affected drive risks overwriting your recoverable file sectors.' },
      { question: 'Are customer folders kept confidential during recovery?', answer: 'Yes. Drives are imaged strictly for recovery verification and transferred only to customer-approved storage.' },
    ],
  },
  {
    title: 'Common Office Printer Paper Jams, Streaks & Wi-Fi Setup Fixes',
    slug: 'printer-paper-jam-streaks-wifi-troubleshooting',
    contentType: CONTENT_TYPES.TROUBLESHOOTING,
    status: CONTENT_STATUS.DRAFT,
    tags: ['printer', 'troubleshooting', 'networking', 'macherla'],
    excerpt: 'Quick operator checks for pickup rollers, ink-head alignment, and static IP setup on shared office printers.',
    content:
      'Frequent paper misfeeds usually trace back to damp paper stacks, glazed pickup rollers, or torn scrap left inside the rear path. ' +
        'For shared billing counters in Macherla using laser or ink-tank Wi-Fi printers, assigning a static router IP reservation stops printer-offline errors after router restarts.',
    seoTitle: 'Printer Paper Jam & Wi-Fi Fixes',
    seoDescription: 'Resolve recurring paper jams, print lines, and shared office printer offline issues across Macherla, Palnadu.',
  },
  {
    title: 'Shop & Home CCTV Maintenance Checklist: DVR Storage, SMPS & Mobile View',
    slug: 'cctv-maintenance-checklist-dvr-storage-mobile-view',
    contentType: CONTENT_TYPES.BLOG,
    status: CONTENT_STATUS.DRAFT,
    tags: ['cctv', 'maintenance', 'networking', 'palnadu'],
    excerpt: 'Prevent silent footage loss by checking surveillance hard disks, camera power adapters, and night IR quality.',
    content:
      'Many shop owners only discover CCTV recording stopped weeks earlier when they actually need playback. Schedule periodic checks for ' +
        'DVR/NVR hard-disk health warnings, oxidized BNC connectors outdoors, failing 12V SMPS camera supplies causing black night-vision screens, and router port settings for smooth remote mobile viewing.',
    seoTitle: 'CCTV Camera & DVR Maintenance Guide',
    seoDescription: 'Keep home and business CCTV recording reliably with routine DVR HDD, power supply, and night-vision checks.',
  },
  {
    title: 'How ServiceDunia Free Diagnosis, Job Sheets & Written Estimates Work',
    slug: 'transparent-diagnosis-repair-estimates-amc-guide',
    contentType: CONTENT_TYPES.KNOWLEDGE_BASE,
    status: CONTENT_STATUS.DRAFT,
    tags: ['laptop-repair', 'macbook-repair', 'desktop-repair', 'data-recovery', 'repair-cost-guide', 'macherla', 'palnadu'],
    relatedServiceSlugs: ['laptop-diagnosis-health-check-macherla', 'macbook-air-pro-repair-macherla', 'desktop-pc-repair-smps-upgrade-macherla'],
    excerpt: 'Understand walk-in inspection at our Macherla repair centre, Job Sheet tracking, written approval quotes, and our zero-fee unapproved diagnosis rule.',
    quickAnswer: 'Bring your device to ServiceDunia Macherla (our single physical repair centre) or message +91 79015 46167 on WhatsApp: intake receives a Job Sheet, diagnosis is free, and paid repairs start only after your written approval.',
    content: [
      '## How Walk-In Bench Intake & Diagnosis Works',
      '1. Message us on WhatsApp (+91 79015 46167) or walk into ServiceDunia Macherla (Palnadu District, Andhra Pradesh) with your device.',
      '2. Every intake receives a unique Job Sheet number documenting physical condition and customer-reported symptoms.',
      '3. Technicians test power rails, storage SMART health, display signal, and parts compatibility before disassembly quotes.',
      '## Written Estimate Approval & Zero-Surprise Policy',
      '- Before any paid repair or spare part order begins, you receive an itemized Non-GST written estimate via email/Job Sheet link to Approve or Decline.',
      '- If you decline an estimate or if the device is unrepairable, no repair charge applies under our free diagnosis policy.',
      '## Physical Centre Note for Palnadu Customers',
      'ServiceDunia operates exclusively from our Macherla repair centre—we do not operate branch shops or home-visit collection vans. ' +
        'Customers across Gurazala, Piduguralla, Rentachintala, Veldurthi, and surrounding villages can message +91 79015 46167 before visiting.',
    ].join('\n\n'),
    seoTitle: 'Free Diagnosis & Job Sheet Approval Policy',
    seoDescription: 'Learn how ServiceDunia Macherla Free Diagnosis, private Job Sheet quotes, and Non-GST billing work before any paid repair.',
    faqItems: [
      { question: 'Is initial laptop diagnosis really free if I decline the repair?', answer: 'Yes. Standard fault inspection carries zero repair fee if you decide not to proceed with the quoted repair.' },
      { question: 'Does ServiceDunia operate doorstep vans or sub-branches outside Macherla?', answer: 'No. Macherla is our sole physical repair centre; all bench testing, parts swaps, and data recovery happen there.' },
      { question: 'How do I approve or reject a repair estimate?', answer: 'Once bench inspection finishes, you receive a private Job Sheet link to review the itemized quote and confirm your decision.' },
    ],
  },
  {
    title: 'Windows Boot Errors, BSOD & Frequent Restart Troubleshooting Guide',
    slug: 'windows-boot-restart-troubleshooting-guide-macherla',
    contentType: CONTENT_TYPES.TROUBLESHOOTING,
    status: CONTENT_STATUS.DRAFT,
    tags: ['laptop-repair', 'desktop-repair', 'boot-failure', 'frequent-restart', 'windows-software-issue', 'troubleshooting'],
    relatedServiceSlugs: ['laptop-windows-os-software-repair-macherla', 'desktop-windows-os-driver-software-repair-macherla'],
    relatedBrandSlugs: ['dell', 'hp', 'lenovo', 'asus', 'acer'],
    excerpt: 'Safe checks for Windows Blue Screens, Automatic Repair loops, and unexpected restarts before resetting Windows.',
    quickAnswer: 'Unplug extra USB drives, photograph any BSOD stop code, back up Tally/Documents folders first, and let ServiceDunia test SSD and RAM health before reinstalling Windows.',
    content: [
      '## Common Symptoms & Underlying Causes',
      '- "Preparing Automatic Repair" loops, Inaccessible Boot Device errors, sudden restarts under load, or Windows Update stalls.',
      '- Frequent causes include failing SSD/HDD bad sectors, loose SODIMM/DIMM RAM contacts, overheating shutdowns, or corrupted EFI boot partitions.',
      '## Safe Initial Checks',
      '1. Disconnect external USB drives or SD cards that might interfere with boot order.',
      '2. Do not run Reset This PC ("Remove everything") if critical business or family files are unbacked up.',
      '## Diagnosis & Repair vs. OS Reinstall',
      'Hardware checks run first in Macherla (SMART drive test + RAM stability) because reinstalling Windows onto a dying SSD wastes effort and risks data loss.',
    ].join('\n\n'),
    seoTitle: 'Windows Boot Loop, BSOD & Restart Guide',
    seoDescription: 'Safe checks for Windows Automatic Repair loops, BSOD crashes, and sudden restarts in Macherla, Palnadu.',
    faqItems: [
      { question: 'Will reinstalling Windows fix every Automatic Repair loop?', answer: 'Only if the SSD/HDD and RAM are healthy; if the storage drive has failing sectors, replacement plus data backup is needed first.' },
      { question: 'Can you save Desktop and Tally files from an unbootable Windows PC?', answer: 'Yes, if the SSD/HDD is readable and BitLocker recovery keys (if enabled) are available.' },
      { question: 'Why do laptops restart randomly after 10–15 minutes?', answer: 'Sudden restarts commonly point to clogged cooling fans causing thermal cutoff, failing RAM, or motherboard power rail instability.' },
    ],
  },
];

module.exports = { SERVICEDUNIA_ARCHIVE_CORE_PART2_SEED };
