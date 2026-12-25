const {
  GAMING_BRANDS,
  GAMING_WORKSTATION_FAMILIES,
  TOUCHSCREEN_BRANDS,
  TOUCHSCREEN_FAMILIES,
  svc,
} = require('./serviceduniaLaptopServicesData');

const EXTRA_LAPTOP_SERVICES = [
  svc({
    title: 'Laptop USB, HDMI, LAN, Audio & Wi-Fi / Bluetooth Repair',
    slug: 'laptop-ports-wifi-connectivity-repair-macherla',
    symptomKeys: ['hinge_body_port', 'wireless_fault'],
    shortDescription: 'USB-A, USB-C, Thunderbolt, HDMI, LAN, audio jack, SD card reader, Wi-Fi card, Bluetooth, and antenna repair.',
    description:
      'Restore physical ports and wireless connectivity: USB-A/USB-C and Thunderbolt port repair, HDMI display output checks, ' +
      'RJ45 LAN and headphone audio jack repair, SD card reader troubleshooting, and M.2 Wi-Fi, Bluetooth, and lid antenna repair.',
    metaTitle: 'Laptop Ports, Wi-Fi & Bluetooth Repair Macherla | ServiceDunia',
    metaDescription: 'USB-C, Thunderbolt, HDMI, LAN, SD slot, audio jack, Wi-Fi, and Bluetooth repair for laptops in Macherla.',
    keywords: ['laptop usb c hdmi repair macherla', 'laptop wifi bluetooth repair palnadu'],
  }),
  svc({
    title: 'Laptop Webcam, Speaker & Microphone Repair',
    slug: 'laptop-audio-webcam-microphone-repair-macherla',
    symptomKeys: ['audio_webcam_fault'],
    shortDescription: 'Webcam replacement, camera cable and detection fixes, speaker replacement, microphone, and audio repair.',
    description:
      'Built-in camera and audio servicing: webcam module replacement, hinge camera flex cable and device-detection checks, ' +
      'crackling or silent speaker replacement, internal microphone repair, and audio/camera driver checks.',
    metaTitle: 'Laptop Webcam, Speaker & Mic Repair Macherla | ServiceDunia',
    metaDescription: 'Fix laptop webcam detection, camera cables, crackling speakers, and microphone faults in Macherla.',
    keywords: ['laptop webcam repair macherla', 'laptop speaker microphone repair palnadu'],
  }),
  svc({
    title: 'Laptop Slow Performance, Freezing & Windows OS Repair',
    slug: 'laptop-windows-os-software-repair-macherla',
    symptomKeys: ['boot_failure', 'slow_performance', 'windows_software_issue'],
    isPopular: true,
    shortDescription: 'Slow laptop, freezing, hanging, blue screen BSOD, boot failure, Windows reinstall, drivers, and backup.',
    description:
      'Resolve slow laptops, freezing, hanging, Windows Blue Screen (BSOD) crashes, startup loops, official driver setup, ' +
      'Windows Update errors, and malware cleanup after testing SSD/RAM hardware health first.',
    metaTitle: 'Laptop Windows, Freezing & Slow Speed Repair | ServiceDunia',
    metaDescription: 'Fix slow laptops, freezing, BSOD crashes, boot failures, and Windows reinstall in Macherla, Palnadu.',
    keywords: ['slow laptop repair macherla', 'windows bsod boot repair palnadu'],
  }),
  svc({
    title: 'Laptop Water, Liquid Spill & Accidental Damage Repair',
    slug: 'laptop-liquid-accidental-damage-repair-macherla',
    symptomKeys: ['liquid_damage', 'no_power', 'hinge_body_port', 'keyboard_fault'],
    shortDescription: 'Emergency water and liquid spill cleaning, corrosion removal, board inspection, and drop damage repair.',
    description:
      'Immediate power-disconnected liquid spill triage: battery isolation, internal spill cleanup, board corrosion inspection, ' +
      'keyboard/connector evaluation, and accidental drop impact checks before corrosion spreads.',
    metaTitle: 'Laptop Water & Liquid Damage Repair Macherla | ServiceDunia',
    metaDescription: 'Fast water spill cleanup, corrosion removal, and accidental drop inspection for laptops in Macherla.',
    keywords: ['laptop water damage repair macherla', 'liquid spill laptop palnadu'],
  }),
  svc({
    title: 'Laptop Data Transfer, Backup & Dead-Drive Check',
    slug: 'laptop-data-transfer-backup-recovery-macherla',
    symptomKeys: ['data_loss', 'storage_not_detected', 'boot_failure'],
    shortDescription: 'Safe file transfer, pre-repair backup, new laptop migration, and dead-laptop drive checks via Data Recovery.',
    description:
      'Safe handling for photos, documents, and Tally data: pre-repair backup, new laptop migration, and storage extraction checks ' +
      'for dead or non-booting laptops linked directly to ServiceDunia Data Recovery (/services/data-recovery).',
    metaTitle: 'Laptop Data Transfer & Backup Check Macherla | ServiceDunia',
    metaDescription: 'Pre-repair laptop file backup, new laptop migration, and non-boot drive checks in Macherla, Palnadu.',
    keywords: ['laptop data transfer macherla', 'dead laptop backup recovery palnadu'],
  }),
  svc({
    title: 'Gaming Laptop Cooling, Graphics & GPU Diagnostics',
    slug: 'laptop-gaming-gpu-thermal-repair-macherla',
    brandSlugs: GAMING_BRANDS,
    supportedModelFamilies: GAMING_WORKSTATION_FAMILIES,
    symptomKeys: ['gaming_gpu_issue', 'overheating', 'frequent_restart', 'no_display'],
    isSpecialist: true,
    shortDescription: 'Gaming laptop thermal throttling, dual-fan & heatsink care, dedicated GPU crash diagnostics, and 144Hz screens.',
    description:
      'Dedicated diagnostics for gaming and creator laptops (Alienware, ROG, TUF, Legion, LOQ, Victus, Omen, Nitro, Predator, Katana, Blade, AORUS): ' +
      'GPU crash and artifact isolation, dual-fan and VRM/VRAM thermal pad renewal, high-wattage adapter checks, and high-refresh display verification.',
    metaTitle: 'Gaming Laptop GPU & Cooling Repair Macherla | ServiceDunia',
    metaDescription: 'Gaming laptop overheating, GPU crash diagnosis, dual-fan cooling, and thermal pad service in Macherla.',
    keywords: ['gaming laptop repair macherla', 'laptop gpu overheating service palnadu'],
  }),
  svc({
    title: 'Laptop BIOS, UEFI Firmware & Boot Failure Recovery',
    slug: 'laptop-bios-firmware-boot-recovery-macherla',
    symptomKeys: ['bios_firmware_error', 'boot_failure', 'no_display', 'no_power'],
    isSpecialist: true,
    shortDescription: 'BIOS chip & firmware corruption recovery, failed BIOS updates, CMOS/RTC reset, and Secure Boot fixes.',
    description:
      'Recovery diagnostics for laptops failing POST after interrupted BIOS updates, corrupted UEFI/CMOS settings, EC/KBC firmware faults, ' +
      'TPM/Secure Boot lockouts, or no-display boot hangs with full data-protection precautions.',
    metaTitle: 'Laptop BIOS & Firmware Recovery in Macherla | ServiceDunia',
    metaDescription: 'BIOS corruption recovery, failed update repair, CMOS reset, and UEFI boot troubleshooting in Macherla.',
    keywords: ['laptop bios recovery macherla', 'uefi firmware boot repair palnadu'],
  }),
  svc({
    title: 'Laptop Touchscreen & 2-in-1 Digitizer Repair',
    slug: 'laptop-touchscreen-digitizer-repair-macherla',
    brandSlugs: TOUCHSCREEN_BRANDS,
    supportedModelFamilies: TOUCHSCREEN_FAMILIES,
    symptomKeys: ['touchscreen_fault', 'display_damage'],
    shortDescription: 'Touchscreen assembly replacement, ghost touch diagnosis, 2-in-1 digitizer cables, and Surface screen checks.',
    description:
      'Specialized inspection for 2-in-1 and touchscreen laptops (Yoga, Spectre, Envy, XPS, Surface, ZenBook, Galaxy Book): ' +
      'cracked touch glass, ghost touch inputs, unresponsive digitizers, and sealed-display assembly compatibility checks.',
    metaTitle: 'Laptop Touchscreen & 2-in-1 Repair Macherla | ServiceDunia',
    metaDescription: 'Touchscreen laptop assembly replacement, ghost touch fixes, and 2-in-1 digitizer repair in Macherla.',
    keywords: ['touchscreen laptop repair macherla', 'surface screen digitizer palnadu'],
  }),
];

const LAPTOP_SERVICES_SEED = [
  ...require('./serviceduniaLaptopServicesData').CORE_LAPTOP_SERVICES,
  ...EXTRA_LAPTOP_SERVICES,
];

module.exports = { LAPTOP_SERVICES_SEED };
