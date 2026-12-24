import type { ServiceDto } from '@servicedunia/contracts';

export interface ServiceTechnicalGuide {
  possibleCauses: string[];
  diagnosisOptions: string[];
  repairVsReplace: string;
  limitations: string[];
}

const SLUG_GUIDES: Record<string, Partial<ServiceTechnicalGuide>> = {
  'laptop-diagnosis-health-check-macherla': {
    possibleCauses: ['Faulty adapter or DC jack interrupting startup power', 'Shorted power rail, stuck power switch, or CMOS hang', 'Overheating thermal cutoff or failing RAM/SSD'],
    diagnosisOptions: ['Adapter voltage, battery isolation, and power-rail load test', 'External display check and POST stability verification', 'Itemized written estimate before any paid repair'],
    repairVsReplace: 'External parts (chargers, RAM, SSDs) are quick swaps; severe board burn is quoted honestly against replacement value.',
  },
  'laptop-battery-charger-dc-jack-repair': {
    possibleCauses: ['Aged lithium cells or swollen battery pack', 'Loose DC barrel jack, bent pins, or USB-C PD controller fault', 'Faulty charging IC or damaged charger cable'],
    diagnosisOptions: ['Adapter load test and battery wear/swelling check', 'DC jack continuity and USB-C Power Delivery rail testing', 'Safe removal and disposal guidance for swollen batteries'],
    repairVsReplace: 'Swollen or degraded batteries are always replaced as sealed units rather than repaired; DC jacks are replaced if modular.',
    limitations: ['USB-C charging repair applies only where USB-C Power Delivery is supported by the laptop motherboard.', 'Swollen battery cells are never punctured or reconditioned.'],
  },
  'laptop-screen-display-replacement-macherla': {
    possibleCauses: ['Cracked LCD/OLED glass or internal liquid crystal leak', 'Pinched eDP video cable near stiff hinges', 'Backlight driver failure or failing display panel'],
    diagnosisOptions: ['External HDMI/USB-C monitor check to isolate GPU vs panel', 'eDP connector pin count (30/40-pin), resolution, and refresh rate match', 'Hinge tension check so new screens do not crack again'],
    repairVsReplace: 'Individual panels are replaced once board video output is confirmed; stiff hinges are eased alongside installation.',
    limitations: ['Panel replacement depends on connector pins (30/40-pin eDP), resolution, refresh rate, and glued touchscreen assembly availability.'],
  },
  'chip-level-laptop-motherboard-repair-macherla': {
    possibleCauses: ['Power surge or unverified adapter shorting primary power rail', 'Faulty power IC, EC/KBC controller, or MOSFET stage', 'Moisture oxidation or severe VRM/GPU overload'],
    diagnosisOptions: ['Board-level power-rail, short-circuit, and EC/KBC inspection', 'BIOS/CMOS verification and thermal camera/bench rail checks', 'Written repair feasibility quote before board work'],
    repairVsReplace: 'Localized power-rail or IC faults are repaired when safe; burnt PCB layers or failed dedicated GPU dies need board replacement.',
    limitations: ['Severe PCB delamination or failed dedicated GPU dies may require full motherboard replacement rather than component repair.'],
  },
  'laptop-keyboard-trackpad-repair-macherla': {
    possibleCauses: ['Liquid residue or dust under key switches', 'Torn keyboard/touchpad ribbon cable or swollen battery pressure', 'Worn power-button microswitch integrated into keyboard'],
    diagnosisOptions: ['Battery swelling check under trackpad before swapping parts', 'Key matrix, backlight cable, and touchpad flex verification', 'Top-case rivet vs standalone keyboard layout check'],
    repairVsReplace: 'Single keycaps are refitted if clips are intact; liquid-damaged or riveted keyboards require full keyboard or palm-rest assembly swaps.',
  },
  'laptop-hinge-body-casing-repair-macherla': {
    possibleCauses: ['Dry/stiff hinge clutches pulling brass inserts out of plastic mounts', 'Drop impact cracking display back cover, bezel, or palm rest', 'Over-tightened hinge screws flexing lid edges'],
    diagnosisOptions: ['Hinge torque adjustment and mount-point structural check', 'Display and Wi-Fi cable routing inspection near hinge', 'Lid, bezel, palm-rest, and bottom-panel part match'],
    repairVsReplace: 'Intact outer shells can be structurally reinforced; shattered lids or cracked palm rests are replaced with model-matched panels.',
  },
  'laptop-overheating-fan-cooling-service-macherla': {
    possibleCauses: ['Dust blocking heatsink fins and exhaust vents', 'Dried factory thermal paste or worn VRM thermal pads', 'Rattling or seized cooling fan bearings'],
    diagnosisOptions: ['Temperature and fan RPM check under controlled load', 'Full heatsink dust removal and fan bearing inspection', 'High-conductivity thermal paste and pad renewal'],
    repairVsReplace: 'Heatsinks are cleaned and repasted; rattling or dead fans are replaced as sealed assemblies rather than oiled.',
  },
  'laptop-ram-ssd-storage-upgrade-macherla': {
    possibleCauses: ['Slow mechanical HDD bottlenecking Windows 10/11', 'Insufficient single-channel RAM or loose SODIMM slot', 'Failing SATA/NVMe drive causing boot errors'],
    diagnosisOptions: ['RAM slot count, max capacity, and M.2 NVMe/SATA bay inspection', 'Drive SMART health check before cloning or OS migration', 'Authorized folder backup prior to storage upgrade'],
    repairVsReplace: 'Adding an NVMe/SATA SSD gives the largest everyday speed boost; failing HDDs are replaced rather than reused.',
    limitations: ['Models with soldered LPDDR memory (e.g., XPS, Yoga, Swift, Surface, Gram, Galaxy Book, MateBook) cannot add RAM; slot count is checked first.'],
  },
  'laptop-gaming-gpu-thermal-repair-macherla': {
    possibleCauses: ['Dual-fan dust clogs and dried GPU/VRAM thermal pads', 'High-wattage adapter drop or VRM overheating under load', 'Driver crash vs dedicated GPU hardware instability'],
    diagnosisOptions: ['Sustained thermal and GPU stress check at bench', 'Dual-fan, vapor-chamber, and VRM thermal pad inspection', 'High-refresh 120Hz–240Hz panel and charger wattage check'],
    repairVsReplace: 'Thermal throttling and fan wear are serviceable; severe dedicated GPU die failure usually requires full board replacement.',
  },
  'laptop-bios-firmware-boot-recovery-macherla': {
    possibleCauses: ['Power cut or interrupted Windows Update during BIOS flash', 'Corrupted UEFI boot entry, CMOS battery, or EC firmware', 'BitLocker/TPM or Secure Boot configuration lockout'],
    diagnosisOptions: ['CMOS/RTC reset and BIOS recovery key check', 'SSD health check to rule out failing boot drive', 'Firmware/BIOS chip diagnostics with data-preservation checks'],
    repairVsReplace: 'Corrupted boot records and CMOS faults resolve via software/firmware recovery; damaged BIOS chips need programmer/board work.',
  },
  'laptop-touchscreen-digitizer-repair-macherla': {
    possibleCauses: ['Cracked touch glass causing phantom ghost touches', 'Loose digitizer flex cable or moisture at bezel edge', 'Optically bonded Surface/2-in-1 digitizer failure'],
    diagnosisOptions: ['Hardware digitizer vs Windows HID touch driver isolation', 'Bonded LCD-plus-digitizer part code match by serial number', 'Safe touch-disable option if display image remains clear'],
    repairVsReplace: 'Bonded touchscreens are replaced as complete display modules; uncracked image panels can sometimes disable touch safely.',
    limitations: ['Most modern 2-in-1 and Microsoft Surface displays are optically bonded; glass cannot be separated safely from the LCD.'],
  },
};

