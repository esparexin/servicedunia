/**
 * Global System Constants
 */

const ROLES = {
    SUPER_ADMIN: 'SUPER_ADMIN',
    ADMIN: 'ADMIN'
};

const BOOKING_STATUS = {
    PENDING: 'pending',
    ASSIGNED: 'assigned',
    CONTACTED: 'contacted',
    IN_PROGRESS: 'in_progress',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled'
};

const SOURCES = {
    WEBSITE: 'website'
};

module.exports = {
    ROLES,
    BOOKING_STATUS,
    SOURCES
};
