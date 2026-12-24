const f = (question, answer) => ({ question, answer });

const LAPTOP_FAQS = {
  'laptop-diagnosis-health-check-macherla': [
    f(
      'How much does initial laptop diagnosis cost in Macherla?',
      'Initial physical and bench inspection is free at ServiceDunia in Macherla, Palnadu, Andhra Pradesh. You receive a clear written quote before any paid repair starts.',
    ),
    f(
      'Do I pay anything if I decide not to repair my laptop?',
      'No. If a fault is uneconomical to fix or you decline the estimate, there is no diagnosis charge for standard inspection at our Macherla desk.',
    ),
    f(
      'Will my files stay safe during a laptop health check?',
      'Yes. Technicians inspect hardware and power rails without formatting drives, and we recommend backing up critical files if boot testing is required.',
    ),
    f(
      'How long does a laptop fault check usually take?',
      'Most intake checks are completed the same day at our Macherla workshop; intermittent overheating or power issues may need longer stress testing.',
    ),
  ],
  'laptop-battery-charger-dc-jack-repair': [
    f(
      'How do I know if the fault is my charger, battery, or DC jack?',
      'We test your adapter voltage, charging port continuity, and battery health first. ServiceDunia in Macherla, Palnadu confirms the exact faulty part before quoting.',
    ),
    f(
      'Is a swollen laptop battery dangerous to keep using?',
      'Yes. A swollen battery can crack your trackpad or chassis and poses a safety risk, so stop charging it and bring it for safe replacement in Macherla.',
    ),
    f(
      'Can every laptop USB-C port charge the laptop?',
      'No. Some models only support data transfer on USB-C; we check Power Delivery support and circuit health before attempting USB-C charging repair.',
    ),
    f(
      'Do replacement batteries include warranty terms and keep data safe?',
      'Yes. Compatible battery replacement does not touch your SSD data, and applicable part warranty details are shared in writing before approval.',
    ),
  ],
  'laptop-screen-display-replacement-macherla': [
    f(
      'Can you replace only the glass on a cracked touchscreen laptop?',
      'In most laptops, no. Glued touchscreen panels require a complete matched LCD-plus-digitizer assembly, which we verify by model number before ordering.',
    ),
    f(
      'Is a black screen always caused by a broken display panel?',
      'No. Flickering, dim images, or no display can also come from a loose eDP cable, backlight fault, or RAM/board issue, which we test externally first.',
    ),
    f(
      'Do you support 120Hz or 144Hz gaming screens in Macherla?',
      'Yes, where compatible panels are available. ServiceDunia in Macherla, Palnadu, Andhra Pradesh matches connector pins, resolution, and refresh rate by serial number.',
    ),
    f(
      'How long does screen replacement take and is my data safe?',
      'Display swaps do not erase your drive. Common 30-pin/40-pin panels are fitted quickly once in stock, while special panels depend on parts arrival.',
    ),
  ],
  'chip-level-laptop-motherboard-repair-macherla': [
    f(
      'When is motherboard repair possible instead of full board replacement?',
      'Repairs work best when faults involve localized power rails, shorted components, or BIOS corruption. Severe GPU or PCB burn may require full replacement.',
    ),
    f(
      'Does a dead or frequently restarting laptop always need a new motherboard?',
      'No. Faulty chargers, shorted RAM, stuck power buttons, or corrupted BIOS can cause identical symptoms, so our Macherla bench isolates the cause first.',
    ),
    f(
      'What happens to my stored data during motherboard service?',
      'Storage stays separate from board work. Whenever possible, we remove or back up your SSD before board diagnostics at ServiceDunia in Macherla, Palnadu.',
    ),
    f(
      'How are cost estimates and turnaround decided for board repairs?',
      'Inspection is free, and board repairs take longer than part swaps. You receive an itemized written estimate and expected timeframe before work begins.',
    ),
  ],
  'laptop-keyboard-trackpad-repair-macherla': [
    f(
      'Why do some laptop keyboards need full top-case replacement?',
      'On slim laptops, manufacturers rivet the keyboard into the palm-rest. We inspect whether standalone key assembly replacement or top-cover swap fits cleanly.',
    ),
    f(
      'Can a single stuck key or erratic touchpad be fixed without swapping everything?',
      'Sometimes, yes. Clean debris removal or reseating a loose touchpad ribbon cable resolves minor faults; water-damaged membranes usually need replacement.',
    ),
    f(
      'Will replacing the keyboard or trackpad erase my Windows files?',
      'No. Input hardware swaps do not alter your operating system or personal files when handled at our Macherla, Andhra Pradesh workshop.',
    ),
    f(
      'What details are checked before ordering a replacement keyboard?',
      'We verify layout, backlight cable, power-button integration, and part availability first, then confirm price and warranty terms in writing.',
    ),
  ],
  'laptop-hinge-body-casing-repair-macherla': [
    f(
      'Why is my laptop bezel splitting near the hinge when opening the lid?',
      'Stiff hinges pull brass screw inserts out of plastic mounts. Opening it further risks snapping the screen or Wi-Fi cables.',
    ),
    f(
      'Can broken hinge mounts be repaired without buying an expensive lid?',
      'Often, yes. If the outer casing is not shattered, we restore structural mounts and ease hinge tension; badly cracked lids/bezels get model-matched parts.',
    ),
    f(
      'How long does laptop hinge and body casing work take in Macherla?',
      'Structural mount reinforcement needs proper curing time so hinges hold firmly, usually ready within 1 to 2 working days after customer approval.',
    ),
    f(
      'Does hinge casing repair protect my screen cables and data?',
      'Yes. Adjusting hinge stiffness stops repeat cable pinching while leaving your SSD/HDD and Windows setup completely untouched.',
    ),
  ],
  'laptop-overheating-fan-cooling-service-macherla': [
    f(
      'How often should a laptop get fan cleaning and thermal paste renewal?',
      'Every 12 to 18 months for regular laptops, or every 6 to 12 months for dusty environments or gaming laptops in Macherla and Palnadu.',
    ),
    f(
      'Can thermal paste and dust cleaning fix sudden game lag or shutdowns?',
      'Yes, when overheating triggers CPU/GPU throttling or thermal cutoff. We verify temperatures and fan spin before and after servicing.',
    ),
    f(
      'What if the cooling fan is rattling or stopped spinning completely?',
      'A worn fan bearing cannot be oiled permanently; ServiceDunia in Macherla replaces the matched cooling fan and cleans heatsink vents.',
    ),
    f(
      'How long does standard thermal maintenance take in Macherla?',
      'Routine dust clearing, fan check, and thermal paste replacement are usually finished the same day without touching any user data.',
    ),
  ],
  'laptop-ram-ssd-storage-upgrade-macherla': [
    f(
      'Can every thin laptop upgrade its RAM memory?',
      'No. Ultrabooks like XPS, Yoga, Swift, Surface, Gram, and Galaxy Book often use soldered RAM; we check your exact slots and limits free before quoting.',
    ),
    f(
      'Which upgrade makes a slow Windows laptop faster: RAM or SSD?',
      'Switching an older HDD to a SATA or NVMe SSD usually gives the biggest speed boost, especially paired with 8GB–16GB RAM.',
    ),
    f(
      'Will I lose my apps, Tally data, or photos during an SSD upgrade?',
      'No. Where your old drive is healthy, ServiceDunia in Macherla, Palnadu can clone or migrate your authorized files safely onto the new SSD.',
    ),
    f(
      'Do new RAM and SSD parts carry manufacturer warranty?',
      'Yes. Sealed brand-name RAM/SSD parts carry applicable brand warranty and our installation check at ServiceDunia Macherla.',
    ),
  ],
  'laptop-ports-wifi-connectivity-repair-macherla': [
    f(
      'Why does my laptop keep dropping Wi-Fi or showing Bluetooth missing?',
      'Faults range from corrupted drivers or loose M.2 Wi-Fi card contacts to damaged hinge antenna wires; we diagnose software vs hardware first.',
    ),
    f(
      'Can loose USB-A, HDMI, LAN, or headphone ports be repaired?',
      'In many models, yes, depending on whether the port sits on a separate I/O sub-board or is soldered directly onto the main motherboard.',
    ),
    f(
      'Does fixing Wi-Fi or USB ports in Macherla require wiping Windows?',
      'No. Hardware port and wireless card servicing in Macherla leaves your personal folders and applications intact.',
    ),
    f(
      'How are repair estimates shared for I/O ports and Wi-Fi cards?',
      'Initial diagnosis is free; once we check board vs daughter-board layout, ServiceDunia provides a transparent quote before paid work.',
    ),
  ],
  'laptop-audio-webcam-microphone-repair-macherla': [
    f(
      'Why do laptop speakers crackle or turn silent suddenly?',
      'Torn speaker cones cause buzzing, while mute/driver bugs or unplugged audio headers cause silence; we check software settings before swapping speakers.',
    ),
    f(
      'My webcam says no camera found — is it hardware or Windows settings?',
      'It can be a privacy shutter, F-key toggle, Windows permission, or torn lid flex cable, all checked free at ServiceDunia Macherla.',
    ),
    f(
      'Is microphone or speaker replacement safe for my stored files?',
      'Yes. Audio and webcam module checks or replacements do not format or modify your personal storage drive.',
    ),
    f(
      'Do you handle audio and camera repairs locally in Macherla?',
      'Yes. ServiceDunia inspects built-in speakers, internal mics, and webcam modules locally in Macherla, Palnadu, Andhra Pradesh.',
    ),
  ],
  'laptop-windows-os-software-repair-macherla': [
    f(
      'Can Windows be repaired or reinstalled without deleting my files?',
      'In most cases, yes. As long as the drive is healthy, we back up user folders (Desktop, Documents, Tally) first before clean OS setup.',
    ),
    f(
      'Can software troubleshooting fix Blue Screen (BSOD) and boot loops?',
      'Often, yes, when caused by bad Windows updates, corrupted boot sectors, or incompatible drivers. We test SSD/RAM health first so hardware faults are not missed.',
    ),
    f(
      'Do you install pirated Windows or cracked Office software?',
      'No. ServiceDunia in Macherla, Palnadu installs official Windows builds tied to your device’s genuine license or your provided key, with clean manufacturer drivers.',
    ),
    f(
      'How long does Windows installation and driver setup take?',
      'Standard OS reinstall, driver updates, and data restore are typically completed the same day at our Macherla desk.',
    ),
  ],
  'laptop-liquid-accidental-damage-repair-macherla': [
    f(
      'What should I do first if water, tea, or coffee spills on my laptop?',
      'Turn it off immediately, unplug the charger, do not use a hairdryer or rice, and bring it to ServiceDunia Macherla quickly before corrosion spreads.',
    ),
    f(
      'Is every liquid-damaged laptop repairable?',
      'No. Sugary or energized spills can corrode traces beyond safe repair; we open, clean, inspect corrosion, and give an honest feasibility quote.',
    ),
    f(
      'Can my files still be saved if the liquid-damaged laptop will not turn on?',
      'Often, yes. If your SSD/HDD escaped liquid damage, we can remove and extract readable files safely before any board work.',
    ),
    f(
      'Does drop-damage inspection check both screen and internal mounts?',
      'Yes. After accidental drops, we inspect hinges, screen cables, cooling mounts, and drive connectors free before quoting.',
    ),
  ],
  'laptop-data-transfer-backup-recovery-macherla': [
    f(
      'Can you move my files, Tally data, and photos to a new laptop?',
      'Yes. ServiceDunia in Macherla, Palnadu transfers authorized user folders, browsers/documents, and Tally data cleanly to your new laptop or external drive.',
    ),
    f(
      'What if my old laptop will not power on or shows a hard drive error?',
      'Stop retrying power-on. If the internal drive shows clicking, RAW errors, or hardware faults, we route it directly to Data Recovery.',
    ),
    f(
      'How does ServiceDunia protect personal and business privacy during transfers?',
      'Files are copied only to your target drive with strict confidentiality; we do not retain copies of personal customer folders after verification.',
    ),
    f(
      'Do I get an estimate before transfer or recovery work starts?',
      'Yes. We check drive readability first at zero inspection fee and share a clear quote before starting.',
    ),
  ],
};

module.exports = { LAPTOP_FAQS };
