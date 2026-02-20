const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const mongoose = require('mongoose');
const Category = require('../models/category.model');
const slugify = require('slugify');

const categories = [
    {
        name: 'Laptop Repair',
        icon: '💻',
        description: 'Professional laptop repair services including screen replacement, motherboard repair, and hardware upgrades.'
    },
    {
        name: 'Desktop Repair',
        icon: '🖥️',
        description: 'Complete desktop repair solutions for PC troubleshooting, hardware replacement, and performance optimization.'
    },
    {
        name: 'CCTV Service',
        icon: '🛡️',
        description: 'Comprehensive CCTV installation and maintenance for homes and businesses in Macherla and Palnadu.'
    },
    {
        name: 'Data Recovery',
        icon: '💾',
        description: 'Expert data recovery from hard drives, SSDs, and USB drives to retrieve your critical files.'
    }
];

const seedCategories = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');

        for (const cat of categories) {
            const slug = slugify(cat.name, { lower: true, strict: true });
            await Category.findOneAndUpdate(
                { slug },
                { ...cat, slug },
                { upsert: true, new: true }
            );
            console.log(`Seeded category: ${cat.name}`);
        }

        console.log('Seeding complete!');
        process.exit(0);
    } catch (error) {
        console.error('Seeding failed:', error);
        process.exit(1);
    }
};

seedCategories();
