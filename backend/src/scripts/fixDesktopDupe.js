const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const { connectDB, disconnectDB } = require('../config/db');
const Category = require('../models/category.model');
const Service = require('../models/service.model');

const fixDesktopDupe = async () => {
    try {
        await connectDB();
        const oldCat = await Category.findOne({ slug: 'desktop-services' });
        const newCat = await Category.findOne({ slug: 'desktop-repair' });

        if (oldCat && newCat) {
            await Service.updateMany(
                { category: oldCat._id },
                { $set: { category: newCat._id } }
            );
            await Category.deleteOne({ _id: oldCat._id });
            console.log('Fixed Desktop Repair duplication');
        } else {
            console.log('Categories not found');
        }
        await disconnectDB();
        process.exit(0);
    } catch (e) {
        console.error(e);
        await disconnectDB();
        process.exit(1);
    }
};

fixDesktopDupe();
