const {
  CONTENT_STATUS,
  CONTENT_TYPES,
  KNOWLEDGE_TOPICS,
  OS_PLATFORMS,
  SAFETY_SCOPES,
} = require('../../constants');

const SERVICEDUNIA_ARCHIVE_PHASE4_PART2_SEED = [
  {
    title: 'Warning Signs of a Failing HDD or NVMe SSD: SMART Health & Data Preservation Steps',
    slug: 'nvme-ssd-sata-hdd-smart-health-failing-drive-guide',
    contentType: CONTENT_TYPES.KNOWLEDGE_BASE,
    topic: KNOWLEDGE_TOPICS.DATA_RECOVERY,
    osPlatforms: [OS_PLATFORMS.WINDOWS, OS_PLATFORMS.MACOS, OS_PLATFORMS.LINUX],
    safetyScope: SAFETY_SCOPES.MIXED_WITH_TECHNICIAN_NOTE,
    dataPreservationNotice: 'When a drive slows dramatically, clicks, or triggers RAW partition warnings, avoid running chkdsk /f, defrag, or stress benchmarks—prioritize immediate file copying or sector-level imaging.',
    status: CONTENT_STATUS.DRAFT,
    tags: ['data-loss', 'storage-not-detected', 'slow-performance', 'data-recovery', 'macherla'],
    relatedServiceSlugs: ['dead-laptop-desktop-storage-extraction-macherla', 'deleted-files-formatted-partition-recovery-macherla', 'external-hard-drive-portable-ssd-recovery-macherla'],
    relatedBrandSlugs: ['western-digital-wd', 'seagate', 'samsung', 'crucial', 'kingston', 'sandisk'],
    relatedBlogSlugs: ['data-recovery-safety-checklist-hdd-ssd', 'external-hdd-pendrive-sd-card-recovery-trim-guide'],
    verificationSources: [
      { label: 'Crucial Support — SSD Health & SMART Overview', url: 'https://www.crucial.com/support' },
      { label: 'WD Support — Drive Diagnostics Documentation', url: 'https://support-en.wd.com/' },
    ],
    excerpt: 'Recognize dying HDD and NVMe SSD symptoms early, read key SMART counters, and understand why chkdsk /f can worsen failing drives.',
    quickAnswer: 'System stalls opening folders, missing partitions, and rising SMART Reallocated Sectors or NVMe Media Errors warn of impending drive failure; copy critical files immediately instead of repairing sectors in place.',
    content: [
      '## Physical & File-System Warning Signs',
      '- File Explorer freezing for 20+ seconds while loading a folder, sudden 100% disk usage at idle, or Windows skipping into `Automatic Repair`.',
      '- Audible rhythmic clicking or spin-down chirps on mechanical 2.5-inch/3.5-inch HDDs (power off right away).',
      '## What SMART Attributes Indicate',
      '- **HDDs:** Non-zero `Reallocated Sectors Count`, `Current Pending Sector Count`, or `Uncorrectable Sector Count` show bad magnetic sectors.',
      '- **NVMe / SATA SSDs:** Elevated `Media and Data Integrity Errors`, `Critical Warning` flags, or `Percentage Used` nearing 100%.',
      '## Why Destructive "Repair" Tools Risk Data',
      '- Running `chkdsk /f` or aggressive disk-fix utilities forces heavy writes onto an already unstable drive, moving orphaned clusters cleanly for Windows structure while scrambling recoverable user files.',
      '- At ServiceDunia Macherla, technicians image healthy readable blocks first before installing replacement SSDs.',
    ].join('\n\n'),
    seoTitle: 'Failing HDD & NVMe SSD SMART Warning Guide | ServiceDunia',
    seoDescription: 'Spot failing HDD and NVMe SSD SMART warnings early and protect photos or Tally data before running risky disk repairs.',
    faqItems: [
      { question: 'Why should I avoid chkdsk /f on a drive that is freezing?', answer: 'Write-repair attempts stress failing heads or flash controllers and can permanently scramble partially unreadable folders.' },
      { question: 'Can a 100% healthy-looking NVMe SSD suddenly stop booting?', answer: 'Yes—controller firmware lockups or read-only mode protection can halt booting even without gradual slowdown, making backups essential.' },
      { question: 'Can you clone my healthy files directly onto a new SSD?', answer: 'If source sectors read cleanly without heavy errors, direct cloning or clean OS migration preserves workflows safely.' },
    ],
  },
  {
    title: 'Safe Laptop & Desktop Performance Tweaks, UPS Care & Monsoon Maintenance in Palnadu',
    slug: 'laptop-desktop-preventive-maintenance-voltage-monsoon-guide',
    contentType: CONTENT_TYPES.BLOG,
    topic: KNOWLEDGE_TOPICS.UPGRADES_MAINTENANCE,
    osPlatforms: [OS_PLATFORMS.WINDOWS, OS_PLATFORMS.MACOS, OS_PLATFORMS.LINUX],
    safetyScope: SAFETY_SCOPES.CUSTOMER_SAFE,
    status: CONTENT_STATUS.DRAFT,
    tags: ['slow-performance', 'overheating', 'frequent-restart', 'palnadu', 'macherla'],
    relatedServiceSlugs: ['laptop-overheating-fan-cooling-service-macherla', 'desktop-cooling-fan-thermal-dust-service-macherla', 'laptop-liquid-accidental-damage-repair-macherla'],
    relatedBrandSlugs: ['dell', 'hp', 'lenovo', 'asus', 'acer', 'apple'],
    relatedBlogSlugs: ['palnadu-student-office-laptop-care-macherla-guide', 'laptop-overheating-fan-cleaning-thermal-care-guide'],
    verificationSources: [
      { label: 'Microsoft Support — Tips to improve PC performance', url: 'https://support.microsoft.com/en-us/windows/tips-to-improve-pc-performance-in-windows-b3b3ef5b-5953-fb6a-2528-4bbed82fba96' },
    ],
    excerpt: 'Evidence-based software cleanup tips, battery threshold utilities, and surge/humidity precautions for Macherla & Palnadu weather.',
    quickAnswer: 'Real speed gains come from trimming startup apps, keeping 15–20% SSD free space, elevating rear laptop vents off bedsheets, and protecting adapters/desktop SMPS units with reliable UPS surge protection.',
    content: [
      '## Customer-Safe Software Tweaks That Actually Work',
      '- **Disable Unnecessary Startup Apps:** Open `Task Manager → Startup apps` on Windows (or `Login Items` on macOS) and disable heavy cloud updaters you rarely use.',
      '- **Keep 15–20% Free SSD Space:** Almost-full NVMe drives slow dramatically during cache writes; clear `Temp` downloads via built-in Storage Sense rather than third-party "registry cleaners".',
      '- **Use Manufacturer Battery Charge Limits:** If your laptop stays plugged in at a shop counter or desk, enable `MyASUS Battery Care`, `Lenovo Vantage Conservation Mode`, `Dell Power Manager`, or macOS `Optimized Battery Charging`.',
      '## Skip Gimmick Apps',
      '- Avoid third-party "RAM booster" and aggressive driver-updater utilities—they add background CPU overhead and occasionally install incompatible chipset drivers.',
      '## Voltage Fluctuation & Humidity Care in Palnadu',
      '- Use a surge-protected extension or desktop UPS to shield 19V laptop chargers and ATX SMPS power rails during grid switching.',
      '- Never store a warm laptop directly in an airtight bag after monsoon rain—check lid seals and silica packs if bags get damp.',
    ].join('\n\n'),
    seoTitle: 'Safe PC Performance Tweaks & Preventive Care | ServiceDunia',
    seoDescription: 'Practical Windows/macOS tweaks, battery charge limits, and voltage or humidity precautions for laptops and desktops in Palnadu.',
    faqItems: [
      { question: 'Do third-party registry cleaners or RAM boosters speed up Windows?', answer: 'No—modern Windows manages RAM automatically, and registry cleaners often trigger driver or OS instability without measurable gains.' },
      { question: 'Should desktop computers use a UPS even during minor power blinks?', answer: 'Yes. Instant grid fluctuations during Windows writes commonly corrupt boot partitions or damage SMPS capacitors.' },
      { question: 'How often should cooling vents be inspected in dusty shops or classrooms?', answer: 'Every 12–18 months when fan noise rises or temperatures climb noticeably under normal web browsing.' },
    ],
  },
  {
    title: 'Desktop PC Turns On But No Display? Beep Codes, RAM Reseat, CMOS & SMPS Safety Guide',
    slug: 'desktop-pc-beep-codes-ram-cmos-smps-troubleshooting-guide',
    contentType: CONTENT_TYPES.TROUBLESHOOTING,
    topic: KNOWLEDGE_TOPICS.DESKTOPS,
    osPlatforms: [OS_PLATFORMS.WINDOWS, OS_PLATFORMS.LINUX],
    safetyScope: SAFETY_SCOPES.MIXED_WITH_TECHNICIAN_NOTE,
    status: CONTENT_STATUS.DRAFT,
    tags: ['no-display', 'no-power', 'frequent-restart', 'bios-firmware-error', 'macherla'],
    relatedServiceSlugs: ['desktop-motherboard-bios-gpu-repair-macherla', 'desktop-monitor-ports-peripherals-repair-macherla'],
    relatedBrandSlugs: ['dell', 'hp', 'lenovo', 'asus', 'gigabyte', 'msi', 'asrock'],
    relatedBlogSlugs: ['desktop-pc-no-power-smps-motherboard-monitor-signal-guide', 'office-billing-desktop-cooling-ssd-tally-windows-guide'],
    verificationSources: [
      { label: 'Dell Support — Power & POST Diagnostics', url: 'https://www.dell.com/support/home/' },
      { label: 'ASUS Support — Motherboard Q-LED & Beep Guide', url: 'https://www.asus.com/support/' },
    ],
    excerpt: 'Isolate monitor signal vs POST failure when fans spin without video, read motherboard LED/beep codes, and follow SMPS capacitor safety.',
    quickAnswer:
      'If desktop fans spin with a blank monitor, verify monitor source selection and whether your cable plugs into the graphics card vs motherboard first; ' +
      'reserve SMPS and board testing for trained technicians.',
    content: [
      '## Safe External Display Isolation First',
      '- Confirm the monitor power indicator turns white/blue rather than blinking amber standby, and cycle `Input Source` (`HDMI 1`/`DP`/`VGA`).',
      '- If your tower includes a dedicated graphics card (PCIe GPU), make sure the monitor cable connects to the **lower horizontal GPU ports** ' +
        'rather than the motherboard header (many Intel F-series and standard AMD Ryzen CPUs have no integrated video output).',
      '## Reading Motherboard POST Beep & Diagnostic LEDs',
      '- Observe repeated beep cadences or motherboard `DRAM` / `VGA` / `CPU` / `BOOT` LEDs—stuck `DRAM` lights frequently stem from oxidized DIMM contacts, dust, or one failing RAM stick.',
      '- Coin-cell **CMOS (`CR2032`)** battery depletion commonly displays clock reset prompts or multiple restart loops before showing video.',
      '## Strict Power Supply (SMPS) Safety Rule',
      '- **Never open a desktop SMPS metal housing yourself.** High-voltage primary capacitors can store dangerous electrical charges even after unplugging from wall mains.',
      '- Unplug mains fully, discharge residual standby power by holding the tower power button 10 seconds before any dry inspection, or bring the tower for isolated rail testing in Macherla.',
    ].join('\n\n'),
    seoTitle: 'Desktop PC No Display, Beep Codes & SMPS Safety | ServiceDunia',
    seoDescription: 'Diagnose spinning desktop fans with blank screen, GPU vs motherboard cable mistakes, POST LEDs, and SMPS safety in Macherla.',
    faqItems: [
      {
        question: 'Why is there no display after plugging an HDMI cable into a Ryzen or Intel F desktop motherboard?',
        answer:
          'CPUs without integrated graphics disable the motherboard video port; plug the monitor directly ' +
          'into the dedicated graphics card outputs.',
      },
      { question: 'Can a weak CMOS CR2032 battery prevent or delay booting?', answer: 'Yes. Dead CMOS cells lose BIOS clock and memory training settings on each power loss, triggering boot retries.' },
      {
        question: 'Why can ServiceDunia test SMPS rails separately from the motherboard?',
        answer:
          'A faulty SMPS can drop 12V/5V/3.3V PG signals under load; ' +
          'bench testing avoids buying unnecessary replacement motherboards.',
      },
    ],
  },
  {
    title: 'No Bootable Device / NVMe SSD Not Detected in Windows Installer or BIOS: Safe Checks',
    slug: 'nvme-drive-not-detected-bios-uefi-vmd-ahci-guide',
    contentType: CONTENT_TYPES.TROUBLESHOOTING,
    topic: KNOWLEDGE_TOPICS.DIAGNOSTICS_ERRORS,
    osPlatforms: [OS_PLATFORMS.WINDOWS, OS_PLATFORMS.LINUX],
    safetyScope: SAFETY_SCOPES.MIXED_WITH_TECHNICIAN_NOTE,
    dataPreservationNotice: 'If your existing Windows drive suddenly shows No Bootable Device, verify BIOS detection before launching a Windows USB installer—never delete unknown partitions until data backup status is confirmed.',
    status: CONTENT_STATUS.DRAFT,
    tags: ['storage-not-detected', 'boot-failure', 'bios-firmware-error', 'windows-software-issue', 'macherla'],
    relatedServiceSlugs: ['laptop-bios-firmware-boot-recovery-macherla', 'laptop-windows-os-software-repair-macherla', 'dead-laptop-desktop-storage-extraction-macherla'],
    relatedBrandSlugs: ['dell', 'hp', 'lenovo', 'asus', 'acer'],
    relatedBlogSlugs: ['bios-uefi-update-failure-no-display-recovery-guide', 'windows-11-10-bsod-error-codes-safe-recovery-guide'],
    verificationSources: [
      { label: 'Intel / Microsoft Storage & Boot Reference', url: 'https://support.microsoft.com/' },
      { label: 'Acer Support — System Documentation', url: 'https://www.acer.com/support/' },
    ],
    excerpt: 'Distinguish Intel VMD / RST storage controller missing-driver prompts during Windows setup from genuine NVMe drive hardware failure.',
    quickAnswer: 'If a new or freshly wiped Intel 11th–14th Gen laptop hides its NVMe drive inside the Windows USB installer, check whether the drive appears in BIOS—that usually points to Intel VMD drivers rather than a dead SSD.',
    content: [
      '## Scenario A: Drive Visible in BIOS, Missing in Windows Setup',
      '- Modern Intel Core 11th–14th Gen laptops (`Dell`, `HP`, `Lenovo`, `Asus`, `Acer`) ship with **Intel Volume Management Device (VMD / RST)** enabled.',
      '- Generic Windows 11/10 ISO media does not bundle newer VMD storage drivers, displaying `We couldn\'t find any drives` until ' +
        'official F6 VMD drivers are loaded onto the setup USB.',
      '## Scenario B: Sudden "No Bootable Device" on an Existing Laptop',
      '- Check BIOS `System Information` / `Storage` screen first (`F2` / `F1` / `F10` depending on brand):',
      '  - **Drive Listed with Correct Capacity:** Likely corrupted EFI boot partition, accidental Legacy/CSM switch, or `AHCI/RAID` toggle.',
      '  - **Shows Empty / None / 0 MB:** Possible loose M.2 standoff screw, board rail drop, or failed NVMe controller—stop repeated power cycles.',
      '## Partition Style (GPT vs MBR) Caution',
      '- Windows 11 and modern UEFI firmware require **GPT** partitions; forcing Legacy/CSM mode breaks existing UEFI installations and prevents clean Secure Boot.',
    ].join('\n\n'),
    seoTitle: 'No Bootable Device & NVMe Not Detected Fix | ServiceDunia',
    seoDescription: 'Solve Intel VMD Windows installer missing NVMe drives vs BIOS storage disappearance safely without wiping existing data.',
    faqItems: [
      {
        question: 'Does changing BIOS from VMD/RAID to AHCI erase my existing Windows data?',
        answer:
          'Switching controller modes does not wipe sectors, though an already-installed Windows copy ' +
          'may BSOD with INACCESSIBLE_BOOT_DEVICE until reverted or driver-updated.',
      },
      { question: 'Why did my working laptop suddenly say No Bootable Device overnight?', answer: 'Either BIOS lost the EFI boot entry/mode, or the internal SSD controller stopped responding cleanly; BIOS storage detection tells which.' },
      { question: 'Should I run DiskPart clean when an installer cannot see my drive?', answer: 'Never run DiskPart clean unless you have verified full backup of every partition—DiskPart clean wipes the partition table immediately.' },
    ],
  },
];

module.exports = { SERVICEDUNIA_ARCHIVE_PHASE4_PART2_SEED };