const SYMPTOM_CAUSES: Record<string, string> = {
  no_power: 'Faulty charger, shorted power rail, or failed power button / EC circuit',
  not_charging: 'Degraded battery cells, loose DC/USB-C port, or charging IC fault',
  no_display: 'RAM/BIOS POST stall, loose eDP display cable, or backlight/panel fault',
  display_damage: 'Physical impact, hinge stress, or failing LCD/OLED panel driver',
  slow_performance: 'Aging HDD, low RAM, thermal throttling, or background OS corruption',
  overheating: 'Blocked cooling vents, dried thermal paste, or failing fan bearing',
  liquid_damage: 'Moisture shorting keyboard membranes or corroding motherboard traces',
  data_loss: 'Accidental format, RAW partition table, bad sectors, or failed SSD controller',
  wireless_fault: 'Loose M.2 Wi-Fi card, damaged lid antenna wire, or driver fault',
  audio_webcam_fault: 'Torn speaker cone, pinched lid camera cable, or privacy/driver toggle',
};

export function getServiceTechnicalGuide(service: ServiceDto, categorySlug: string): ServiceTechnicalGuide {
  const custom = SLUG_GUIDES[service.slug] || {};
  const symptomCauses = (service.symptomKeys || []).map((k) => SYMPTOM_CAUSES[k]).filter(Boolean);
  const possibleCauses = custom.possibleCauses || (symptomCauses.length > 0 ? symptomCauses.slice(0, 3) : ['Component wear, connector looseness, or firmware/OS fault checked at intake']);
  const diagnosisOptions = custom.diagnosisOptions || [
    'Free physical, port, and power inspection before disassembly',
    'Model serial and part compatibility verification',
    'Written quote and feasibility disclosure prior to repair',
  ];
  const repairVsReplace =
    custom.repairVsReplace ||
    'Modular parts (batteries, fans, SSDs, screens, keyboards) are replaced cleanly; repairs are recommended only when safe and cost-effective.';

  const limitations = [...(custom.limitations || [])];
  if (categorySlug === 'macbook-repair') {
    limitations.push('Apple Silicon (M-series) and T2 MacBooks use soldered/encrypted storage; data access requires a working logic board and user password.');
  } else if (categorySlug === 'data-recovery') {
    limitations.push('No data recovery outcome is guaranteed before inspection; SSD TRIM erasure and severe mechanical damage limit recoverability.');
  }
  limitations.push('Exact model compatibility and genuine-spec part availability are confirmed after intake inspection and before customer approval.');

  return { possibleCauses, diagnosisOptions, repairVsReplace, limitations };
}
