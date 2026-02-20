const mongoose = require('mongoose');

const contactLeadSchema = new mongoose.Schema(
    {
        name: { type: String, required: true },
        phone: { type: String, required: true },
        message: { type: String, required: true }
    },
    {
        timestamps: true
    }
);

contactLeadSchema.index({ phone: 1 });

const ContactLead = mongoose.model('ContactLead', contactLeadSchema, 'contactleads');
module.exports = ContactLead;
