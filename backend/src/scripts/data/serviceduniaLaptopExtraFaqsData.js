const f = (question, answer) => ({ question, answer });

const LAPTOP_EXTRA_FAQS = {
  'laptop-gaming-gpu-thermal-repair-macherla': [
    f(
      'Why does my gaming laptop drop FPS or shut down after 15 minutes of gaming?',
      'Clogged dual-fan fins, dried thermal paste, or degraded VRM thermal pads cause rapid CPU/GPU throttling and thermal cutoffs.',
    ),
    f(
      'Can a damaged dedicated laptop GPU always be repaired locally?',
      'No. While thermal throttling, VRAM pad wear, or power-rail faults can often be serviced, severe GPU die failure may require full board replacement.',
    ),
    f(
      'Do you test high-wattage gaming chargers and 144Hz/240Hz panels before quoting?',
      'Yes. ServiceDunia in Macherla checks adapter wattage under load and verifies panel pin count and refresh rate before ordering parts.',
    ),
  ],
  'laptop-bios-firmware-boot-recovery-macherla': [
    f(
      'What happens if a Windows Update or power cut interrupts a BIOS update?',
      'The laptop may turn on with fans spinning and a black screen; we check CMOS/RTC state, recovery partitions, and BIOS chip health first.',
    ),
    f(
      'Will BIOS or UEFI recovery wipe my Windows files or BitLocker key?',
      'BIOS work targets motherboard firmware rather than your SSD, though BitLocker-protected drives still require your Microsoft recovery key.',
    ),
    f(
      'Is initial BIOS and boot-failure diagnosis free in Macherla?',
      'Yes. Inspection is free at ServiceDunia in Macherla, Palnadu, and a written estimate is shared before paid firmware or board work.',
    ),
  ],
  'laptop-touchscreen-digitizer-repair-macherla': [
    f(
      'Why does a laptop touchscreen start clicking randomly (ghost touch)?',
      'Hairline glass cracks, moisture near the bezel, or failing digitizer controller boards cause ghost touches; we test hardware vs driver settings first.',
    ),
    f(
      'Can cracked glass on a Microsoft Surface or 2-in-1 laptop be swapped without the LCD?',
      'Usually no. Most modern touchscreens and Surface displays are optically bonded assemblies that must be replaced as a matched module.',
    ),
    f(
      'Can touch input be disabled safely if replacement parts are unavailable?',
      'Yes, on many Windows laptops where the screen image is still clear, we can inspect digitizer cables or advise on safe driver disabling.',
    ),
  ],
  'macbook-hinge-body-top-case-repair-macherla': [
    f(
      'Why does my MacBook screen lid feel loose or click loudly when opening?',
      'Loose hinge clutch screws, worn hinge brackets, or bent aluminum lid corners put strain on display cables; early alignment prevents screen damage.',
    ),
    f(
      'Can dented MacBook bottom covers or swollen top cases be aligned safely?',
      'Yes, after checking that no battery swelling or internal logic-board pressure is causing the bulge.',
    ),
    f(
      'Does MacBook hinge or casing service erase my macOS data?',
      'No. Mechanical lid, hinge, and casing repairs leave your MacBook storage and user account intact.',
    ),
  ],
  'macbook-ports-usbc-thunderbolt-wifi-repair-macherla': [
    f(
      'Why do my MacBook USB-C ports fail to detect external drives or chargers?',
      'Bent port pins, lint buildup, or faulty USB-C/Thunderbolt power-controller components can stop detection; we inspect port cleanliness and rails first.',
    ),
    f(
      'Are MacBook USB-C ports replaceable without changing the whole logic board?',
      'On many Intel and Apple Silicon MacBook Air/Pro models, USB-C ports sit on modular I/O flex boards; we verify your model layout before quoting.',
    ),
    f(
      'Can MacBook Wi-Fi or Bluetooth drop after a screen or hinge impact?',
      'Yes. Antenna cables route through the clutch area, so drops or hinge wear can pinch or unplug wireless antennas.',
    ),
  ],
  'macbook-speaker-webcam-microphone-repair-macherla': [
    f(
      'Why do MacBook Pro speakers start crackling or sounding distorted?',
      'Aging speaker cone surrounds or torn diaphragms cause buzzing; matched left/right speaker modules restore clean audio.',
    ),
    f(
      'My MacBook camera shows a green light or No Camera Connected — is it always the webcam?',
      'Not always. Since the camera shares the display lid flex cable on many MacBooks, we isolate cable vs camera/logic-board faults first.',
    ),
    f(
      'Is initial audio, mic, and camera diagnosis free at ServiceDunia Macherla?',
      'Yes. Initial inspection carries zero fee, and you approve a clear written quote before any replacement begins.',
    ),
  ],
};

module.exports = { LAPTOP_EXTRA_FAQS };
