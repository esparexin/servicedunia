const Sequence = require('../models/sequence.model');

function formatDocumentNumber(prefix, value) {
  const seq = String(value).padStart(4, '0');
  return `${prefix}-${seq}`;
}

async function nextDocumentNumber(key, prefix) {
  const doc = await Sequence.findOneAndUpdate(
    { key },
    { $inc: { value: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );
  return formatDocumentNumber(prefix, doc.value);
}

module.exports = {
  formatDocumentNumber,
  nextDocumentNumber,
};
