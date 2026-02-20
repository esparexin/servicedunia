const contactService = require('../services/contact.service');
const asyncHandler = require('../utils/asyncHandler');

const createContact = asyncHandler(async (req, res) => {
    const contact = await contactService.createContact(req.body);
    res.status(201).json({
        success: true,
        data: contact,
        message: 'Contact message sent successfully'
    });
});

const getAllContacts = asyncHandler(async (req, res) => {
    const contacts = await contactService.getAllContacts();
    res.status(200).json({ success: true, data: contacts });
});

const deleteContact = asyncHandler(async (req, res) => {
    await contactService.deleteContact(req.params.id);
    res.status(200).json({ success: true, data: {}, message: 'Contact message deleted successfully' });
});

module.exports = {
    createContact,
    getAllContacts,
    deleteContact
};
