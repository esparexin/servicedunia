module.exports = {
    siteUrl: process.env.SITE_URL || 'https://servicedunia.com',
    generateRobotsTxt: true,
    exclude: ['/admin', '/admin/*'], // Exclude admin routes from sitemap
    robotsTxtOptions: {
        policies: [
            {
                userAgent: '*',
                allow: '/',
                disallow: ['/admin', '/api/admin'],
            },
        ]
    }
}
