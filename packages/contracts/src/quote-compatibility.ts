export interface CctvCompatibilityInputItem {
  name: string;
  quantity: number;
  categorySlugs?: readonly string[];
  specifications?: Record<string, unknown> | null;
  productRole?: string;
}

export interface CctvCompatibilityCheck {
  id: string;
  level: 'ok' | 'info' | 'warning';
  title: string;
  detail: string;
  suggestedCategorySlug?: string;
}

export interface CctvCompatibilityMetrics {
  recorderCount: number;
  totalRecorderChannels: number;
  totalCameras: number;
  recorderBoundCameras: number;
  bncCameras: number;
  ipCameras: number;
  standaloneWirelessCameras: number;
  remainingChannels: number | null;
  smpsChannels: number;
  totalPoePorts: number;
  surveillanceHddCount: number;
}

export interface CctvCompatibilitySummary {
  hasCctvItems: boolean;
  metrics: CctvCompatibilityMetrics;
  checks: CctvCompatibilityCheck[];
}

const CCTV_CATEGORY_SLUGS = new Set([
  'cctv-cameras', 'bullet-cameras', 'dome-cameras', 'ptz-wifi-4g-cameras',
  'dvr-nvr-xvr', 'dvr-recorders', 'nvr-recorders', 'xvr-recorders',
  'cctv-accessories-power-connectors', 'bnc-dc-connectors', 'camera-mounts-brackets',
  'cctv-network-cables', 'dc-power-cables', 'hdmi-cables', 'pvc-junction-boxes',
  'rj45-connectors', 'smps-power-supplies', 'poe-switches', 'poe-injectors', 'surveillance-hdd',
]);

const RESOLUTION_MP_MAP: Readonly<Record<string, number>> = {
  '1080p': 2, '2mp': 2, '2-4mp': 2.4, '3mp': 3, '3-2mp': 3.2,
  '4mp': 4, '5mp': 5, '6mp': 6, '8mp-4k': 8, '12mp': 12,
};

function parsePositiveNumber(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return raw;
  const match = /^(\d+(?:\.\d+)?)/.exec(String(raw ?? '').trim());
  return match ? Number(match[1]) : 0;
}

function parseResolutionMp(raw: unknown): number | null {
  const key = String(raw ?? '').trim().toLowerCase();
  if (!key) return null;
  if (RESOLUTION_MP_MAP[key] !== undefined) return RESOLUTION_MP_MAP[key];
  const match = /^(\d+(?:\.\d+)?)\s*mp\b/i.exec(key);
  return match ? Number(match[1]) : null;
}

function hasAnySlug(slugs: readonly string[], targets: readonly string[]): boolean {
  return targets.some((t) => slugs.includes(t));
}

function toStringArray(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map((v) => String(v).trim().toLowerCase()).filter(Boolean);
  const str = String(raw ?? '').trim().toLowerCase();
  return str ? [str] : [];
}

