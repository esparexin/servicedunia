const crypto = require('node:crypto');
const { normalizeIndianMobile } = require('@servicedunia/contracts');

function generateSecureToken() {
  return crypto.randomBytes(32).toString('base64url');
}

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken || '')).digest('hex');
}

function maskEmail(email) {
  const clean = String(email || '').trim();
  const [local, domain] = clean.split('@');
  if (!local || !domain) return '***';
  const visible = local.length <= 2 ? local[0] : local.slice(0, 2);
  return `${visible}***@${domain}`;
}

function normalizePhoneDigits(phone) {
  return normalizeIndianMobile(phone) || String(phone || '').replace(/\D/g, '');
}

module.exports = {
  generateSecureToken,
  hashToken,
  maskEmail,
  normalizePhoneDigits,
};
