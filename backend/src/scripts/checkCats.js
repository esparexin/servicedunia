const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const mongoose = require('mongoose');
const Category = require('../models/category.model');

const checkCategories = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        const cats = await Category.find();
        console.log('Categories in DB:', JSON.stringify(cats, null, 2));
        process.exit(0);
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
};

checkCategories();
