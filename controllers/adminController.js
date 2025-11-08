import validator from "validator"
import bcrypt from 'bcrypt'
import { v2 as cloudinary } from 'cloudinary'
import doctorModel from "../models/doctorModel.js"
import jwt from 'jsonwebtoken'
import appointmentModel from "../models/appointmentModel.js"
import userModel from "../models/userModel.js"

// API for adding doctor
const addDoctor = async (req, res) => {

  try {

    const { name, email, password, speciality, degree, experience, about, fees, address } = req.body
    const imageFile = req.file

    console.log('Add doctor request received:', { name, email, speciality, hasImage: !!imageFile })

    // checking for all data to add doctor
    if (!name || !email || !password || !speciality || !degree || !experience || !about || !fees || !address) {
      console.log('Missing fields:', { name: !!name, email: !!email, password: !!password, speciality: !!speciality, degree: !!degree, experience: !!experience, about: !!about, fees: !!fees, address: !!address })
      return res.json({ success: false, message: 'Missing Details. Please fill all fields.' })
    }

    if (!imageFile) {
      return res.json({ success: false, message: 'Doctor image is required' })
    }

    // validating email format
    if (!validator.isEmail(email)) {
      return res.json({ success: false, message: 'Please enter a valid email address' })
    }

    // Check if doctor with this email already exists
    const existingDoctor = await doctorModel.findOne({ email })
    if (existingDoctor) {
      return res.json({ success: false, message: 'Doctor with this email already exists' })
    }

    // validating strong password
    if (password.length < 8) {
      return res.json({ success: false, message: 'Password must be at least 8 characters' })
    }

    // hashing doctor password
    const salt = await bcrypt.genSalt(10)
    const hashedPassword = await bcrypt.hash(password, salt)

    // upload image to cloudinary or use default
    let imageUrl
    const cloudinaryConfigured = process.env.CLOUDINARY_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_SECRET_KEY
    
    if (cloudinaryConfigured) {
      try {
        const imageUpload = await cloudinary.uploader.upload(imageFile.path, { resource_type: 'image' })
        imageUrl = imageUpload.secure_url
        console.log('Image uploaded to Cloudinary successfully:', imageUrl)
      } catch (cloudinaryError) {
        console.error('Cloudinary upload error:', cloudinaryError)
        // Fallback to default image if Cloudinary fails
        imageUrl = 'https://via.placeholder.com/400x400?text=Doctor+Image'
        console.warn('Using placeholder image due to Cloudinary error')
      }
    } else {
      // Use a default placeholder image if Cloudinary is not configured
      console.warn('Cloudinary not configured - using placeholder image')
      imageUrl = 'https://via.placeholder.com/400x400?text=Doctor+Image'
      
      // Alternative: You can also use a base64 encoded default image
      // For now, using placeholder.com which is free and works without setup
    }

    // Parse address
    let parsedAddress
    try {
      parsedAddress = typeof address === 'string' ? JSON.parse(address) : address
    } catch (parseError) {
      console.error('Address parse error:', parseError)
      return res.json({ success: false, message: 'Invalid address format' })
    }

    const doctorData = {
      name, 
      email, 
      image: imageUrl, 
      password: hashedPassword, 
      speciality,
      degree, 
      experience, 
      about, 
      fees: Number(fees), 
      address: parsedAddress, 
      date: Date.now()
    }

    const newDoctor = new doctorModel(doctorData)
    await newDoctor.save()

    console.log('Doctor added successfully:', newDoctor._id)

    res.json({ success: true, message: 'Doctor added successfully!' })

  } catch (error) {
    console.error('Add doctor error:', error)
    
    // Handle duplicate email error
    if (error.code === 11000 || error.message.includes('duplicate')) {
      return res.json({ success: false, message: 'Doctor with this email already exists' })
    }
    
    res.json({ success: false, message: error.message || 'Failed to add doctor. Please try again.' })
  }

}

// API for admin Login
const loginAdmin = async (req, res) => {
  try {

    const { email, password } = req.body

    if (!email || !password) {
      return res.json({ success: false, message: 'Email and password are required' })
    }

    // Check if admin credentials are configured
    if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
      console.error('Admin credentials not configured in environment variables')
      return res.json({ success: false, message: 'Server configuration error. Please contact administrator.' })
    }

    // Check if JWT_SECRET is configured
    if (!process.env.JWT_SECRET) {
      console.error('JWT_SECRET is not configured in environment variables')
      return res.json({ success: false, message: 'Server configuration error. Please contact administrator.' })
    }

    if (email === process.env.ADMIN_EMAIL && password === process.env.ADMIN_PASSWORD) {
      const token = jwt.sign(email + password, process.env.JWT_SECRET)
      res.json({ success: true, token, message: 'Login successful' })
    } else {
      res.json({ success: false, message: 'Invalid credentials' })
    }

  } catch (error) {
    console.error('Admin login error:', error)
    res.json({ success: false, message: error.message || 'Login failed' })
  }
}

// API to get all doctors list for admin panel
const allDoctors = async (req, res) => {

  try {

    const doctors = await doctorModel.find({}).select('-password')
    res.json({ success: true, doctors })

  } catch (error) {
    console.log(error)
    res.json({ success: false, message: error.message })
  }

}

// API to get all appointments list
const appointmentsAdmin = async (req, res) => {

  try {

    const appointments = await appointmentModel.find({})
    res.json({ success: true, appointments })

  } catch (error) {
    console.log(error)
    res.json({ success: false, message: error.message })
  }

}

// API for appointment cancellation
const appointmentCancel = async (req, res) => {

  try {

    const { appointmentId } = req.body
    const appointmentData = await appointmentModel.findById(appointmentId)

    await appointmentModel.findByIdAndUpdate(appointmentId, { cancelled: true })

    // releasing doctor slot
    const { docId, slotDate, slotTime } = appointmentData
    const doctorData = await doctorModel.findById(docId)
    let slots_booked = doctorData.slots_booked

    slots_booked[slotDate] = slots_booked[slotDate].filter(e => e !== slotTime)

    await doctorModel.findByIdAndUpdate(docId, { slots_booked })

    res.json({ success: true, message: 'Appointment Cancelled' })

  } catch (error) {
    console.log(error)
    res.json({ success: false, message: error.message })
  }

}

// API to get dashboard data for admin panel
const adminDashboard = async (req, res) => {

  try {

    const doctors = await doctorModel.find({})
    const users = await userModel.find({})
    const appointments = await appointmentModel.find({})

    const dashData = {
      doctors: doctors.length,
      appointments: appointments.length,
      patients: users.length,
      lastestAppointments: appointments.reverse().slice(0, 5)
    }

    res.json({ success: true, dashData })

  } catch (error) {
    console.log(error)
    res.json({ success: false, message: error.message})
  }

}
      
export { addDoctor, loginAdmin, allDoctors, appointmentsAdmin, appointmentCancel, adminDashboard }