/**
 * Global Success Response Factory
 */
const sendSuccess = (res, data, status = 200, path = '') => {
    return res.status(status).json({
        success: true,
        data,
        path: path || res.req?.originalUrl || '',
        status
    });
};

/**
 * Global Error Response Factory
 */
const sendError = (res, message, status = 400, path = '') => {
    return res.status(status).json({
        success: false,
        error: message,
        path: path || res.req?.originalUrl || '',
        status
    });
};

module.exports = {
    sendSuccess,
    sendError
};
