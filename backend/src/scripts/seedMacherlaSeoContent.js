require('dotenv').config();
const mongoose = require('mongoose');
const slugify = require('slugify');

const Category = require('../models/category.model');
const Service = require('../models/service.model');
const Blog = require('../models/blog.model');
const Admin = require('../models/admin.model');

const LOCATION = {
    city: 'Macherla',
    state: 'Andhra Pradesh',
    pincode: '522426'
};

const NEARBY_AREAS_TEXT = 'near Macherla, Palnadu, Rentachintala, Durgi, Gurazala';
const KEYWORDS_BASE = ['macherla', 'near macherla', 'palnadu', 'servicedunia'];

const uniqueKeywords = (keywords) => [...new Set(keywords.map((k) => k.trim().toLowerCase()).filter(Boolean))];

const buildSeo = ({ title, description, canonicalUrl, keywords, ogImage }) => ({
    metaTitle: title.slice(0, 70),
    metaDescription: description.slice(0, 160),
    keywords: uniqueKeywords([...KEYWORDS_BASE, ...keywords]),
    canonicalUrl,
    ogTitle: title.slice(0, 70),
    ogDescription: description.slice(0, 160),
    ogImage: ogImage || ''
});

const categoriesSeed = [
    {
        name: 'Laptop Repair',
        slug: 'laptop-repair',
        description: `Laptop repair services in Macherla and ${NEARBY_AREAS_TEXT}.`,
        icon: '💻'
    },
    {
        name: 'Desktop Repair',
        slug: 'desktop-repair',
        description: `Desktop and PC repair services in Macherla and ${NEARBY_AREAS_TEXT}.`,
        icon: '🖥️'
    },
    {
        name: 'CCTV Service',
        slug: 'cctv-service',
        description: `CCTV installation and maintenance in Macherla and ${NEARBY_AREAS_TEXT}.`,
        icon: '📹'
    },
    {
        name: 'Data Recovery',
        slug: 'data-recovery',
        description: `Data recovery service in Macherla and ${NEARBY_AREAS_TEXT}.`,
        icon: '💾'
    }
];

