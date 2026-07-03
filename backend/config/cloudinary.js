import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';
import path from 'path';

const isCloudinaryConfigured = !!(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
} else {
  console.warn('Cloudinary not configured. Uploads will fall back to local storage.');
}

/**
 * Uploads a file buffer to Cloudinary or falls back to local storage.
 * @param {Buffer} fileBuffer 
 * @param {string} folder 
 * @returns {Promise<string>} The uploaded file URL
 */
export const uploadImage = async (fileBuffer, folder = 'blogger', req = null) => {
  if (isCloudinaryConfigured) {
    return new Promise((resolve, reject) => {
      cloudinary.uploader.upload_stream(
        { folder, resource_type: 'auto' },
        (error, result) => {
          if (error) {
            console.error('Cloudinary Upload Error:', error);
            reject(error);
          } else {
            resolve(result.secure_url);
          }
        }
      ).end(fileBuffer);
    });
  } else {
    // Local fallback
    const uploadsDir = path.join(process.cwd(), 'uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}.png`;
    const filePath = path.join(uploadsDir, filename);
    await fs.promises.writeFile(filePath, fileBuffer);
    
    // Construct absolute backend URL
    const baseUrl = req ? `${req.protocol}://${req.get('host')}` : 'http://localhost:5001';
    return `${baseUrl}/uploads/${filename}`;
  }
};
