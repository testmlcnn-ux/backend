import {v2 as cloudinary} from 'cloudinary'

const connectCloudinary = async () => {
  // Only configure Cloudinary if credentials are provided
  if (process.env.CLOUDINARY_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_SECRET_KEY) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_SECRET_KEY
    })
    console.log('✅ Cloudinary configured successfully')
  } else {
    console.warn('⚠️ Cloudinary credentials not found. Image uploads will not work.')
  }
}

export default connectCloudinary