const servicesSeed = [
    {
        title: 'Laptop Repair at Home in Macherla',
        categorySlug: 'laptop-repair',
        shortDescription: `Fast laptop diagnostics and repair support in Macherla and ${NEARBY_AREAS_TEXT}.`,
        description: `ServiceDunia provides doorstep and workshop laptop repair services for students, shops, offices, and home users in Macherla. We handle no-display issues, overheating, charging failures, keyboard faults, and software corruption. Every job starts with a practical diagnosis and clear cost explanation, then repair is done using quality-tested parts. Our team covers Macherla and nearby Palnadu areas so customers can get local support without long travel delays.`,
        price: 'Rs 499 onwards',
        isPopular: true,
        keywords: ['laptop repair macherla', 'laptop service near macherla', 'same day laptop repair'],
        faqItems: [
            { question: 'Do you provide doorstep pickup near Macherla?', answer: 'Yes, pickup and drop is available in Macherla and nearby service zones based on technician schedule.' },
            { question: 'Is diagnosis chargeable?', answer: 'Basic diagnosis is free when repair is approved. Complex board-level checks may include a small inspection fee.' }
        ]
    },
    {
        title: 'Laptop Screen Replacement in Macherla',
        categorySlug: 'laptop-repair',
        shortDescription: `Original and compatible laptop screen replacement in Macherla and ${NEARBY_AREAS_TEXT}.`,
        description: `If your laptop display is cracked, flickering, dim, or showing lines, ServiceDunia can replace the panel with matching specification screens. We verify size, connector type, refresh compatibility, and brightness profile before installation. Installation includes hinge alignment and display cable safety check to avoid repeat failures. Customers in Macherla and nearby areas receive clear pricing and warranty support on replaced panels.`,
        price: 'Rs 2499 onwards',
        isPopular: true,
        keywords: ['laptop screen replacement macherla', 'display repair near macherla', 'laptop panel replacement'],
        faqItems: [
            { question: 'How long does screen replacement take?', answer: 'Most replacements are completed the same day when panel stock is available.' },
            { question: 'Do you provide warranty on screen replacement?', answer: 'Yes, replacement panels are covered with limited service warranty terms.' }
        ]
    },
    {
        title: 'Chip-Level Motherboard Repair Near Macherla',
        categorySlug: 'laptop-repair',
        shortDescription: `Advanced chip-level motherboard diagnostics and repair for laptops in Macherla and nearby towns.`,
        description: `For laptops that do not power on, auto-shut down, or fail charging after adapter confirmation, motherboard-level repair is often required. Our process includes power rail testing, short detection, BIOS checks, and component-level replacement where feasible. This service reduces replacement cost compared to full motherboard change in many cases. We support users in Macherla and nearby Palnadu locations with transparent feasibility advice before repair approval.`,
        price: 'Rs 1499 onwards',
        isPopular: false,
        keywords: ['chip level repair macherla', 'motherboard repair near macherla', 'laptop not powering on fix'],
        faqItems: [
            { question: 'Can all motherboards be repaired?', answer: 'Not all boards are repairable, but many short-circuit and charging faults can be fixed after diagnosis.' },
            { question: 'Will my data be safe during repair?', answer: 'Storage is handled carefully. If data risk exists, we advise backup before board work.' }
        ]
    },
    {
        title: 'Desktop Repair and Upgrade in Macherla',
        categorySlug: 'desktop-repair',
        shortDescription: `Desktop hardware repair, SSD upgrade, RAM upgrade, and OS optimization in Macherla and nearby areas.`,
        description: `ServiceDunia handles desktop boot failure, no-display, random restart, overheating, and slow performance issues for home and office users. We provide practical upgrade recommendations such as SSD migration and RAM expansion to improve speed and reliability. Each repair includes thermal cleaning and health checks for long-term performance. Desktop service is available in Macherla and nearby locations based on visit schedule.`,
        price: 'Rs 599 onwards',
        isPopular: true,
        keywords: ['desktop repair macherla', 'pc upgrade near macherla', 'ssd upgrade macherla'],
        faqItems: [
            { question: 'Do you service assembled PCs?', answer: 'Yes, both branded and assembled desktops are supported.' },
            { question: 'Can you speed up old desktops?', answer: 'Yes, SSD and RAM upgrades usually provide major speed improvement.' }
        ]
    },
    {
        title: 'CCTV Installation for Home and Shop in Macherla',
        categorySlug: 'cctv-service',
        shortDescription: `Complete CCTV camera planning, installation, app setup, and testing in Macherla and near Macherla.`,
        description: `We install CCTV systems for houses, apartments, shops, schools, and small offices with camera planning based on entry points and blind spots. Installation includes wiring quality checks, DVR/NVR configuration, mobile app access, playback testing, and user guidance. We focus on practical visibility and stable recording instead of over-selling camera count. Service coverage includes Macherla and nearby Palnadu areas with post-installation support options.`,
        price: 'Rs 2999 onwards',
        isPopular: true,
        keywords: ['cctv installation macherla', 'camera setup near macherla', 'shop cctv service macherla'],
        faqItems: [
            { question: 'Do you provide mobile view setup?', answer: 'Yes, remote viewing setup is included for compatible DVR/NVR devices.' },
            { question: 'Do you offer maintenance after installation?', answer: 'Yes, periodic maintenance and troubleshooting support are available.' }
        ]
    },
    {
        title: 'CCTV DVR and NVR Repair in Macherla',
        categorySlug: 'cctv-service',
        shortDescription: `DVR/NVR troubleshooting, recording failure fix, and camera feed issue resolution in Macherla and nearby areas.`,
        description: `If your CCTV system shows no recording, hard-disk failure alerts, missing channels, or remote view errors, we provide practical DVR and NVR repair support. We test storage health, camera link stability, firmware settings, and power conditions before suggesting replacement. The goal is to restore reliable monitoring quickly for home and business users. This service is available for Macherla and near-Macherla service zones.`,
        price: 'Rs 799 onwards',
        isPopular: false,
        keywords: ['dvr repair macherla', 'nvr service near macherla', 'cctv recording issue fix'],
        faqItems: [
            { question: 'Can old CCTV systems be repaired?', answer: 'Yes, many old setups can be restored if hardware is still serviceable.' },
            { question: 'Do you also replace CCTV hard disks?', answer: 'Yes, surveillance-grade storage replacement is available when needed.' }
        ]
    },
    {
        title: 'Data Recovery Service in Macherla',
        categorySlug: 'data-recovery',
        shortDescription: `Recovery of deleted files and inaccessible data from laptops, desktops, and storage drives in Macherla.`,
        description: `When critical files are lost due to accidental deletion, partition damage, system crash, or disk failure, ServiceDunia provides focused data recovery support. We first evaluate recoverability and then run a safe extraction process to maximize successful recovery. We support HDD, SSD, and selected USB storage scenarios with careful handling. Service is available in Macherla and nearby areas for personal and business users.`,
        price: 'Rs 999 onwards',
        isPopular: false,
        keywords: ['data recovery macherla', 'file recovery near macherla', 'hard disk recovery macherla'],
        faqItems: [
            { question: 'Is full data recovery always guaranteed?', answer: 'Recovery percentage depends on drive condition and damage level.' },
            { question: 'Will my files remain private?', answer: 'Yes, recovery tasks are handled with strict confidentiality.' }
        ]
    }
];

