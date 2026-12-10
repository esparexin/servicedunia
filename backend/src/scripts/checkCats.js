const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const { connectDB, disconnectDB } = require('../config/db');
const Category = require('../models/category.model');

const checkCategories = async () => {
    try {
        await connectDB();
        const cats = await Category.find();
        console.log('Categories in DB:', JSON.stringify(cats, null, 2));
        await disconnectDB();
        process.exit(0);
    } catch (error) {
        console.error(error);
        await disconnectDB();
        process.exit(1);
    }
};

checkCategories();
