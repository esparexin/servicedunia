function hasExplicitSoftDeleteFilter(filter) {
  return Boolean(filter && Object.prototype.hasOwnProperty.call(filter, 'isDeleted'));
}

function attachSoftDelete(schema) {
  schema.pre(/^find/, function (next) {
    if (!hasExplicitSoftDeleteFilter(this.getFilter())) {
      this.where({ isDeleted: false });
    }
    next();
  });

  schema.pre('countDocuments', function (next) {
    if (!hasExplicitSoftDeleteFilter(this.getFilter())) {
      this.where({ isDeleted: false });
    }
    next();
  });

  schema.pre('aggregate', function (next) {
    const pipeline = this.pipeline();
    const firstStage = pipeline[0];
    if (!firstStage?.$match || !hasExplicitSoftDeleteFilter(firstStage.$match)) {
      pipeline.unshift({ $match: { isDeleted: false } });
    }
    next();
  });
}

module.exports = { attachSoftDelete };
