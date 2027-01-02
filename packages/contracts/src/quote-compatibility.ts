import { tallyCctvItems, type CctvCompatibilityInputItem } from './quote-compatibility-tally.js';

export type { CctvCompatibilityInputItem } from './quote-compatibility-tally.js';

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

/** Evaluates Smart Quote basket items against verified CCTV hardware specifications and installation rules. */
export function evaluateQuoteCctvCompatibility(
  items: readonly CctvCompatibilityInputItem[],
): CctvCompatibilitySummary {
  const t = tallyCctvItems(items);
  const recorderBoundCameras = t.bncCameras + t.ipCameras;
  const effectiveBound = recorderBoundCameras > 0
    ? recorderBoundCameras
    : Math.max(0, t.totalCameras - t.standaloneWirelessCameras);
  const remainingChannels = t.totalRecorderChannels > 0 ? t.totalRecorderChannels - effectiveBound : null;
  const totalPoePorts = t.recorderPoePorts + t.switchPoePorts;
  const checks: CctvCompatibilityCheck[] = [];

  if (t.hasCctvItems && t.totalRecorderChannels > 0 && effectiveBound > 0) {
    checks.push(remainingChannels !== null && remainingChannels < 0
      ? {
          id: 'channel-capacity', level: 'warning', title: 'Camera count exceeds recorder channels',
          detail: `${effectiveBound} recorder cameras selected against ${t.totalRecorderChannels} total channels. Select a higher-channel recorder or add another unit.`,
          suggestedCategorySlug: 'dvr-nvr-xvr',
        }
      : { id: 'channel-capacity', level: 'ok', title: 'Recorder channel capacity verified', detail: `${effectiveBound} of ${t.totalRecorderChannels} recorder channels assigned (${remainingChannels} remaining for future expansion).` });
  }
  if (t.bncCameras > 0 && t.nvrOnlyCount > 0 && t.dvrOnlyCount === 0 && t.xvrHybridCount === 0) {
    checks.push({
      id: 'tech-bnc-nvr', level: 'warning', title: 'Analog BNC cameras require a DVR or XVR', suggestedCategorySlug: 'dvr-nvr-xvr',
      detail: 'Selected NVR supports IP/network cameras only; switch to a DVR/XVR for BNC cameras or choose IP cameras.',
    });
  }
  if (t.ipCameras > 0 && t.dvrOnlyCount > 0 && t.nvrOnlyCount === 0 && t.xvrHybridCount === 0) {
    checks.push({
      id: 'tech-ip-dvr', level: 'warning', title: 'IP cameras require an NVR or hybrid XVR', suggestedCategorySlug: 'nvr-recorders',
      detail: 'Standard analog DVR recorders do not accept network IP cameras unless an XVR/NVR with IP channels is selected.',
    });
  }
  if (t.minRecorderMaxMp !== null && t.maxCameraMp !== null && t.maxCameraMp > t.minRecorderMaxMp) {
    checks.push({
      id: 'resolution-limit', level: 'warning', title: 'Camera resolution exceeds recorder rating', suggestedCategorySlug: 'dvr-nvr-xvr',
      detail: `Selected ${t.maxCameraMp}MP camera exceeds the recorder's ${t.minRecorderMaxMp}MP maximum channel support.`,
    });
  }
  if (t.bncCameras > 0) {
    if (t.bncDcPoweredCameras > 0 && t.smpsCount === 0) {
      checks.push({
        id: 'smps-required', level: 'info', title: '12V SMPS power supply recommended', suggestedCategorySlug: 'smps-power-supplies',
        detail: `Include a 12V CCTV SMPS rated for ${t.bncDcPoweredCameras} camera${t.bncDcPoweredCameras === 1 ? '' : 's'} with ${t.bncDcPoweredCameras * 2} BNC connectors and ${t.bncDcPoweredCameras} DC pins.`,
      });
    } else if (t.bncDcPoweredCameras > 0 && t.smpsChannels > 0 && t.smpsChannels < t.bncDcPoweredCameras) {
      checks.push({
        id: 'smps-capacity', level: 'warning', title: 'SMPS output channels below wired camera count', suggestedCategorySlug: 'smps-power-supplies',
        detail: `Selected SMPS provides ${t.smpsChannels} output channels for ${t.bncDcPoweredCameras} wired cameras.`,
      });
    }
    if (t.bncConnectorCount === 0) {
      checks.push({
        id: 'bnc-cabling', level: 'info', title: 'Coaxial cabling & connectors needed', suggestedCategorySlug: 'cctv-accessories-power-connectors',
        detail: `Wired analog setup typically requires 3+1 coaxial cable, ${t.bncCameras * 2} BNC connectors, ${t.bncDcPoweredCameras} DC pins, and PVC junction boxes.`,
      });
    }
  }
  if (t.ipCameras > 0) {
    if (t.poeCameras > 0 && totalPoePorts === 0) {
      checks.push({
        id: 'poe-required', level: 'info', title: 'PoE switch or PoE NVR needed for IP cameras', suggestedCategorySlug: 'poe-switches',
        detail: `Ensure at least ${t.poeCameras} PoE port${t.poeCameras === 1 ? '' : 's'} with adequate wattage budget, plus Cat6 cable and ${t.ipCameras * 2} RJ45 connectors.`,
      });
    } else if (t.poeCameras > 0 && totalPoePorts < t.poeCameras) {
      checks.push({ id: 'poe-capacity', level: 'warning', title: 'PoE ports fewer than IP cameras', detail: `${totalPoePorts} PoE ports available for ${t.poeCameras} IP cameras; add a PoE switch or injector.`, suggestedCategorySlug: 'poe-switches' });
    }
    if (t.rj45Count === 0 && t.cat6Count === 0) {
      checks.push({
        id: 'ip-cabling', level: 'info', title: 'Cat6 cable & RJ45 connectors', suggestedCategorySlug: 'cctv-network-cables',
        detail: `IP installation requires pure-copper Cat6 LAN cable, ${t.ipCameras * 2} RJ45 connectors, and weather-sealed PVC boxes.`,
      });
    }
  }
  if (t.recorderCount > 0 && t.surveillanceHddCount === 0) {
    checks.push({
      id: 'surveillance-hdd', level: 'info', title: 'Surveillance HDD not yet in quote', suggestedCategorySlug: 'surveillance-hdd',
      detail: `Add a 24x7 surveillance SATA HDD sized for ${t.totalSataBays > 0 ? `${t.totalSataBays}-bay ` : ''}recording retention.`,
    });
  }
  if (t.standaloneWirelessCameras > 0 && t.microSdCount === 0) {
    checks.push({ id: 'microsd-edge', level: 'info', title: 'microSD storage for Wi-Fi / 4G cameras', detail: 'Include endurance-rated microSD card(s) if local edge recording is required.', suggestedCategorySlug: 'memory-cards' });
  }
  if (t.recorderCount > 0 && t.rackCount === 0) {
    checks.push({ id: 'rack-accessory', level: 'info', title: 'DVR / NVR rack & display lead', detail: 'A wall-mount DVR/NVR rack and HDMI cable help protect the recorder and power unit.', suggestedCategorySlug: 'cctv-accessories-power-connectors' });
  }

  return {
    hasCctvItems: t.hasCctvItems,
    metrics: {
      recorderCount: t.recorderCount,
      totalRecorderChannels: t.totalRecorderChannels,
      totalCameras: t.totalCameras,
      recorderBoundCameras: effectiveBound,
      bncCameras: t.bncCameras,
      ipCameras: t.ipCameras,
      standaloneWirelessCameras: t.standaloneWirelessCameras,
      remainingChannels,
      smpsChannels: t.smpsChannels,
      totalPoePorts,
      surveillanceHddCount: t.surveillanceHddCount,
    },
    checks,
  };
}
