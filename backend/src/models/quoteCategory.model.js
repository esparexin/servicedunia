const mongoose = require('mongoose');
const { SLUG_LOCKED_FIELD, STATUS_FIELD, attachSlugLock, attachStatusVirtuals } = require('./shared/publication.schema');

const categoryAttributeAssignmentSchema = new mongoose.Schema(
  {
    attributeId: { type: mongoose.Schema.Types.ObjectId, ref: 'QuoteMasterAttribute', required: true },
    isRequired: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0, min: 0 },
  },
  { _id: false },
);

const quoteCategorySchema = new mongoose.Schema(
  {
    legacyId: { type: String, trim: true, sparse: true, unique: true },
    name: { type: String, required: [true, 'Category name is required'], unique: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'QuoteCategory', default: null, index: true },
    description: { type: String, default: null, trim: true },
    imageUrl: { type: String, default: null, trim: true },
    displayOrder: { type: Number, default: 0, min: 0, max: 10000 },
    attributes: { type: [categoryAttributeAssignmentSchema], default: [] },
    status: { ...STATUS_FIELD },
    slugLocked: { ...SLUG_LOCKED_FIELD },
  },
  { timestamps: true },
);

attachStatusVirtuals(quoteCategorySchema);
attachSlugLock(quoteCategorySchema);

quoteCategorySchema.pre('validate', function (next) {
  if (this.parentId && this._id && String(this.parentId) === String(this._id)) {
    return next(new Error('Category cannot be its own parent'));
  }
  return next();
});

quoteCategorySchema.index({ status: 1, displayOrder: 1, name: 1 });
quoteCategorySchema.index({ slug: 1, status: 1 });

module.exports = mongoose.model('QuoteCategory', quoteCategorySchema);
