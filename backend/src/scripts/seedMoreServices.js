const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const { connectDB, disconnectDB } = require('../config/db');
const Category = require('../models/category.model');
const Service = require('../models/service.model');

const servicesToAdd = [
    // --- Data Recovery ---
    {
        title: 'Hard Drive Data Recovery',
        categorySlug: 'data-recovery',
        shortDescription: 'Professional recovery of lost or deleted files from damaged HDDs.',
        description: 'If your hard drive is clicking, not being recognized, or accidentally formatted, our specialists can recover your critical business or personal data safely.',
        price: 'Starts at ₹999',
        isPopular: true
    },
    {
        title: 'SSD & Flash Drive Recovery',
        categorySlug: 'data-recovery',
        shortDescription: 'Advanced extraction of data from dead Solid State Drives and USB sticks.',
        description: 'SSDs fail differently than hard drives. We use specialized chip-off and software techniques to rescue data from unrecognized or broken SSDs and pen drives.',
        price: 'Starts at ₹1499',
        isPopular: false
    },
    // --- Laptop Repair ---
    {
        title: 'Laptop Battery Replacement',
        categorySlug: 'laptop-repair',
        shortDescription: 'Replace your worn-out laptop battery with an original or OEM equivalent.',
        description: 'Is your laptop dying very fast or refusing to charge? Get your battery replaced quickly with a high-quality part backed by our 30-day warranty.',
        price: '₹1200 - ₹3500',
        isPopular: true
    },
    {
        title: 'Keyboard Replacement',
        categorySlug: 'laptop-repair',
        shortDescription: 'Fix sticky, broken, or unresponsive laptop keys.',
        description: 'We replace broken keyboards for all major models including Dell, HP, Lenovo, and MacBooks. Fast turnaround to keep you typing smoothly.',
        price: '₹800 - ₹2000',
        isPopular: false
    },
    // --- Desktop Repair ---
    {
        title: 'Custom PC Build & Upgrades',
        categorySlug: 'desktop-repair',
        shortDescription: 'Boost performance with RAM, SSD upgrades, or build a custom PC.',
        description: 'Does your computer take 5 minutes to boot? We can upgrade your old HDD to a lightning-fast SSD and add more RAM, extending the life of your desktop by years.',
        price: '₹1000 - ₹5000',
        isPopular: true
    },
    {
        title: 'Virus & Malware Removal',
        categorySlug: 'desktop-repair',
        shortDescription: 'Clean up annoying pop-ups, viruses, and secure your operating system.',
        description: 'Our deep-clean service removes malware, ransomware, and spyware that slows down your desktop, bringing back speed and security to your personal files.',
        price: '₹400',
        isPopular: false
    },
    // --- CCTV ---
    {
        title: 'Home CCTV Maintenance',
        categorySlug: 'cctv-service',
        shortDescription: 'Repair blurry cameras, replace cables, and fix DVR/NVR issues.',
        description: 'Regular maintenance ensures your security system is actually recording when you need it. We fix disconnected cameras, hard drive errors, and network viewing issues.',
        price: '₹300 / Camera',
        isPopular: false
    }
];

const seedNewServices = async () => {
    try {
        await connectDB();
        console.log('Seeding new services...');

        const slugify = require('slugify');

        for (const svcRaw of servicesToAdd) {
            const cat = await Category.findOne({ slug: svcRaw.categorySlug });
            if (!cat) {
                console.log(`[SKIP] Category ${svcRaw.categorySlug} not found.`);
                continue;
            }

            const slug = slugify(svcRaw.title, { lower: true, strict: true });

            // Upsert the service
            const newServiceData = {
                title: svcRaw.title,
                slug,
                category: cat._id,
                shortDescription: svcRaw.shortDescription,
                description: svcRaw.description,
                price: svcRaw.price,
                isPopular: svcRaw.isPopular,
                isActive: true
            };

            await Service.findOneAndUpdate(
                { slug },
                { $set: newServiceData },
                { upsert: true, new: true, runValidators: false } // runValidators false safely bypasses image validation exactly for seeding
            );
            console.log(`✅ Seeded: ${svcRaw.title} -> ${cat.name}`);
        }

        console.log('Finished seeding services!');
        await disconnectDB();
        process.exit(0);
    } catch (e) {
        console.error(e);
        await disconnectDB();
        process.exit(1);
    }
};

seedNewServices();
