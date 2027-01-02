export interface CctvCompatibilityInputItem {
  name: string;
  quantity: number;
  categorySlugs?: readonly string[];
  specifications?: Record<string, unknown> | null;
  productRole?: string;
}

export interface CctvCompatibilityTally {
  hasCctvItems: boolean;
  recorderCount: number;
  dvrOnlyCount: number;
  nvrOnlyCount: number;
  xvrHybridCount: number;
  totalRecorderChannels: number;
  totalSataBays: number;
  minRecorderMaxMp: number | null;
  recorderPoePorts: number;
  switchPoePorts: number;
  totalCameras: number;
  bncCameras: number;
  bncDcPoweredCameras: number;
  ipCameras: number;
  poeCameras: number;
  standaloneWirelessCameras: number;
  maxCameraMp: number | null;
  smpsCount: number;
  smpsChannels: number;
  surveillanceHddCount: number;
  microSdCount: number;
  bncConnectorCount: number;
  rj45Count: number;
  cat6Count: number;
  rackCount: number;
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

/** Aggregates CCTV recorders, cameras, power, storage, and accessories from quote items. */
export function tallyCctvItems(items: readonly CctvCompatibilityInputItem[]): CctvCompatibilityTally {
  const tally: CctvCompatibilityTally = {
    hasCctvItems: false,
    recorderCount: 0, dvrOnlyCount: 0, nvrOnlyCount: 0, xvrHybridCount: 0,
    totalRecorderChannels: 0, totalSataBays: 0, minRecorderMaxMp: null,
    recorderPoePorts: 0, switchPoePorts: 0,
    totalCameras: 0, bncCameras: 0, bncDcPoweredCameras: 0, ipCameras: 0, poeCameras: 0,
    standaloneWirelessCameras: 0, maxCameraMp: null,
    smpsCount: 0, smpsChannels: 0, surveillanceHddCount: 0, microSdCount: 0,
    bncConnectorCount: 0, rj45Count: 0, cat6Count: 0, rackCount: 0,
  };

  for (const item of items) {
    const qty = Math.max(1, Math.floor(item.quantity || 1));
    const slugs = (item.categorySlugs || []).map((s) => s.toLowerCase());
    const specs = item.specifications || {};
    if (slugs.some((s) => CCTV_CATEGORY_SLUGS.has(s)) || Boolean(specs['camera-shape'] || specs['recorder-type'] || specs['cctv-accessory-type'])) {
      tally.hasCctvItems = true;
    }

    const accType = String(specs['cctv-accessory-type'] ?? '').toLowerCase();
    const recTypeRaw = String(specs['recorder-type'] ?? '').toLowerCase();
    const isRecorder = Boolean(recTypeRaw) || hasAnySlug(slugs, ['dvr-nvr-xvr', 'dvr-recorders', 'nvr-recorders', 'xvr-recorders']);
    const isCamera = Boolean(specs['camera-shape'] || specs['camera-connectivity'] || specs['recorder-compatibility'] || specs['camera-technology'])
      || hasAnySlug(slugs, ['cctv-cameras', 'bullet-cameras', 'dome-cameras', 'ptz-wifi-4g-cameras']);

    if (isRecorder) {
      tally.recorderCount += qty;
      const recType = recTypeRaw || (slugs.includes('nvr-recorders') ? 'nvr' : slugs.includes('xvr-recorders') ? 'xvr' : slugs.includes('dvr-recorders') ? 'dvr' : '');
      if (recType === 'nvr') tally.nvrOnlyCount += qty;
      else if (recType === 'xvr') tally.xvrHybridCount += qty;
      else if (recType === 'dvr') tally.dvrOnlyCount += qty;
      tally.totalRecorderChannels += parsePositiveNumber(specs['channels']) * qty;
      tally.totalSataBays += parsePositiveNumber(specs['sata-hdd-bays']) * qty;
      tally.recorderPoePorts += parsePositiveNumber(specs['poe-ports']) * qty;
      const recMax = parseResolutionMp(specs['max-resolution-supported']);
      if (recMax !== null) tally.minRecorderMaxMp = tally.minRecorderMaxMp === null ? recMax : Math.min(tally.minRecorderMaxMp, recMax);
    } else if (isCamera) {
      tally.totalCameras += qty;
      const conns = toStringArray(specs['camera-connectivity']);
      const powerSources = toStringArray(specs['power-supply']);
      const isSolarOnly = powerSources.length > 0 && powerSources.every((p) => p === 'solar-battery' || p === 'usb-5v');
      const tech = String(specs['camera-technology'] ?? '').toLowerCase();
      const recCompat = String(specs['recorder-compatibility'] ?? '').toLowerCase();
      const isBnc = conns.includes('bnc') || tech === 'analog-hd' || recCompat === 'dvr-xvr';
      const isIp = conns.includes('ethernet-ip') || conns.includes('wi-fi-lan') || tech === 'ip' || recCompat === 'nvr-ip';
      if (isBnc) {
        tally.bncCameras += qty;
        if (!isSolarOnly) tally.bncDcPoweredCameras += qty;
      }
      if (isIp) {
        tally.ipCameras += qty;
        if (!isSolarOnly && (powerSources.length === 0 || powerSources.includes('poe'))) tally.poeCameras += qty;
      }
      if (!isBnc && !isIp && (recCompat === 'standalone-app' || conns.some((c) => c === 'wi-fi' || c === 'sim-4g-5g' || c === 'wi-fi-sim') || tech === 'standalone-wireless')) {
        tally.standaloneWirelessCameras += qty;
      }
      const camMp = parseResolutionMp(specs['resolution']);
      if (camMp !== null) tally.maxCameraMp = tally.maxCameraMp === null ? camMp : Math.max(tally.maxCameraMp, camMp);
    } else if (
      hasAnySlug(slugs, ['poe-switches', 'poe-injectors']) ||
      ['poe-switch', 'poe-injector'].includes(String(specs['network-device-type'] ?? '').toLowerCase()) ||
      (String(specs['network-device-type'] ?? '').toLowerCase() === 'switch' &&
        (parsePositiveNumber(specs['poe-ports']) > 0 || parsePositiveNumber(specs['poe-budget-watts']) > 0))
    ) {
      tally.hasCctvItems = true;
      tally.switchPoePorts += (parsePositiveNumber(specs['poe-ports']) || parsePositiveNumber(specs['port-count']) || (slugs.includes('poe-injectors') ? 1 : 0)) * qty;
    } else if (accType === 'smps' || slugs.includes('smps-power-supplies')) {
      tally.smpsCount += qty;
      tally.smpsChannels += parsePositiveNumber(specs['output-channels']) * qty;
    }

    if (slugs.includes('surveillance-hdd') || String(specs['endurance-rating'] ?? '').toLowerCase() === 'surveillance-24x7') tally.surveillanceHddCount += qty;
    if (slugs.includes('memory-cards') || String(specs['storage-form-factor'] ?? '').toLowerCase() === 'microsd') tally.microSdCount += qty;
    if (accType === 'bnc-connector' || slugs.includes('bnc-dc-connectors')) tally.bncConnectorCount += qty;
    if (accType === 'cat6-cable') tally.cat6Count += qty;
    if (slugs.includes('rj45-connectors')) tally.rj45Count += qty;
    if (accType === 'rack') tally.rackCount += qty;
  }
  return tally;
}