/** Evaluates Smart Quote basket items against verified CCTV hardware specifications and installation rules. */
export function evaluateQuoteCctvCompatibility(
  items: readonly CctvCompatibilityInputItem[],
): CctvCompatibilitySummary {
  let hasCctvItems = false;
  let recorderCount = 0;
  let dvrOnlyCount = 0;
  let nvrOnlyCount = 0;
  let xvrHybridCount = 0;
  let totalRecorderChannels = 0;
  let totalSataBays = 0;
  let minRecorderMaxMp: number | null = null;
  let recorderPoePorts = 0;
  let switchPoePorts = 0;
  let totalCameras = 0;
  let bncCameras = 0;
  let ipCameras = 0;
  let standaloneWirelessCameras = 0;
  let maxCameraMp: number | null = null;
  let smpsCount = 0;
  let smpsChannels = 0;
  let surveillanceHddCount = 0;
  let microSdCount = 0;
  let bncConnectorCount = 0;
  let rj45Count = 0;
  let cat6Count = 0;
  let rackCount = 0;

  for (const item of items) {
    const qty = Math.max(1, Math.floor(item.quantity || 1));
    const slugs = (item.categorySlugs || []).map((s) => s.toLowerCase());
    const specs = item.specifications || {};
    if (slugs.some((s) => CCTV_CATEGORY_SLUGS.has(s)) || Boolean(specs['camera-shape'] || specs['recorder-type'] || specs['cctv-accessory-type'])) {
      hasCctvItems = true;
    }

    const accType = String(specs['cctv-accessory-type'] ?? '').toLowerCase();
    const recTypeRaw = String(specs['recorder-type'] ?? '').toLowerCase();
    const isRecorder = Boolean(recTypeRaw) || hasAnySlug(slugs, ['dvr-nvr-xvr', 'dvr-recorders', 'nvr-recorders', 'xvr-recorders']);
    const isCamera = Boolean(specs['camera-shape'] || specs['camera-connectivity'] || specs['recorder-compatibility'] || specs['camera-technology'])
      || hasAnySlug(slugs, ['cctv-cameras', 'bullet-cameras', 'dome-cameras', 'ptz-wifi-4g-cameras']);

    if (isRecorder) {
      recorderCount += qty;
      const recType = recTypeRaw || (slugs.includes('nvr-recorders') ? 'nvr' : slugs.includes('xvr-recorders') ? 'xvr' : slugs.includes('dvr-recorders') ? 'dvr' : '');
      if (recType === 'nvr') nvrOnlyCount += qty;
      else if (recType === 'xvr') xvrHybridCount += qty;
      else if (recType === 'dvr') dvrOnlyCount += qty;
      totalRecorderChannels += parsePositiveNumber(specs['channels']) * qty;
      totalSataBays += parsePositiveNumber(specs['sata-hdd-bays']) * qty;
      recorderPoePorts += parsePositiveNumber(specs['poe-ports']) * qty;
      const recMax = parseResolutionMp(specs['max-resolution-supported']);
      if (recMax !== null) minRecorderMaxMp = minRecorderMaxMp === null ? recMax : Math.min(minRecorderMaxMp, recMax);
    } else if (isCamera) {
      totalCameras += qty;
      const conns = toStringArray(specs['camera-connectivity']);
      const tech = String(specs['camera-technology'] ?? '').toLowerCase();
      const recCompat = String(specs['recorder-compatibility'] ?? '').toLowerCase();
      const isBnc = conns.includes('bnc') || tech === 'analog-hd' || recCompat === 'dvr-xvr';
      const isIp = conns.includes('ethernet-ip') || conns.includes('wi-fi-lan') || tech === 'ip' || recCompat === 'nvr-ip';
      if (isBnc) bncCameras += qty;
      if (isIp) ipCameras += qty;
      if (!isBnc && !isIp && (recCompat === 'standalone-app' || conns.some((c) => c === 'wi-fi' || c === 'sim-4g-5g' || c === 'wi-fi-sim') || tech === 'standalone-wireless')) {
        standaloneWirelessCameras += qty;
      }
      const camMp = parseResolutionMp(specs['resolution']);
      if (camMp !== null) maxCameraMp = maxCameraMp === null ? camMp : Math.max(maxCameraMp, camMp);
    } else if (hasAnySlug(slugs, ['poe-switches', 'poe-injectors']) || (String(specs['network-device-type'] ?? '').toLowerCase() === 'switch' && (parsePositiveNumber(specs['poe-ports']) > 0 || parsePositiveNumber(specs['poe-budget-watts']) > 0))) {
      hasCctvItems = true;
      switchPoePorts += (parsePositiveNumber(specs['poe-ports']) || parsePositiveNumber(specs['port-count']) || (slugs.includes('poe-injectors') ? 1 : 0)) * qty;
    } else if (accType === 'smps' || slugs.includes('smps-power-supplies')) {
      smpsCount += qty;
      smpsChannels += parsePositiveNumber(specs['output-channels']) * qty;
    }

    if (slugs.includes('surveillance-hdd') || String(specs['endurance-rating'] ?? '').toLowerCase() === 'surveillance-24x7') surveillanceHddCount += qty;
    if (slugs.includes('memory-cards') || String(specs['storage-form-factor'] ?? '').toLowerCase() === 'microsd') microSdCount += qty;
    if (accType === 'bnc-connector' || slugs.includes('bnc-dc-connectors')) bncConnectorCount += qty;
    if (accType === 'cat6-cable') cat6Count += qty;
    if (slugs.includes('rj45-connectors')) rj45Count += qty;
    if (accType === 'rack') rackCount += qty;
  }

  const recorderBoundCameras = bncCameras + ipCameras;
  const effectiveBound = recorderBoundCameras > 0 ? recorderBoundCameras : Math.max(0, totalCameras - standaloneWirelessCameras);
  const remainingChannels = totalRecorderChannels > 0 ? totalRecorderChannels - effectiveBound : null;
  const totalPoePorts = recorderPoePorts + switchPoePorts;
  const checks: CctvCompatibilityCheck[] = [];

  if (hasCctvItems && totalRecorderChannels > 0 && effectiveBound > 0) {
    checks.push(remainingChannels !== null && remainingChannels < 0
      ? {
          id: 'channel-capacity', level: 'warning', title: 'Camera count exceeds recorder channels',
          detail: `${effectiveBound} recorder cameras selected against ${totalRecorderChannels} total channels. Select a higher-channel recorder or add another unit.`,
          suggestedCategorySlug: 'dvr-nvr-xvr',
        }
      : { id: 'channel-capacity', level: 'ok', title: 'Recorder channel capacity verified', detail: `${effectiveBound} of ${totalRecorderChannels} recorder channels assigned (${remainingChannels} remaining for future expansion).` });
  }
  if (bncCameras > 0 && nvrOnlyCount > 0 && dvrOnlyCount === 0 && xvrHybridCount === 0) {
    checks.push({
      id: 'tech-bnc-nvr', level: 'warning', title: 'Analog BNC cameras require a DVR or XVR', suggestedCategorySlug: 'dvr-nvr-xvr',
      detail: 'Selected NVR supports IP/network cameras only; switch to a DVR/XVR for BNC cameras or choose IP cameras.',
    });
  }
  if (ipCameras > 0 && dvrOnlyCount > 0 && nvrOnlyCount === 0 && xvrHybridCount === 0) {
    checks.push({
      id: 'tech-ip-dvr', level: 'warning', title: 'IP cameras require an NVR or hybrid XVR', suggestedCategorySlug: 'nvr-recorders',
      detail: 'Standard analog DVR recorders do not accept network IP cameras unless an XVR/NVR with IP channels is selected.',
    });
  }
  if (minRecorderMaxMp !== null && maxCameraMp !== null && maxCameraMp > minRecorderMaxMp) {
    checks.push({
      id: 'resolution-limit', level: 'warning', title: 'Camera resolution exceeds recorder rating', suggestedCategorySlug: 'dvr-nvr-xvr',
      detail: `Selected ${maxCameraMp}MP camera exceeds the recorder's ${minRecorderMaxMp}MP maximum channel support.`,
    });
  }
  if (bncCameras > 0) {
    if (smpsCount === 0) {
      checks.push({
        id: 'smps-required', level: 'info', title: '12V SMPS power supply recommended', suggestedCategorySlug: 'smps-power-supplies',
        detail: `Include a 12V CCTV SMPS rated for ${bncCameras} camera${bncCameras === 1 ? '' : 's'} with ${bncCameras * 2} BNC connectors and ${bncCameras} DC pins.`,
      });
    } else if (smpsChannels > 0 && smpsChannels < bncCameras) {
      checks.push({
        id: 'smps-capacity', level: 'warning', title: 'SMPS output channels below wired camera count', suggestedCategorySlug: 'smps-power-supplies',
        detail: `Selected SMPS provides ${smpsChannels} output channels for ${bncCameras} wired cameras.`,
      });
    }
    if (bncConnectorCount === 0) {
      checks.push({
        id: 'bnc-cabling', level: 'info', title: 'Coaxial cabling & connectors needed', suggestedCategorySlug: 'cctv-accessories-power-connectors',
        detail: `Wired analog setup typically requires 3+1 coaxial cable, ${bncCameras * 2} BNC connectors, ${bncCameras} DC pins, and PVC junction boxes.`,
      });
    }
  }
  if (ipCameras > 0) {
    if (totalPoePorts === 0) {
      checks.push({
        id: 'poe-required', level: 'info', title: 'PoE switch or PoE NVR needed for IP cameras', suggestedCategorySlug: 'poe-switches',
        detail: `Ensure at least ${ipCameras} PoE port${ipCameras === 1 ? '' : 's'} with adequate wattage budget, plus Cat6 cable and ${ipCameras * 2} RJ45 connectors.`,
      });
    } else if (totalPoePorts < ipCameras) {
      checks.push({ id: 'poe-capacity', level: 'warning', title: 'PoE ports fewer than IP cameras', detail: `${totalPoePorts} PoE ports available for ${ipCameras} IP cameras; add a PoE switch or injector.`, suggestedCategorySlug: 'poe-switches' });
    }
    if (rj45Count === 0 && cat6Count === 0) {
      checks.push({
        id: 'ip-cabling', level: 'info', title: 'Cat6 cable & RJ45 connectors', suggestedCategorySlug: 'cctv-network-cables',
        detail: `IP installation requires pure-copper Cat6 LAN cable, ${ipCameras * 2} RJ45 connectors, and weather-sealed PVC boxes.`,
      });
    }
  }
  if (recorderCount > 0 && surveillanceHddCount === 0) {
    checks.push({
      id: 'surveillance-hdd', level: 'info', title: 'Surveillance HDD not yet in quote', suggestedCategorySlug: 'surveillance-hdd',
      detail: `Add a 24x7 surveillance SATA HDD sized for ${totalSataBays > 0 ? `${totalSataBays}-bay ` : ''}recording retention.`,
    });
  }
  if (standaloneWirelessCameras > 0 && microSdCount === 0) {
    checks.push({ id: 'microsd-edge', level: 'info', title: 'microSD storage for Wi-Fi / 4G cameras', detail: 'Include endurance-rated microSD card(s) if local edge recording is required.', suggestedCategorySlug: 'memory-cards' });
  }
  if (recorderCount > 0 && rackCount === 0) {
    checks.push({ id: 'rack-accessory', level: 'info', title: 'DVR / NVR rack & display lead', detail: 'A wall-mount DVR/NVR rack and HDMI cable help protect the recorder and power unit.', suggestedCategorySlug: 'cctv-accessories-power-connectors' });
  }

  return {
    hasCctvItems,
    metrics: {
      recorderCount, totalRecorderChannels, totalCameras, recorderBoundCameras: effectiveBound,
      bncCameras, ipCameras, standaloneWirelessCameras, remainingChannels, smpsChannels, totalPoePorts, surveillanceHddCount,
    },
    checks,
  };
}
