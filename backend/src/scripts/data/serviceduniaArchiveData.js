const { CONTENT_STATUS, CONTENT_TYPES } = require('../../constants');

const SERVICEDUNIA_ARCHIVE_SEED = [
  {
    title: 'Laptop Not Powering On or No Display: Safe First Checks in Macherla',
    slug: 'laptop-not-powering-on-no-display-first-checks-macherla',
    contentType: CONTENT_TYPES.TROUBLESHOOTING,
    status: CONTENT_STATUS.DRAFT,
    tags: ['laptop-repair', 'troubleshooting', 'motherboard', 'macherla'],
    excerpt: 'Simple safe checks for adapter LEDs, battery reset, and external monitor display before bench motherboard inspection.',
    content:
      'When a laptop fans spin without display or refuses to turn on, avoid repeatedly plugging in different unverified chargers. First check the adapter tip for loose fit and verify the DC charging LED. If safe on removable-battery models, hold the power button for 15 seconds with power disconnected to drain static charge. Connect an external monitor if available to check whether the LCD panel or backlight failed while the motherboard is booting. If power flickers off immediately or you notice a burnt smell or liquid spill, stop powering the laptop and request a free diagnosis on WhatsApp or visit ServiceDunia in Macherla so diagnostic testing can protect internal components.',
    seoTitle: 'Laptop Not Powering On or No Display Guide | ServiceDunia',
    seoDescription: 'Step-by-step safe checks for no-power or no-display laptops before bench motherboard diagnosis in Macherla, Palnadu.',
    faqItems: [
      {
        question: 'Should I force charge a dead laptop after a spill?',
        answer: 'No. Unplug the charger immediately and avoid turning the laptop on until moisture is cleaned and inspected.',
      },
    ],
  },
  {
    title: 'Laptop Screen Replacement Guide: Panels, Hinges and Cost Factors',
    slug: 'laptop-screen-replacement-panels-cost-factors-guide',
    contentType: CONTENT_TYPES.KNOWLEDGE_BASE,
    status: CONTENT_STATUS.DRAFT,
    tags: ['laptop-repair', 'repair-cost-guide', 'spare-parts', 'macherla'],
    excerpt: 'Understand HD vs IPS FHD vs high-refresh laptop screens, hinge checks, and how transparent diagnosis quotes are prepared.',
    content:
      'Laptop display quotes vary mainly by panel size, 30-pin or 40-pin eDP connector layout, IPS vs TN viewing angles, refresh rate, and touchscreen or Retina assembly requirements. Many screen cracks actually begin with stiff display hinges pressing on the plastic bezel. At ServiceDunia Macherla, technicians verify the exact panel part number on your laptop, inspect both hinges and video cables, and issue an itemized Non-GST estimate through your private Job Sheet link before installing any spare part.',
    seoTitle: 'Laptop Screen Replacement & Cost Factors Guide | ServiceDunia',
    seoDescription: 'Learn what affects laptop screen replacement compatibility, hinge alignment, and repair estimates in Macherla.',
    faqItems: [
      {
        question: 'Why does panel part code matching matter before replacement?',
        answer: 'Matching connector pins, brackets, brightness, and refresh rate prevents flickering and avoids strain on the eDP motherboard circuit.',
      },
    ],
  },
  {
    title: 'Why Is My Laptop Overheating? Fan Dust Cleaning and Thermal Care',
    slug: 'laptop-overheating-fan-cleaning-thermal-care-guide',
    contentType: CONTENT_TYPES.BLOG,
    status: CONTENT_STATUS.DRAFT,
    tags: ['laptop-repair', 'maintenance', 'overheating', 'palnadu'],
    excerpt: 'Dust buildup and dried thermal paste cause loud fans, slowdowns, and sudden shutdowns in hot weather.',
    content:
      'In warm weather across Macherla and Palnadu, clogged exhaust vents and aged thermal paste rapidly push CPU and GPU temperatures high enough to throttle speed or damage power ICs. Warning signs include hot palmrests, high fan noise during light browsing, and unexpected thermal shutdowns. Periodic preventive servicing clears compressed dust from cooling fins, renews high-conductivity thermal compound, and inspects cooling fan bearings before serious motherboard wear occurs.',
    seoTitle: 'Prevent Laptop Overheating & Fan Failure | ServiceDunia',
    seoDescription: 'Spot overheating symptoms early and learn how fan cleaning and thermal repasting protect laptop speed in Macherla.',
    faqItems: [
      {
        question: 'How often should laptop cooling vents be serviced?',
        answer: 'Most laptops benefit from internal dust cleaning and thermal paste inspection every 12 to 18 months depending on environment.',
      },
    ],
  },
  {
    title: 'SSD and RAM Upgrades: Speeding Up Slow Laptops and Office Desktops',
    slug: 'ssd-ram-upgrade-speed-up-slow-laptop-desktop',
    contentType: CONTENT_TYPES.KNOWLEDGE_BASE,
    status: CONTENT_STATUS.DRAFT,
    tags: ['desktop-repair', 'laptop-repair', 'maintenance', 'upgrades'],
    excerpt: 'Why switching from a mechanical hard drive to an NVMe or SATA SSD delivers the largest everyday speedup.',
    content:
      'A laptop or desktop taking two minutes to boot is frequently bottlenecked by an aging mechanical hard drive rather than the processor. Upgrading to a tested NVMe or SATA SSD alongside dual-channel RAM noticeably accelerates Windows startup, Tally/office billing apps, browser tabs, and OS updates while preserving existing files safely via cloning or fresh backup.',
    seoTitle: 'SSD & RAM Upgrade Guide for Laptops & PCs | ServiceDunia',
    seoDescription: 'Compare NVMe vs SATA SSD and RAM upgrades to revive slow laptops and office desktops in Macherla, Palnadu.',
    faqItems: [
      {
        question: 'Will my old photos and Tally folders be lost during an SSD upgrade?',
        answer: 'No. We back up or clone your authorized folders safely before migrating your OS to the new SSD.',
      },
    ],
  },
  {
    title: 'MacBook Charging and Battery Health Care for Air and Pro Users',
    slug: 'macbook-charging-battery-care-guide',
    contentType: CONTENT_TYPES.KNOWLEDGE_BASE,
    status: CONTENT_STATUS.DRAFT,
    tags: ['macbook-repair', 'macbook', 'battery', 'troubleshooting', 'macherla'],
    excerpt: 'Safe USB-C charging habits, recognizing battery swelling early, and protecting Apple logic boards.',
    content:
      'Trackpad stiffness or uneven bottom lid pressure on a MacBook Air or Pro is often an early physical sign of battery cell swelling. Unplug suspect cables, avoid pressing the lid closed forcefully, and request prompt inspection. Always use properly regulated USB-C PD chargers matching your MacBook wattage rating to protect delicate CD3215/CD3217 Type-C controller chips on the logic board.',
    seoTitle: 'MacBook Battery & USB-C Charging Care | ServiceDunia',
    seoDescription: 'Early warning signs of MacBook battery swelling and USB-C charging protection tips from ServiceDunia Macherla.',
  },
  {
    title: 'Deleted Files or Formatting Prompt? Data Recovery Safety Checklist',
    slug: 'data-recovery-safety-checklist-hdd-ssd',
    contentType: CONTENT_TYPES.TROUBLESHOOTING,
    status: CONTENT_STATUS.DRAFT,
    tags: ['data-recovery', 'troubleshooting', 'hard-drive', 'ssd'],
    excerpt: 'Why to stop writing to affected HDDs or SSDs immediately and how SSD TRIM affects deletion recovery.',
    content:
      'When Windows asks to format an external drive or accidental deletion happens, every new download or chkdsk repair attempt risks overwriting original file sectors. If a mechanical hard drive clicks or hums abnormally, disconnect power immediately instead of running repeated scans. On modern NVMe or SATA SSDs, once the operating system TRIM command clears deleted blocks, deleted files often cannot be restored by any software utility. No recovery can be guaranteed without inspection; ServiceDunia checks readable sector health first and advises honestly on logical recovery feasibility while keeping customer folders strictly private.',
    seoTitle: 'HDD & SSD Data Recovery Safety Steps | ServiceDunia',
    seoDescription: 'Avoid overwriting lost files — follow these immediate safety steps before data recovery in Macherla, Palnadu.',
  },
  {
    title: 'Common Office Printer Paper Jams, Streaks & Wi-Fi Setup Fixes',
    slug: 'printer-paper-jam-streaks-wifi-troubleshooting',
    contentType: CONTENT_TYPES.TROUBLESHOOTING,
    status: CONTENT_STATUS.DRAFT,
    tags: ['printer', 'troubleshooting', 'networking', 'macherla'],
    excerpt: 'Quick operator checks for pickup rollers, ink-head alignment, and static IP setup on shared office printers.',
    content:
      'Frequent paper misfeeds usually trace back to damp paper stacks, glazed pickup rollers, or torn scrap left inside the rear path. For shared billing counters in Macherla using laser or ink-tank Wi-Fi printers, assigning a static router IP reservation stops printer-offline errors after router restarts.',
    seoTitle: 'Printer Paper Jam & Wi-Fi Fixes | ServiceDunia',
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
      'Many shop owners only discover CCTV recording stopped weeks earlier when they actually need playback. Schedule periodic checks for DVR/NVR hard-disk health warnings, oxidized BNC connectors outdoors, failing 12V SMPS camera supplies causing black night-vision screens, and router port settings for smooth remote mobile viewing.',
    seoTitle: 'CCTV Camera & DVR Maintenance Guide | ServiceDunia',
    seoDescription: 'Keep home and business CCTV recording reliably with routine DVR HDD, power supply, and night-vision checks.',
  },
  {
    title: 'How ServiceDunia Transparent Diagnosis, Estimates & AMC Support Work',
    slug: 'transparent-diagnosis-repair-estimates-amc-guide',
    contentType: CONTENT_TYPES.KNOWLEDGE_BASE,
    status: CONTENT_STATUS.DRAFT,
    tags: ['repair-cost-guide', 'amc', 'pickup-delivery', 'doorstep'],
    excerpt: 'Learn about free inspection, customer Job Sheet links, Non-GST itemized bills, optional warranty, and business AMC.',
    content:
      'Whether you choose walk-in service, local doorstep visit, or workshop pickup & delivery in Macherla, ServiceDunia creates a tracked Job Sheet upon receipt. After diagnosis, we email your clear itemized repair estimate before starting work. If repair is not performed or you decline an estimate, no repair fee applies under our free diagnosis policy. Local clinics, schools, and shops can also inquire about preventive Annual Maintenance Contracts (AMC).',
    seoTitle: 'Free Diagnosis, Repair Approval & AMC Guide | ServiceDunia',
    seoDescription: 'Understand how ServiceDunia Job Sheets, free diagnosis, transparent estimates, and local AMC plans work in Macherla.',
  },
  {
    title: 'Windows Boot Errors & Frequent Restart Troubleshooting Guide',
    slug: 'windows-boot-restart-troubleshooting-guide-macherla',
    contentType: CONTENT_TYPES.TROUBLESHOOTING,
    status: CONTENT_STATUS.DRAFT,
    tags: ['laptop-repair', 'desktop-repair', 'boot-failure', 'troubleshooting'],
    excerpt: 'Safe checks for Automatic Repair loops, sudden restarts, and storage health warnings before reinstalling Windows.',
    content:
      'A Windows Blue Screen, Automatic Repair loop, or sudden restart can stem from failing SSD/HDD sectors, loose RAM modules, overheating, or corrupted boot records. Before running a clean OS reset that may erase desktop or Documents folders, unplug external USB drives, check whether critical files are backed up first, and note any stop code shown on screen. At ServiceDunia Macherla, technicians check drive health and memory stability before recommending OS recovery or component replacement.',
    seoTitle: 'Windows Boot Loop & Restart Troubleshooting | ServiceDunia',
    seoDescription: 'Safe troubleshooting checks before resetting a laptop or desktop stuck in Windows boot loops or restarts.',
  },
];

module.exports = { SERVICEDUNIA_ARCHIVE_SEED };
