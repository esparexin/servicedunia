import { ERROR_CODES, type ErrorCode } from './responses.js';

export type ErrorAudience = 'public' | 'jobsheet' | 'staff';

export interface BilingualCopy {
  title: string;
  message: string;
  titleTe: string;
  messageTe: string;
}

export interface ErrorDescriptor {
  code: ErrorCode;
  status: number;
  retryable: boolean;
  title: string;
  message: string;
  titleTe?: string;
  messageTe?: string;
}

const STATUS_TO_CODE: Record<number, ErrorCode> = {
  400: ERROR_CODES.VALIDATION_ERROR,
  401: ERROR_CODES.UNAUTHORIZED,
  403: ERROR_CODES.FORBIDDEN,
  404: ERROR_CODES.NOT_FOUND,
  408: ERROR_CODES.TIMEOUT,
  409: ERROR_CODES.CONFLICT,
  410: ERROR_CODES.LINK_EXPIRED,
  413: ERROR_CODES.PAYLOAD_TOO_LARGE,
  422: ERROR_CODES.UNPROCESSABLE_ENTITY,
  429: ERROR_CODES.RATE_LIMITED,
  500: ERROR_CODES.INTERNAL_ERROR,
  502: ERROR_CODES.BAD_GATEWAY,
  503: ERROR_CODES.SERVICE_UNAVAILABLE,
  504: ERROR_CODES.GATEWAY_TIMEOUT,
  520: ERROR_CODES.BAD_GATEWAY,
  521: ERROR_CODES.SERVICE_UNAVAILABLE,
  522: ERROR_CODES.GATEWAY_TIMEOUT,
  523: ERROR_CODES.SERVICE_UNAVAILABLE,
  524: ERROR_CODES.GATEWAY_TIMEOUT,
  525: ERROR_CODES.BAD_GATEWAY,
  526: ERROR_CODES.BAD_GATEWAY,
  530: ERROR_CODES.SERVICE_UNAVAILABLE,
};

const RETRYABLE_CODES = new Set<ErrorCode>([
  ERROR_CODES.RATE_LIMITED,
  ERROR_CODES.INTERNAL_ERROR,
  ERROR_CODES.BAD_GATEWAY,
  ERROR_CODES.SERVICE_UNAVAILABLE,
  ERROR_CODES.GATEWAY_TIMEOUT,
  ERROR_CODES.NETWORK_ERROR,
  ERROR_CODES.TIMEOUT,
]);

