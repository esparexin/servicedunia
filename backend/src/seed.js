require('dotenv').config();
const Category = require('./models/category.model');
const Service = require('./models/service.model');
const Admin = require('./models/admin.model');
const { ROLES } = require('./constants');
const { connectDB, disconnectDB } = require('./config/db');
const slugify = require('slugify');

const seedData = async () => {
    try {
        const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
        const adminPassword = process.env.ADMIN_PASSWORD || '';
        if (!adminEmail || !adminPassword) {
            throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in environment before running seed.');
        }

        await connectDB();
        console.log('✅ Connected to MongoDB for seeding');

        // 1. Clear existing catalog data (Admin preserved)
        await Category.deleteMany({});
        await Service.deleteMany({});

        let admin = await Admin.findOne({ email: adminEmail });
        if (!admin) {
            // Pass plain password so adminSchema.pre('save') hashes it once.
            admin = await Admin.create({
                email: adminEmail,
                password: adminPassword,
                role: ROLES.SUPER_ADMIN
            });
            console.log('✅ Initial SUPER_ADMIN created');
        }

        // 2. Create Clean Categories
        const categoriesData = [
            { name: 'Laptop Services', slug: 'laptop-services', description: 'Expert repair and maintenance for all laptop brands in Macherla.', icon: '💻' },
            { name: 'Desktop Services', slug: 'desktop-services', description: 'Professional desktop computing solutions and hardware repairs.', icon: '🖥️' },
            { name: 'Security Solutions', slug: 'security-solutions', description: 'High-quality CCTV installation and surveillance setup for your safety.', icon: '📹' }
        ];

        const categories = await Category.insertMany(categoriesData);
        console.log(`✅ Seeded ${categories.length} categories`);

        const laptopCat = categories.find(c => c.slug === 'laptop-services')._id;
        const desktopCat = categories.find(c => c.slug === 'desktop-services')._id;
        const securityCat = categories.find(c => c.slug === 'security-solutions')._id;

        // 3. Create Final Service List (Clean & SEO Optimized)
        const servicesData = [
            {
                title: 'CCTV Installation',
                category: securityCat,
                shortDescription: 'Professional CCTV installation services in Macherla and surrounding Palnadu areas.',
                description: 'We provide professional CCTV installation services in Macherla and surrounding Palnadu areas. Our secure CCTV solutions help protect homes, offices, and shops with high-quality cameras and expert setup. We ensure blind spots are covered and mobile monitoring is configured for your peace of mind.',
                price: '₹2,500 onwards',
                seoTitle: 'CCTV Installation Services in Macherla – Secure & Reliable Setup',
                seoDescription: 'Expert CCTV installation in Macherla, Palnadu. Secure your home or business with our reliable surveillance solutions and professional setup.',
                isPopular: true,
                image: { public_id: 'cctv_serv', secure_url: 'https://images.unsplash.com/photo-1557597774-9d2739f05a76?q=80&w=1000' }
            },
            {
                title: 'Desktop Repair',
                category: desktopCat,
                shortDescription: 'Hardware and software maintenance for desktops in Macherla.',
                description: 'Complete desktop repair solutions including CPU maintenance, power supply replacement, and system speed optimization at our Macherla service center. We handle all major brands and custom builds with genuine replacement parts.',
                price: '₹500 onwards',
                seoTitle: 'Professional Desktop Repair in Macherla | PC Maintenance',
                seoDescription: 'Reliable desktop repair services in Macherla, Palnadu. From hardware upgrades to software fixes, we bring your PC back to life.',
                isPopular: true,
                image: { public_id: 'desktop_serv', secure_url: 'https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?q=80&w=1000' }
            },
            {
                title: 'Laptop Repair',
                category: laptopCat,
                shortDescription: 'Fast and reliable laptop repairs for all brands in Palnadu.',
                description: 'Expert laptop repair in Macherla. Our certified technicians fix hinge issues, body damage, and charging problems for Dell, HP, Lenovo, and MacBook. We offer free diagnosis and transparent pricing for the local community.',
                price: '₹800 onwards',
                seoTitle: 'Laptop Repair in Macherla – Fast & Affordable Services',
                seoDescription: 'Leading laptop repair center in Macherla. Quick turnaround, genuine parts, and expert service for all major laptop brands across Palnadu.',
                isPopular: true,
                image: { public_id: 'laptop_serv', secure_url: 'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?q=80&w=1000' }
            },
            {
                title: 'Screen Replacement',
                category: laptopCat,
                shortDescription: 'Original screen replacement for laptops with warranty.',
                description: 'Broken or flickering laptop screen? Get it replaced at ServiceDunia Macherla. we supply original LED/LCD panels for all laptop models with a 6-month warranty. Same-day service available for popular models.',
                price: '₹2,500',
                seoTitle: 'Laptop Screen Replacement in Macherla | Original Panels',
                seoDescription: 'Get original laptop screen replacement in Macherla. Fixed prices, warranty included, and professional installation by local experts.',
                isPopular: false,
                image: { public_id: 'screen_serv', secure_url: 'https://images.unsplash.com/photo-1597740985671-2a8a3b80502e?q=80&w=1000' }
            },
            {
                title: 'Motherboard Repair',
                category: laptopCat,
                shortDescription: 'Chip-level motherboard repair for dead laptops.',
                description: 'Advanced chip-level motherboard repair in Macherla. We fix dead laptops, short circuits, and liquid damage using state-of-the-art BGA rework stations and diagnostic tools. Why replace when you can repair at half the cost?',
                price: '₹1,500 onwards',
                seoTitle: 'Chip-Level Motherboard Repair in Macherla, Palnadu',
                seoDescription: 'Expert motherboard repair services for laptops and desktops. Highly skilled technicians specialized in chip-level fixing in Macherla.',
                isPopular: false,
                image: { public_id: 'mobo_serv', secure_url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=1000' }
            }
        ];

        for (const s of servicesData) {
            s.slug = slugify(s.title, { lower: true, strict: true });
            s.createdBy = admin._id;
            await Service.create(s);
        }

        console.log(`✅ Seeded ${servicesData.length} services`);
        await disconnectDB();
        process.exit(0);
    } catch (error) {
        console.error('❌ Seeding error:', error);
        await disconnectDB();
        process.exit(1);
    }
};

seedData();
