const { z } = require('zod');

const createContactSchema = z.object({
    name: z.string().min(1, 'Name is required'),
    phone: z.string().min(1, 'Phone is required'),
    message: z.string().min(1, 'Message is required'),
});

module.exports = {
    createContactSchema
};
