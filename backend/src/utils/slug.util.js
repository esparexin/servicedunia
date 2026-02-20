const slugify = require('slugify');

/**
 * Auto-generates a unique, lowercase, hyphen-separated slug.
 * Will be checked by the service against DB for uniqueness.
 */
const generateSlug = (text) => {
    return slugify(text, {
        lower: true,
        strict: true,
        replacement: '-'
    });
};

module.exports = {
    generateSlug
};
