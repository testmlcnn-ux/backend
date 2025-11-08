import doctorModel from "../models/doctorModel.js"
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'

// API for doctor login
const loginDoctor = async (req, res) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.json({ success: false, message: 'Email and password are required' })
    }

    // Find doctor by email
    const doctor = await doctorModel.findOne({ email })

    if (!doctor) {
      return res.json({ success: false, message: 'Doctor not found' })
    }

    // Verify password
    const isMatch = await bcrypt.compare(password, doctor.password)

    if (isMatch) {
      // Generate token with doctor ID
      const token = jwt.sign({ id: doctor._id, type: 'doctor' }, process.env.JWT_SECRET)
      res.json({ 
        success: true, 
        token,
        doctor: {
          id: doctor._id,
          name: doctor.name,
          email: doctor.email,
          speciality: doctor.speciality
        }
      })
    } else {
      res.json({ success: false, message: 'Invalid credentials' })
    }

  } catch (error) {
    console.error('Doctor login error:', error)
    res.json({ success: false, message: error.message || 'Login failed' })
  }
}

const changeAvailablity = async (req, res) => {

  try {

    const { docId } = req.body
    const docData = await doctorModel.findById(docId)
    await doctorModel.findByIdAndUpdate(docId, { available: !docData.available })
    res.json({ success: true, message: 'Availablity Changed ' })

  } catch (error) {
    console.log(error)
    res.json({ success: false, message: error.message })
  }

}

const doctorList = async (req, res) => {

  try {

    const doctors = await doctorModel.find({}).select(['-password', '-email'])
    res.json({ success: true, doctors })

  } catch (error) {
    console.log(error)
    res.json({ success: false, message: error.message })
  }

}


export { loginDoctor, changeAvailablity, doctorList }