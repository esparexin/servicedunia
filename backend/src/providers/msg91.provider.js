const { getMsg91Config } = require('../config/operations');

/**
 * Send transactional email through MSG91 v5 HTTP API using native fetch.
 * Returns normalized acceptance metadata without treating acceptance as end-inbox delivery.
 */
async function sendEmail({ toEmail, toName, templateId, variables, fetchImpl = fetch }) {
  const cfg = getMsg91Config();
  if (!cfg.configured) {
    return {
      accepted: false,
      providerMessageId: '',
      errorSummary: 'MSG91 email credentials or sender domain are not configured',
    };
  }

  const resolvedTemplateId = String(templateId || '').trim();
  if (!resolvedTemplateId) {
    return {
      accepted: false,
      providerMessageId: '',
      errorSummary: 'MSG91 email template identifier is not configured for this event',
    };
  }

  try {
    const response = await fetchImpl(cfg.emailEndpoint, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        authkey: cfg.authKey,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        recipients: [
          {
            to: [{ name: toName || 'Customer', email: toEmail }],
            variables,
          },
        ],
        from: { name: cfg.fromName, email: cfg.fromEmail },
        domain: cfg.domain,
        template_id: resolvedTemplateId,
      }),
    });

    const payload = await response.json().catch(() => ({}));
    const ok = response.ok && (payload?.status === 'success' || payload?.type === 'success' || Boolean(payload?.data?.unique_id));
    if (!ok) {
      return {
        accepted: false,
        providerMessageId: '',
        errorSummary: String(payload?.message || payload?.errors || `MSG91 HTTP ${response.status}`),
      };
    }

    return {
      accepted: true,
      providerMessageId: String(payload?.data?.unique_id || payload?.request_id || ''),
      errorSummary: '',
    };
  } catch (err) {
    return {
      accepted: false,
      providerMessageId: '',
      errorSummary: err instanceof Error ? err.message : 'MSG91 network request failed',
    };
  }
}

module.exports = { sendEmail };