const blogsSeed = [
    {
        title: 'Laptop Repair Cost in Macherla: Practical Price Guide',
        excerpt: 'A realistic local price guide for common laptop repair cases in Macherla and nearby areas.',
        content: `Laptop repair cost depends on fault type, part quality, and technician workflow. In Macherla, basic software cleanup or OS reinstall is usually low-cost, while display and motherboard repairs vary by model and part availability. Before approving a repair, ask for diagnosis notes, expected timeline, and warranty terms. 

For users near Macherla, the biggest cost saver is accurate first-level diagnosis. Charging problems, battery drain, and heating issues often overlap. Replacing the wrong part first increases overall cost. A structured diagnosis helps identify root cause and avoids repeat visits.

If your laptop is old but otherwise useful, upgrades like SSD and RAM can deliver better value than buying a new device. For students and small businesses in Palnadu, this is usually the most cost-effective route. 

Choose service providers who explain work clearly, provide before-and-after status, and give realistic delivery timelines. The right service partner in Macherla should focus on outcome, not just part replacement.`,
        keywords: ['laptop repair cost macherla', 'repair price near macherla', 'laptop service palnadu']
    },
    {
        title: 'How to Choose CCTV Setup for Home in Macherla',
        excerpt: 'Simple decision framework for selecting cameras, storage, and placement for homes near Macherla.',
        content: `A good CCTV setup is not about maximum cameras, it is about correct coverage. Start with entry points, parking, staircase, and cash handling zones. In Macherla homes, users often ignore side lanes and rear access points that create blind spots.

Choose camera resolution based on distance. For short indoor corridors, standard options may work; for outdoor gates and road-facing areas, clearer night performance matters more. Stable wiring and power backup are equally important for continuous recording.

For families near Macherla, mobile monitoring is now essential. During installation, insist on app setup, playback demo, and user training. Also check recording retention days based on your storage disk size.

A professional installation includes placement planning, clean cable route, proper weatherproofing, and post-install testing. This gives better long-term reliability than low-cost rushed setups.`,
        keywords: ['cctv setup macherla', 'home camera installation near macherla', 'cctv planning palnadu']
    },
    {
        title: '5 Signs Your Laptop Needs Motherboard Repair Near Macherla',
        excerpt: 'Early warning signs that indicate board-level issues and when to seek chip-level diagnosis.',
        content: `Laptop motherboard problems usually start with small symptoms. If your device powers off randomly, fails to charge with multiple adapters, or stays dead even after battery check, board-level diagnosis may be needed.

Another common sign is intermittent boot: sometimes the laptop starts, sometimes not. Users often assume RAM or SSD failure, but power-rail instability can also cause this behavior. Burning smell, visible corrosion, or liquid exposure further increases motherboard risk.

In Macherla and nearby towns, many users continue using unstable devices until complete failure. Early diagnosis improves repair success and lowers cost. Once secondary damage spreads, repair complexity increases.

Choose a technician who performs measurable tests instead of trial-and-error part replacement. Good chip-level repair support includes fault explanation, feasibility estimate, and realistic timeline before approval.`,
        keywords: ['motherboard repair macherla', 'chip level service near macherla', 'laptop not turning on macherla']
    },
    {
        title: 'Desktop Maintenance Checklist for Offices in Macherla',
        excerpt: 'A practical maintenance checklist to reduce downtime for office PCs near Macherla.',
        content: `Office desktops fail most often because of heat, dust, storage wear, and delayed preventive service. Start with a quarterly cleaning schedule, thermal check, and software health review. This small routine prevents most sudden downtime.

For offices in Macherla, power quality can affect system stability. Use surge protection and monitor restart logs if systems crash frequently. Check fan speed behavior and thermal throttling to catch hidden cooling issues.

Storage planning is another key area. If primary drives run near full capacity, system speed drops and update failures increase. Move to SSD for OS and keep routine backups for critical files.

A reliable desktop support process near Macherla should include health report, risk list, and upgrade recommendations. Preventive maintenance is always cheaper than emergency recovery.`,
        keywords: ['desktop maintenance macherla', 'office pc service near macherla', 'desktop support palnadu']
    },
    {
        title: 'Laptop Battery Draining Fast? Fix Guide for Macherla Users',
        excerpt: 'How to diagnose battery drain issues and decide between optimization and replacement.',
        content: `Fast battery drain is usually caused by a combination of battery age, background apps, thermal load, and charging behavior. In many cases, users replace battery too early without checking software and thermal conditions first.

Start with battery health check, startup app cleanup, and power profile optimization. If runtime is still poor, test with controlled usage instead of mixed workload assumptions. This gives a realistic view of battery condition.

For users in Macherla and nearby areas, genuine battery compatibility matters. Low-grade replacements often show unstable backup and early swelling risk. Always verify model code and warranty coverage.

When replacement is required, request calibration and charging-cycle guidance after installation. Proper usage extends lifespan and reduces repeat battery issues.`,
        keywords: ['laptop battery replacement macherla', 'battery backup issue near macherla', 'laptop battery service palnadu']
    }
];

