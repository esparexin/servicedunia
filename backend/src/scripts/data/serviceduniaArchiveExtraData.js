const { CONTENT_STATUS, CONTENT_TYPES } = require('../../constants');

const SERVICEDUNIA_ARCHIVE_EXTRA_SEED = [
  {
    title: 'Dell, HP & Lenovo Laptop Hinge Repair vs. Lid Replacement Guide',
    slug: 'dell-hp-lenovo-hinge-body-repair-guide',
    contentType: CONTENT_TYPES.KNOWLEDGE_BASE,
    status: CONTENT_STATUS.DRAFT,
    tags: ['laptop-repair', 'dell', 'hp', 'lenovo', 'hinge-body-port', 'macherla'],
    excerpt: 'Why stiff hinges crack laptop bezels on Inspiron, Pavilion, and IdeaPad units and how mount reinforcement works.',
    content:
      'A tight laptop hinge puts pulling force directly onto tiny brass screw inserts inside the plastic back cover or palm rest. ' +
      'Once one mount snaps on Dell Inspiron, HP Pavilion, or Lenovo IdeaPad notebooks, opening the lid further bends the LCD bezel and pinches display or Wi-Fi cables. ' +
      'At ServiceDunia Macherla, technicians ease hinge tension, inspect cable routing, and recommend structural mount restoration or a matched lid/palm-rest replacement after free bench inspection.',
    seoTitle: 'Laptop Hinge & Bezel Repair Guide (Dell, HP, Lenovo) | ServiceDunia',
    seoDescription: 'Understand stiff laptop hinges, broken brass mounts, and bezel vs lid replacement for Dell, HP, and Lenovo.',
    faqItems: [
      {
        question: 'Can broken laptop hinge mounts be repaired without replacing the screen?',
        answer: 'Yes, if the LCD panel is uncracked; early hinge and mount restoration prevents screen cable pinching.',
      },
    ],
  },
  {
    title: 'Gaming Laptop Cooling & GPU Thermal Care for Asus, Acer, MSI & Lenovo',
    slug: 'gaming-laptop-overheating-gpu-cooling-guide-asus-acer-msi-lenovo',
    contentType: CONTENT_TYPES.TROUBLESHOOTING,
    status: CONTENT_STATUS.DRAFT,
    tags: ['laptop-repair', 'asus', 'acer', 'msi', 'lenovo', 'overheating', 'gaming-gpu-issue'],
    excerpt: 'Stop FPS drops and sudden thermal shutdowns on ROG, TUF, Nitro, Legion, Victus, and Katana gaming laptops.',
    content:
      'Gaming laptops like Asus ROG/TUF, Acer Nitro/Predator, Lenovo Legion/LOQ, HP Victus/Omen, MSI Katana, and Alienware move high wattage through dense dual-fan copper heatsinks. ' +
      'In warm Palnadu weather, lint mats quickly block exhaust fins while factory thermal paste dries out, forcing GPU/CPU clocks down. ' +
      'Preventive thermal service every 6 to 12 months cleans heatsinks, renews paste and VRM thermal pads, and verifies fan bearings without risking your files.',
    seoTitle: 'Gaming Laptop Cooling & GPU Throttling Guide | ServiceDunia',
    seoDescription: 'Prevent gaming laptop overheating, FPS drops, and shutdowns on Asus, Acer, Lenovo, HP, and MSI laptops.',
  },
  {
    title: 'Soldered RAM vs. Upgradable Slots: Ultrabook & Surface Upgrade Guide',
    slug: 'soldered-ram-ssd-vs-upgradable-laptops-surface-ultrabook-guide',
    contentType: CONTENT_TYPES.KNOWLEDGE_BASE,
    status: CONTENT_STATUS.DRAFT,
    tags: ['laptop-repair', 'microsoft', 'samsung', 'lg', 'macbook-repair', 'upgrades'],
    excerpt: 'Know which laptops support DDR RAM and NVMe SSD upgrades versus soldered LPDDR memory before ordering parts.',
    content:
      'Not every slow laptop can add memory. Business and standard series like Dell Latitude, HP ProBook, Lenovo ThinkPad, and Acer Aspire usually provide SODIMM RAM and M.2 NVMe bays, ' +
      'whereas ultra-thin models such as Dell XPS, Lenovo Yoga, Acer Swift, Samsung Galaxy Book, LG Gram, Huawei MateBook, Microsoft Surface, and Apple Silicon MacBooks use soldered LPDDR RAM. ' +
      'ServiceDunia verifies exact motherboard slots free before recommending an upgrade.',
    seoTitle: 'Soldered RAM vs. Upgradable Laptop RAM & SSD Guide | ServiceDunia',
    seoDescription: 'Check whether your ultrabook, Surface, or MacBook supports RAM and SSD upgrades before ordering parts.',
  },
  {
    title: 'Laptop USB-C Charging, DC Jack & Charging IC Faults Explained',
    slug: 'laptop-usb-c-charging-dc-jack-power-ic-guide',
    contentType: CONTENT_TYPES.TROUBLESHOOTING,
    status: CONTENT_STATUS.DRAFT,
    tags: ['laptop-repair', 'macbook-repair', 'not-charging', 'charging-ic-port', 'macherla'],
    excerpt: 'Why a laptop stops charging even with a new adapter — isolating charger, DC port, USB-C PD, and charging IC faults.',
    content:
      'When a battery stops charging or only charges at a specific cable angle, the fault may lie in a bent DC power jack, a damaged adapter smart-ID pin, a worn USB-C receptacle, or the motherboard charging IC. ' +
      'Avoid forcing loose plugs or using unverified universal chargers that can short the Power Delivery controller. ' +
      'At ServiceDunia Macherla, we test adapter wattage, port continuity, and battery health before quoting port or board repair.',
    seoTitle: 'Laptop USB-C, DC Jack & Charging IC Guide | ServiceDunia',
    seoDescription: 'Troubleshoot laptop charging failures, loose DC jacks, USB-C PD ports, and charging IC faults safely.',
  },
  {
    title: 'Liquid Spill First Aid for Windows Laptops & MacBooks',
    slug: 'liquid-spill-first-aid-windows-laptop-macbook-guide',
    contentType: CONTENT_TYPES.TROUBLESHOOTING,
    status: CONTENT_STATUS.DRAFT,
    tags: ['laptop-repair', 'macbook-repair', 'liquid-damage', 'apple', 'macherla'],
    excerpt: 'Immediate power-off steps after water, tea, or coffee spills to protect logic boards and stored data.',
    content:
      'Liquid spills are time-sensitive because energized circuits corrode copper pads and IC legs within hours. ' +
      'Immediately hold the power button to force shut down, unplug the charger, wipe visible moisture, and keep the lid open upside down away from the display. ' +
      'Never use a hot hairdryer or bury the laptop in rice, which leaves sugary residue inside. Bring it to ServiceDunia Macherla promptly for battery isolation and corrosion inspection.',
    seoTitle: 'Laptop & MacBook Liquid Spill First Aid Guide | ServiceDunia',
    seoDescription: 'Follow safe immediate steps after a water, tea, or coffee spill on your laptop or MacBook in Macherla.',
  },
  {
    title: 'BIOS Update Failure or Black Screen? Firmware Recovery Guide',
    slug: 'bios-uefi-update-failure-no-display-recovery-guide',
    contentType: CONTENT_TYPES.TROUBLESHOOTING,
    status: CONTENT_STATUS.DRAFT,
    tags: ['laptop-repair', 'desktop-repair', 'bios-firmware-error', 'no-display', 'troubleshooting'],
    excerpt: 'Why laptops turn on with fans spinning and black screen after interrupted BIOS updates or CMOS faults.',
    content:
      'An unexpected power outage or forced shutdown during a Windows-pushed BIOS update can leave a laptop powering on with keyboard lights and spinning fans but no display. ' +
      'Before repeatedly holding the power switch or removing drives blindly, note any blink-code pattern on the Caps Lock or charging LED. ' +
      'ServiceDunia checks CMOS/RTC resets, BIOS recovery partitions, and firmware chip integrity while keeping your SSD data untouched.',
    seoTitle: 'BIOS Update Failure & Black Screen Recovery Guide | ServiceDunia',
    seoDescription: 'Understand black-screen symptoms after interrupted BIOS updates and safe UEFI recovery checks.',
  },
  {
    title: 'Touchscreen Ghost Touch & 2-in-1 Display Repair Guide',
    slug: 'touchscreen-2-in-1-ghost-touch-display-repair-guide',
    contentType: CONTENT_TYPES.KNOWLEDGE_BASE,
    status: CONTENT_STATUS.DRAFT,
    tags: ['laptop-repair', 'microsoft', 'lenovo', 'hp', 'touchscreen-fault', 'display-damage'],
    excerpt: 'Why 2-in-1 laptops and Microsoft Surface screens register phantom clicks and how bonded assemblies are replaced.',
    content:
      'Phantom clicks (ghost touch) or dead touch zones on Lenovo Yoga, HP Envy/Spectre, Dell Inspiron 2-in-1, and Microsoft Surface laptops are commonly triggered by hairline corner cracks, bezel moisture, or failing digitizer controller boards. ' +
      'Because modern touchscreen layers are optically bonded to the LCD panel, replacing only outer glass is rarely practical. ' +
      'Our technicians verify whether hardware module replacement or safe touch-input isolation fits your budget.',
    seoTitle: '2-in-1 Touchscreen & Ghost Touch Repair Guide | ServiceDunia',
    seoDescription: 'Diagnose ghost touch, cracked digitizers, and optically bonded touchscreen assemblies on 2-in-1 laptops.',
  },
  {
    title: 'Laptop & Data Care Checklist for Macherla & Palnadu Users',
    slug: 'palnadu-student-office-laptop-care-macherla-guide',
    contentType: CONTENT_TYPES.BLOG,
    status: CONTENT_STATUS.DRAFT,
    tags: ['laptop-repair', 'data-recovery', 'maintenance', 'macherla', 'palnadu'],
    excerpt: 'Simple voltage protection, heat care, and Tally/photo backup habits for students and offices across Palnadu.',
    content:
      'Power fluctuations, summer heat, and rough travel between towns like Gurazala, Piduguralla, Rentachintala, Veldurthi, and Macherla account for most preventable laptop failures. ' +
      'Use a surge-protected socket when charging, carry padded sleeves so lids do not press keyboards onto screens, keep vents clear on hard surfaces, ' +
      'and maintain a regular external backup of Tally, school, and family folders before any warning signs turn into downtime.',
    seoTitle: 'Laptop & Data Care Checklist for Palnadu & Macherla | ServiceDunia',
    seoDescription: 'Practical surge protection, heat care, and backup habits for laptops and office PCs across Macherla & Palnadu.',
  },
];

module.exports = { SERVICEDUNIA_ARCHIVE_EXTRA_SEED };