export const PUBLIC_ERROR_MESSAGES: Record<ErrorCode, BilingualCopy> = {
  VALIDATION_ERROR: {
    title: 'Please Check the Details',
    message: 'Some submitted details are invalid. Please review and try again.',
    titleTe: 'దయచేసి వివరాలను తనిఖీ చేయండి',
    messageTe: 'నమోదు చేసిన వివరాలు సరిగా లేవు. దయచేసి సరిచూసి మళ్లీ ప్రయత్నించండి.',
  },
  UNAUTHORIZED: {
    title: 'Access Not Authorized',
    message: 'Authorization is required to view this resource.',
    titleTe: 'అనుమతి అవసరం',
    messageTe: 'ఈ పేజీని చూడటానికి సరైన అనుమతి అవసరం.',
  },
  FORBIDDEN: {
    title: 'Access Restricted',
    message: 'You do not have permission to access this resource.',
    titleTe: 'అనుమతి నిరాకరించబడింది',
    messageTe: 'ఈ విభాగాన్ని చూడటానికి మీకు అనుమతి లేదు.',
  },
  NOT_FOUND: {
    title: 'Repair Page Not Found',
    message: 'This service page or link could not be found. It may have moved or been retired.',
    titleTe: 'ఈ పేజీ కనుగొనబడలేదు',
    messageTe: 'మీరు వెతుకుతున్న సర్వీస్ పేజీ లేదా లింక్ అందుబాటులో లేదు.',
  },
  CONFLICT: {
    title: 'Request Already Processed',
    message: 'This repair action is already completed or was updated. Refresh to view the latest status.',
    titleTe: 'ఈ అభ్యర్థన ఇప్పటికే అప్‌డేట్ అయింది',
    messageTe: 'తాజా స్థితి చూడటానికి పేజీని రిఫ్రెష్ చేయండి.',
  },
  LINK_EXPIRED: {
    title: 'Job Sheet Link Expired or Revoked',
    message: 'This Customer Job Sheet link has expired or been replaced. Call ServiceDunia for a fresh link.',
    titleTe: 'Job Sheet లింక్ గడువు ముగిసింది',
    messageTe: 'ఈ కస్టమర్ Job Sheet లింక్ గడువు ముగిసింది లేదా రద్దు చేయబడింది. కొత్త లింక్ కోసం కాల్ చేయండి.',
  },
  PAYLOAD_TOO_LARGE: {
    title: 'Upload Size Too Large',
    message: 'The submitted request or image exceeds the permitted size limit.',
    titleTe: 'ఫైల్ పరిమాణం ఎక్కువగా ఉంది',
    messageTe: 'పంపిన ఫైల్ లేదా డేటా పరిమితిని మించింది.',
  },
  UNPROCESSABLE_ENTITY: {
    title: 'Unable to Process Request',
    message: 'Please review the highlighted information and try again.',
    titleTe: 'వివరాలను ప్రాసెస్ చేయలేకపోయాము',
    messageTe: 'దయచేసి వివరాలను సరిచూసి మళ్లీ ప్రయత్నించండి.',
  },
  RATE_LIMITED: {
    title: 'Too Many Requests',
    message: 'Too many attempts were made. Please wait a few minutes and try again.',
    titleTe: 'ఎక్కువ సార్లు ప్రయత్నించారు',
    messageTe: 'దయచేసి కొన్ని నిమిషాలు ఆగి మళ్లీ ప్రయత్నించండి.',
  },
  INTERNAL_ERROR: {
    title: 'Temporary System Issue',
    message: 'Something went wrong on our server. Please try again or reach us on WhatsApp.',
    titleTe: 'తాత్కాలిక సర్వర్ సమస్య',
    messageTe: 'మా సర్వర్‌లో తాత్కాలిక సమస్య ఏర్పడింది. కాసేపటి తర్వాత ప్రయత్నించండి లేదా WhatsApp లో సంప్రదించండి.',
  },
  BAD_GATEWAY: {
    title: 'Service Temporarily Unreachable',
    message: 'Our service gateway is temporarily unavailable. Please retry in a moment.',
    titleTe: 'సర్వీస్ తాత్కాలికంగా అందుబాటులో లేదు',
    messageTe: 'దయచేసి కాసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.',
  },
  SERVICE_UNAVAILABLE: {
    title: 'Scheduled Maintenance or Busy',
    message: 'ServiceDunia is undergoing maintenance or high load. Contact us on WhatsApp for quick help.',
    titleTe: 'నిర్వహణ లేదా సర్వర్ రద్దీ',
    messageTe: 'మా సిస్టమ్ తాత్కాలికంగా బిజీగా ఉంది. తక్షణ సహాయం కోసం WhatsApp లో మెసేజ్ చేయండి.',
  },
  GATEWAY_TIMEOUT: {
    title: 'Server Took Too Long to Respond',
    message: 'The request timed out before finishing. Please try again.',
    titleTe: 'సమయం ముగిసింది',
    messageTe: 'సర్వర్ స్పందించడానికి ఎక్కువ సమయం పట్టింది. దయచేసి మళ్లీ ప్రయత్నించండి.',
  },
  NETWORK_ERROR: {
    title: 'No Internet Connection',
    message: 'Unable to reach ServiceDunia. Check your internet connection and try again.',
    titleTe: 'ఇంటర్నెట్ కనెక్షన్ లేదు',
    messageTe: 'మీ ఇంటర్నెట్ కనెక్షన్ తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.',
  },
  TIMEOUT: {
    title: 'Request Timed Out',
    message: 'The connection timed out. Please retry in a moment.',
    titleTe: 'కనెక్షన్ సమయం ముగిసింది',
    messageTe: 'దయచేసి కాసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.',
  },
  REQUEST_CANCELLED: {
    title: 'Request Cancelled',
    message: 'The request was cancelled before completion.',
    titleTe: 'అభ్యర్థన రద్దు చేయబడింది',
    messageTe: 'పూర్తి కాకముందే అభ్యర్థన నిలిపివేయబడింది.',
  },
};

