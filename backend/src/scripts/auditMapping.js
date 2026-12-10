const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const { connectDB, disconnectDB } = require('../config/db');
const Category = require('../models/category.model');
const Service = require('../models/service.model');

const auditData = async () => {
    try {
        await connectDB();
        console.log('--- CATEGORIES AUDIT ---');
        const categories = await Category.find().lean();
        const services = await Service.find({ isDeleted: false }).populate('category').lean();

        for (const cat of categories) {
            const catServices = services.filter(s => s.category && s.category._id.toString() === cat._id.toString());
            console.log(`Category: ${cat.name} (${cat.slug}) [isActive: ${cat.isActive}]`);
            if (catServices.length === 0) {
                console.log('  - No services found (Orphan Category)');
            } else {
                catServices.forEach(s => {
                    console.log(`  - Service: ${s.title} (${s.slug}) [isActive: ${s.isActive}, isPopular: ${s.isPopular}]`);
                });
            }
            console.log('');
        }

        const orphanServices = services.filter(s => !s.category);
        if (orphanServices.length > 0) {
            console.log('--- ORPHAN SERVICES (No Category) ---');
            orphanServices.forEach(s => {
                console.log(`  - Service: ${s.title} (${s.slug})`);
            });
        } else {
            console.log('No orphan services found.');
        }

        await disconnectDB();
        process.exit(0);
    } catch (error) {
        console.error('Audit failed:', error);
        await disconnectDB();
        process.exit(1);
    }
};

auditData();
