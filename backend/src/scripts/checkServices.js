const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const { connectDB, disconnectDB } = require('../config/db');
require('../models/category.model');
const Service = require('../models/service.model');

const checkServices = async () => {
    try {
        await connectDB();
        const svcs = await Service.find().populate('category');
        console.log('Services in DB:', JSON.stringify(svcs, null, 2));
        await disconnectDB();
        process.exit(0);
    } catch (error) {
        console.error(error);
        await disconnectDB();
        process.exit(1);
    }
};

checkServices();
