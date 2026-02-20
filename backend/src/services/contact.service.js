const ContactLead = require('../models/contact.model');

const createContact = async (contactData) => {
    const contact = new ContactLead(contactData);
    return contact.save();
};

const getAllContacts = async () => {
    return ContactLead.find().sort({ createdAt: -1 });
};

const deleteContact = async (id) => {
    const contact = await ContactLead.findByIdAndDelete(id);
    if (!contact) {
        throw Object.assign(new Error('Contact not found'), { status: 404 });
    }
    return contact;
};

module.exports = {
    createContact,
    getAllContacts,
    deleteContact
};
