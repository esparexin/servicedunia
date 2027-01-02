const mongoose = require('mongoose');

const pendingMediaSchema = new mongoose.Schema(
  {
    public_id: { type: String, required: true, unique: true, trim: true, maxlength: 240 },
    secure_url: String,
    width: Number,
    height: Number,
    target: { type: String, required: true, trim: true, maxlength: 40 },
    uploadedBy: { type: String, trim: true, maxlength: 64 },
    uploadedByRole: { type: String, trim: true, maxlength: 32 },
    createdAt: { type: Date, default: Date.now, index: true },
  },
  { versionKey: false },
);

module.exports = mongoose.model('PendingMedia', pendingMediaSchema);
