const cloudinary = require('cloudinary').v2;

/**
 * Configure Cloudinary
 */
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

/**
 * Upload Image from Buffer
 */
const uploadFromBuffer = (buffer, folder = 'servicedunia') => {
  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream({ folder }, (error, result) => {
        if (error) {
          console.error('[ImageUpload] Cloudinary upload failed:', error?.message || 'unknown error');
          const upstreamErr = new Error('Image upload provider is temporarily unavailable. Please try again.');
          upstreamErr.status = 502;
          return reject(upstreamErr);
        }
        return resolve(result);
      })
      .end(buffer);
  });
};

/**
 * Delete Image by Public ID
 */
const deleteImage = async (publicId) => {
    try {
        await cloudinary.uploader.destroy(publicId);
        return true;
    } catch (error) {
        console.error('Cloudinary Delete Error:', error);
        return false;
    }
};

module.exports = {
    uploadFromBuffer,
    deleteImage
};