const upsertCategory = async (categoryInput) => {
    const seoTitle = `${categoryInput.name} in Macherla`;
    const seoDescription = categoryInput.description;

    return Category.findOneAndUpdate(
        { slug: categoryInput.slug },
        {
            name: categoryInput.name,
            slug: categoryInput.slug,
            description: categoryInput.description,
            icon: categoryInput.icon,
            isActive: true,
            seo: buildSeo({
                title: seoTitle,
                description: seoDescription,
                canonicalUrl: `/services/${categoryInput.slug}`,
                keywords: [categoryInput.name, `${categoryInput.name} near macherla`, 'local service']
            })
        },
        { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    );
};

const upsertService = async (serviceInput, categoryId, adminId) => {
    const slug = slugify(serviceInput.title, { lower: true, strict: true });
    const canonicalUrl = `/services/${serviceInput.categorySlug}/${slug}`;
    const seoTitle = `${serviceInput.title} | ServiceDunia`;
    const seoDescription = serviceInput.shortDescription;

    const payload = {
        title: serviceInput.title,
        slug,
        category: categoryId,
        shortDescription: serviceInput.shortDescription,
        description: serviceInput.description,
        price: serviceInput.price,
        isPopular: serviceInput.isPopular,
        isActive: true,
        createdBy: adminId || undefined,
        location: { ...LOCATION },
        faqItems: serviceInput.faqItems,
        reviewSummary: { ratingValue: 4.8, reviewCount: 25 },
        seoTitle,
        seoDescription,
        seo: buildSeo({
            title: seoTitle,
            description: seoDescription,
            canonicalUrl,
            keywords: serviceInput.keywords
        })
    };

    const existing = await Service.findOne({ slug });
    if (existing) {
        Object.assign(existing, payload);
        await existing.save();
        return { action: 'updated', slug };
    }

    await Service.create(payload);
    return { action: 'created', slug };
};

const upsertBlog = async (blogInput) => {
    const slug = slugify(blogInput.title, { lower: true, strict: true });
    const seoTitle = `${blogInput.title} | ServiceDunia Macherla`;
    const seoDescription = blogInput.excerpt;
    const payload = {
        title: blogInput.title,
        slug,
        excerpt: blogInput.excerpt,
        content: blogInput.content,
        isPublished: true,
        author: 'ServiceDunia Team',
        seoTitle,
        seoDescription,
        faqItems: [],
        reviewSummary: undefined,
        seo: buildSeo({
            title: seoTitle,
            description: seoDescription,
            canonicalUrl: `/blog/${slug}`,
            keywords: blogInput.keywords
        })
    };

    const existing = await Blog.findOne({ slug });
    if (existing) {
        Object.assign(existing, payload);
        await existing.save();
        return { action: 'updated', slug };
    }

    await Blog.create(payload);
    return { action: 'created', slug };
};

const run = async () => {
    if (!process.env.MONGODB_URI) {
        throw new Error('MONGODB_URI is missing. Add it to backend/.env before running this script.');
    }

    await mongoose.connect(process.env.MONGODB_URI, { dbName: 'servicedunia' });
    console.log('Connected to MongoDB');

    const defaultAdmin = await Admin.findOne({}).select('_id').lean();
    const adminId = defaultAdmin ? defaultAdmin._id : null;

    const categoryMap = new Map();
    for (const categoryInput of categoriesSeed) {
        const category = await upsertCategory(categoryInput);
        categoryMap.set(categoryInput.slug, category._id);
    }

    let createdServices = 0;
    let updatedServices = 0;
    for (const serviceInput of servicesSeed) {
        const categoryId = categoryMap.get(serviceInput.categorySlug);
        if (!categoryId) throw new Error(`Missing category for ${serviceInput.title}`);
        const result = await upsertService(serviceInput, categoryId, adminId);
        if (result.action === 'created') createdServices += 1;
        if (result.action === 'updated') updatedServices += 1;
    }

    let createdBlogs = 0;
    let updatedBlogs = 0;
    for (const blogInput of blogsSeed) {
        const result = await upsertBlog(blogInput);
        if (result.action === 'created') createdBlogs += 1;
        if (result.action === 'updated') updatedBlogs += 1;
    }

    console.log('Macherla SEO seed complete');
    console.log({ categories: categoriesSeed.length, createdServices, updatedServices, createdBlogs, updatedBlogs });
};

if (require.main === module) {
    run()
        .catch((error) => {
            console.error('Seed failed:', error.message);
            process.exitCode = 1;
        })
        .finally(async () => {
            await mongoose.disconnect();
        });
}

module.exports = { run };
