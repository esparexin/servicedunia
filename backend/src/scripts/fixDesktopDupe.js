const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const mongoose = require('mongoose');
const Category = require('../models/category.model');
const Service = require('../models/service.model');

const fixDesktopDupe = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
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
        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
};

fixDesktopDupe();
