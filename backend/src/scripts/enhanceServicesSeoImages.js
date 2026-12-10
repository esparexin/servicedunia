require('dotenv').config();
const mongoose = require('mongoose');

const Service = require('../models/service.model');

const SEO_TITLE_MAX = 70;
const SEO_DESCRIPTION_MAX = 160;

const BASE_KEYWORDS = ['macherla', 'near macherla', 'palnadu', 'servicedunia'];
const DEFAULT_LOCATION = {
    city: 'Macherla',
    state: 'Andhra Pradesh',
    pincode: '522426'
};

const IMAGE_LIBRARY = {
    laptop_screen: 'https://images.unsplash.com/photo-1517336714739-489689fd1ca8?q=80&w=1200&auto=format&fit=crop',
    laptop_keyboard: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?q=80&w=1200&auto=format&fit=crop',
    laptop_battery: 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?q=80&w=1200&auto=format&fit=crop',
    charger: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?q=80&w=1200&auto=format&fit=crop',
    motherboard: 'https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=1200&auto=format&fit=crop',
    fan: 'https://images.unsplash.com/photo-1563770660941-10a63607692e?q=80&w=1200&auto=format&fit=crop',
    laptop_repair: 'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?q=80&w=1200&auto=format&fit=crop',
    desktop_repair: 'https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?q=80&w=1200&auto=format&fit=crop',
    data_recovery: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?q=80&w=1200&auto=format&fit=crop',
    cctv_installation: 'https://images.unsplash.com/photo-1557597774-9d2739f05a76?q=80&w=1200&auto=format&fit=crop',
    cctv_maintenance: 'https://images.unsplash.com/photo-1591559571155-cf3b3c5c2b47?q=80&w=1200&auto=format&fit=crop',
    software_service: 'https://images.unsplash.com/photo-1515879218367-8466d910aaa4?q=80&w=1200&auto=format&fit=crop',
    custom_pc: 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?q=80&w=1200&auto=format&fit=crop',
    generic_service: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?q=80&w=1200&auto=format&fit=crop'
};

const trim = (value) => (typeof value === 'string' ? value.trim() : '');

const toSlugKeyword = (value) =>
    trim(value)
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

const shorten = (value, max) => trim(value).slice(0, max);

const uniqueKeywords = (list) => [...new Set(list.map((item) => trim(item).toLowerCase()).filter(Boolean))];

const normalizeTitleForSeo = (title) => {
    const cleanTitle = trim(title);
    if (!cleanTitle) return 'Service in Macherla | ServiceDunia';
    if (/macherla/i.test(cleanTitle)) return `${cleanTitle} | ServiceDunia`;
    return `${cleanTitle} in Macherla | ServiceDunia`;
};

const buildMetaDescription = (service) => {
    const fallback = `${service.title} service in Macherla and near Macherla areas with quick support and transparent pricing.`;
    const source = trim(service.shortDescription) || trim(service.description) || fallback;
    const localized = source.toLowerCase().includes('macherla')
        ? source
        : `${source.replace(/\.$/, '')} in Macherla and near Macherla.`;
    return shorten(localized, SEO_DESCRIPTION_MAX);
};

