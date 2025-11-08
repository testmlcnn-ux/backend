import jwt from 'jsonwebtoken'
import doctorModel from '../models/doctorModel.js'

// doctor authentication middleware
const authDoctor = async (req, res, next) => {

  try {

    const { dtoken } = req.headers
    if (!dtoken) {
      return res.json({ success: false, message: 'Not Authorized. Please login again.' })
    }

    const token_decode = jwt.verify(dtoken, process.env.JWT_SECRET)
    
    // Check if token is for a doctor
    if (token_decode.type !== 'doctor') {
      return res.json({ success: false, message: 'Invalid token type' })
    }

    // Verify doctor exists
    const doctor = await doctorModel.findById(token_decode.id)
    if (!doctor) {
      return res.json({ success: false, message: 'Doctor not found' })
    }

    req.doctorId = token_decode.id
    next()

  } catch (error) {
    console.error('Doctor auth error:', error)
    res.json({ success: false, message: 'Invalid or expired token. Please login again.' })
  }

}

export default authDoctor








