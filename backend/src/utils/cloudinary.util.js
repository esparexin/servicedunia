const cloudinary = require('cloudinary').v2;

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

const uploadImage = async (filePath, folder) => {
    try {
        const result = await cloudinary.uploader.upload(filePath, { folder });
        return {
            secureUrl: result.secure_url,
            publicId: result.public_id
        };
    } catch (error) {
        throw new Error('Image upload failed');
    }
};

const deleteImage = async (publicId) => {
    try {
        await cloudinary.uploader.destroy(publicId);
    } catch (error) {
        console.error(`Failed to delete image: ${publicId}`);
    }
};

module.exports = {
    uploadImage,
    deleteImage,
    cloudinary
};