const pickImageUrl = (service, categorySlug) => {
    const title = trim(service.title).toLowerCase();
    const category = trim(categorySlug).toLowerCase();

    if (title.includes('screen') || title.includes('display') || title.includes('panel')) return IMAGE_LIBRARY.laptop_screen;
    if (title.includes('keyboard') || title.includes('touchpad')) return IMAGE_LIBRARY.laptop_keyboard;
    if (title.includes('battery')) return IMAGE_LIBRARY.laptop_battery;
    if (title.includes('charger') || title.includes('power jack') || title.includes('charging')) return IMAGE_LIBRARY.charger;
    if (title.includes('motherboard') || title.includes('chip-level') || title.includes('chip level') || title.includes('bios')) return IMAGE_LIBRARY.motherboard;
    if (title.includes('fan') || title.includes('overheating')) return IMAGE_LIBRARY.fan;
    if (title.includes('data recovery') || title.includes('hard disk') || title.includes('ssd') || title.includes('flash')) return IMAGE_LIBRARY.data_recovery;
    if (title.includes('cctv') && (title.includes('install') || title.includes('camera setup'))) return IMAGE_LIBRARY.cctv_installation;
    if (title.includes('cctv') || title.includes('dvr') || title.includes('nvr')) return IMAGE_LIBRARY.cctv_maintenance;
    if (title.includes('virus') || title.includes('malware') || title.includes('software')) return IMAGE_LIBRARY.software_service;
    if (title.includes('custom pc') || title.includes('upgrade')) return IMAGE_LIBRARY.custom_pc;

    if (category.includes('laptop')) return IMAGE_LIBRARY.laptop_repair;
    if (category.includes('desktop')) return IMAGE_LIBRARY.desktop_repair;
    if (category.includes('cctv')) return IMAGE_LIBRARY.cctv_installation;
    if (category.includes('data')) return IMAGE_LIBRARY.data_recovery;
    return IMAGE_LIBRARY.generic_service;
};

const buildSeoPayload = (service, categorySlug, imageUrl) => {
    const title = shorten(normalizeTitleForSeo(service.title), SEO_TITLE_MAX);
    const description = buildMetaDescription(service);
    const canonicalUrl = categorySlug
        ? `/services/${categorySlug}/${service.slug}`
        : `/services/${service.slug}`;

    const normalizedTitleKeyword = toSlugKeyword(service.title).replace(/\bmacherla\b/g, '').replace(/\s+/g, ' ').trim();
    const primaryKeyword = normalizedTitleKeyword || toSlugKeyword(service.title);

    const titleKeywords = primaryKeyword
        .split(' ')
        .filter((word) => word.length >= 3);

    const categoryKeywords = toSlugKeyword(categorySlug).split(' ').filter((word) => word.length >= 3);

    const keywords = uniqueKeywords([
        ...BASE_KEYWORDS,
        ...titleKeywords,
        ...categoryKeywords,
        `${primaryKeyword} macherla`,
        `${primaryKeyword} near macherla`,
        `${primaryKeyword} palnadu`
    ]).slice(0, 18);

    return {
        seoTitle: title,
        seoDescription: description,
        seo: {
            metaTitle: title,
            metaDescription: description,
            keywords,
            canonicalUrl,
            ogTitle: title,
            ogDescription: description,
            ogImage: imageUrl
        }
    };
};

const run = async () => {
    if (!process.env.MONGODB_URI) {
        throw new Error('MONGODB_URI is missing. Add it to backend/.env before running this script.');
    }

    await mongoose.connect(process.env.MONGODB_URI, { dbName: 'servicedunia' });

    const services = await Service.find().populate('category', 'slug').lean(false);
    let updated = 0;

    for (const service of services) {
        const categorySlug = typeof service.category === 'object' && service.category ? service.category.slug : '';
        const imageUrl = pickImageUrl(service, categorySlug);
        const publicId = `servicedunia/services/${service.slug}`;
        const seoPayload = buildSeoPayload(service, categorySlug, imageUrl);

        if (!service.location) service.location = {};
        if (!service.location.city) service.location.city = DEFAULT_LOCATION.city;
        if (!service.location.state) service.location.state = DEFAULT_LOCATION.state;
        if (!service.location.pincode) service.location.pincode = DEFAULT_LOCATION.pincode;

        service.image = {
            public_id: publicId,
            secure_url: imageUrl
        };

        service.seoTitle = seoPayload.seoTitle;
        service.seoDescription = seoPayload.seoDescription;
        service.seo = seoPayload.seo;

        await service.save();
        updated += 1;
    }

    console.log('Service SEO+Image enhancement complete');
    console.log({ scanned: services.length, updated });
};

if (require.main === module) {
    run()
        .catch((error) => {
            console.error('Enhancement failed:', error.message);
            process.exitCode = 1;
        })
        .finally(async () => {
            await mongoose.disconnect();
        });
}

module.exports = { run };
