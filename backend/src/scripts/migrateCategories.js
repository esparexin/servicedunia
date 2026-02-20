const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const mongoose = require('mongoose');
const Category = require('../models/category.model');
const Service = require('../models/service.model');

const migrate = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');

        // 1. Ensure our 4 target categories exist and get their IDs
        const targetCats = {
            'laptop-repair': 'Laptop Repair',
            'desktop-repair': 'Desktop Repair',
            'cctv-service': 'CCTV Service',
            'data-recovery': 'Data Recovery'
        };

        const catMap = {};
        for (const slug in targetCats) {
            const cat = await Category.findOne({ slug });
            if (cat) catMap[slug] = cat._id;
        }

        if (!catMap['laptop-repair']) throw new Error('Target categories not found. Run seed script first.');

        // 2. Map old categories to new ones
        const migrationMap = {
            'laptop-services': catMap['laptop-repair'],
            'security-solutions': catMap['cctv-service']
        };

        // 3. Update Services
        for (const oldSlug in migrationMap) {
            const oldCat = await Category.findOne({ slug: oldSlug });
            if (oldCat) {
                const result = await Service.updateMany(
                    { category: oldCat._id },
                    { $set: { category: migrationMap[oldSlug] } }
                );
                console.log(`Migrated ${result.modifiedCount} services from ${oldSlug} to target.`);

                // 4. Delete old category
                await Category.deleteOne({ _id: oldCat._id });
                console.log(`Deleted old category: ${oldSlug}`);
            }
        }

        console.log('Migration and Cleanup complete!');
        process.exit(0);
    } catch (error) {
        console.error('Migration failed:', error);
        process.exit(1);
    }
};

migrate();
