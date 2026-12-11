const { PAGINATION_DEFAULTS } = require('../constants');

function escapeRegex(value) {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parsePagination(
  query = {},
  {
    allowedSortFields = ['createdAt'],
    defaultSortField = 'createdAt',
    defaultSortOrder = 'desc',
    defaultLimit = PAGINATION_DEFAULTS.DEFAULT_LIMIT,
  } = {},
) {
  const rawPage = Number.parseInt(String(query.page ?? PAGINATION_DEFAULTS.DEFAULT_PAGE), 10);
  const rawLimit = Number.parseInt(String(query.limit ?? defaultLimit), 10);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : PAGINATION_DEFAULTS.DEFAULT_PAGE;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1
      ? Math.min(rawLimit, PAGINATION_DEFAULTS.MAX_LIMIT)
      : defaultLimit;

  const requestedSort = typeof query.sortBy === 'string' ? query.sortBy.trim() : '';
  const sortField = allowedSortFields.includes(requestedSort) ? requestedSort : defaultSortField;
  const orderParam = typeof query.sortOrder === 'string' ? query.sortOrder.trim().toLowerCase() : defaultSortOrder;
  const dir = orderParam === 'asc' ? 1 : -1;

  const sort = sortField === '_id' ? { _id: dir } : { [sortField]: dir, _id: dir };
  const skip = (page - 1) * limit;
  const searchQuery = typeof query.q === 'string' ? query.q.trim() : '';

  return { page, limit, skip, sort, searchQuery };
}

async function paginateModel(
  Model,
  {
    filter = {},
    query = {},
    populate,
    select,
    allowedSortFields = ['createdAt'],
    defaultSortField = 'createdAt',
    defaultSortOrder = 'desc',
    defaultLimit = PAGINATION_DEFAULTS.DEFAULT_LIMIT,
  } = {},
) {
  const { page, limit, skip, sort } = parsePagination(query, {
    allowedSortFields,
    defaultSortField,
    defaultSortOrder,
    defaultLimit,
  });

  let cursor = Model.find(filter);
  if (populate) cursor = cursor.populate(populate);
  if (select) cursor = cursor.select(select);
  cursor = cursor.sort(sort).skip(skip).limit(limit);

  const [items, total] = await Promise.all([cursor, Model.countDocuments(filter)]);
  const pages = Math.max(1, Math.ceil(total / limit));

  return {
    items,
    pagination: { page, limit, total, pages },
  };
}

module.exports = {
  escapeRegex,
  parsePagination,
  paginateModel,
};
