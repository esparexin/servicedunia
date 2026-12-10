const { z } = require('zod');
const { BOOKING_STATUS } = require('../constants');

const updateStatusSchema = z.object({
  status: z.enum(Object.values(BOOKING_STATUS)),
});

module.exports = {
  updateStatusSchema,
};
