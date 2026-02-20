const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const mongoose = require('mongoose');
require('../models/category.model');
const Service = require('../models/service.model');

const checkServices = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        const svcs = await Service.find().populate('category');
        console.log('Services in DB:', JSON.stringify(svcs, null, 2));
        process.exit(0);
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
};

checkServices();