export const STAFF_ERROR_TITLES: Record<ErrorCode, string> = {
  VALIDATION_ERROR: 'Check Form Inputs',
  UNAUTHORIZED: 'Staff Session Expired',
  FORBIDDEN: 'Permission Required',
  NOT_FOUND: 'Record Not Found',
  CONFLICT: 'Conflicting Update or Duplicate',
  LINK_EXPIRED: 'Access Link Revoked or Expired',
  PAYLOAD_TOO_LARGE: 'Payload or File Too Large',
  UNPROCESSABLE_ENTITY: 'Validation Rule Failed',
  RATE_LIMITED: 'Rate Limit Reached',
  INTERNAL_ERROR: 'Server Error',
  BAD_GATEWAY: 'Upstream Service Error',
  SERVICE_UNAVAILABLE: 'Database or Service Unavailable',
  GATEWAY_TIMEOUT: 'Upstream Timeout',
  NETWORK_ERROR: 'Network Disconnected',
  TIMEOUT: 'Request Timed Out',
  REQUEST_CANCELLED: 'Request Cancelled',
};

const JOBSHEET_OVERRIDES: Partial<Record<ErrorCode, { message: string; messageTe: string }>> = {
  INTERNAL_ERROR: {
    message: 'Something went wrong on our server. Please try again or call ServiceDunia support.',
    messageTe: 'మా సర్వర్‌లో తాత్కాలిక సమస్య ఏర్పడింది. దయచేసి కాసేపటి తర్వాత మళ్లీ ప్రయత్నించండి లేదా ఫోన్ ద్వారా సంప్రదించండి.',
  },
  SERVICE_UNAVAILABLE: {
    message: 'ServiceDunia is undergoing maintenance or high load. Please try again shortly or call support.',
    messageTe: 'మా సిస్టమ్ తాత్కాలికంగా బిజీగా ఉంది. తక్షణ సహాయం కోసం దయచేసి ఫోన్ ద్వారా సంప్రదించండి.',
  },
};

const ERROR_DIGEST_PREFIX = 'SD_ERR:';
const VALID_ERROR_CODES = new Set<string>(Object.values(ERROR_CODES));

export function formatErrorDigest(status: number, code: ErrorCode): string {
  const safeStatus = Number.isInteger(status) && status >= 0 && status <= 599 ? status : 500;
  return `${ERROR_DIGEST_PREFIX}${safeStatus}:${code}`;
}

export function parseErrorDigest(digest?: string): { status: number; code: ErrorCode } | null {
  if (typeof digest !== 'string' || !digest.startsWith(ERROR_DIGEST_PREFIX)) return null;
  const [rawStatus, code, extra] = digest.slice(ERROR_DIGEST_PREFIX.length).split(':');
  const status = Number(rawStatus);
  if (extra !== undefined || !Number.isInteger(status) || status < 0 || status > 599 || !VALID_ERROR_CODES.has(code)) return null;
  return { status, code: code as ErrorCode };
}

export function resolveBoundaryError(error?: { digest?: string; status?: number; code?: string }): { status: number; code: ErrorCode } {
  const fromDigest = parseErrorDigest(error?.digest);
  if (fromDigest) return fromDigest;
  const status = typeof error?.status === 'number' && error.status >= 0 && error.status <= 599 ? error.status : 500;
  const code = error?.code && VALID_ERROR_CODES.has(error.code) ? (error.code as ErrorCode) : statusToErrorCode(status);
  return { status, code };
}

export function statusToErrorCode(status?: number): ErrorCode {
  if (!status || status <= 0) return ERROR_CODES.NETWORK_ERROR;
  if (STATUS_TO_CODE[status]) return STATUS_TO_CODE[status];
  if (status >= 500) return ERROR_CODES.INTERNAL_ERROR;
  if (status >= 400) return ERROR_CODES.VALIDATION_ERROR;
  return ERROR_CODES.INTERNAL_ERROR;
}

export function isRetryableErrorCode(code: ErrorCode): boolean {
  return RETRYABLE_CODES.has(code);
}

export function resolveErrorDescriptor(
  code: ErrorCode,
  audience: ErrorAudience = 'public',
  serverMessage?: string,
  status = 500,
): ErrorDescriptor {
  const pub = PUBLIC_ERROR_MESSAGES[code] || PUBLIC_ERROR_MESSAGES.INTERNAL_ERROR;
  if (audience === 'staff') {
    return {
      code,
      status,
      retryable: isRetryableErrorCode(code),
      title: STAFF_ERROR_TITLES[code] || 'Operation Failed',
      message: serverMessage?.trim() || pub.message,
    };
  }
  const override = audience === 'jobsheet' ? JOBSHEET_OVERRIDES[code] : undefined;
  return {
    code,
    status,
    retryable: isRetryableErrorCode(code),
    title: pub.title,
    message: serverMessage?.trim() && status >= 400 && status < 500 ? serverMessage.trim() : (override?.message || pub.message),
    titleTe: pub.titleTe,
    messageTe: override?.messageTe || pub.messageTe,
  };
}
