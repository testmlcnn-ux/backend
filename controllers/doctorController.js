import doctorModel from "../models/doctorModel.js"
import appointmentModel from "../models/appointmentModel.js"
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

// API to get appointments for a specific doctor
const getDoctorAppointments = async (req, res) => {
  try {
    const { doctorId } = req // Set by authDoctor middleware
    
    const appointments = await appointmentModel.find({ docId: doctorId })
      .sort({ date: -1 }) // Sort by date, newest first
    
    res.json({ success: true, appointments })
  } catch (error) {
    console.error('Error fetching doctor appointments:', error)
    res.json({ success: false, message: error.message })
  }
}

// API to get doctor dashboard data
const getDoctorDashboard = async (req, res) => {
  try {
    const { doctorId } = req // Set by authDoctor middleware
    
    // Get doctor's appointments
    const allAppointments = await appointmentModel.find({ docId: doctorId })
    const totalAppointments = allAppointments.length
    
    // Calculate today's appointments (slotDate format: "DD_MM_YYYY")
    const today = new Date()
    const todayFormatted = `${today.getDate()}_${today.getMonth() + 1}_${today.getFullYear()}`
    const todayAppointments = allAppointments.filter(apt => {
      return apt.slotDate === todayFormatted && !apt.cancelled
    }).length
    
    // Get upcoming (not cancelled, not completed, future or today)
    const upcomingAppointments = allAppointments.filter(apt => {
      return !apt.cancelled && !apt.isCompleted
    }).length
    
    const completedAppointments = allAppointments.filter(apt => apt.isCompleted).length
    const cancelledAppointments = allAppointments.filter(apt => apt.cancelled).length
    
    // Get latest appointments
    const latestAppointments = allAppointments
      .sort((a, b) => b.date - a.date)
      .slice(0, 5)
    
    // Get unique patients
    const uniquePatients = new Set(allAppointments.map(apt => apt.userId))
    
    const dashData = {
      totalAppointments,
      todayAppointments,
      upcomingAppointments,
      completedAppointments,
      cancelledAppointments,
      totalPatients: uniquePatients.size,
      latestAppointments
    }
    
    res.json({ success: true, dashData })
  } catch (error) {
    console.error('Error fetching doctor dashboard:', error)
    res.json({ success: false, message: error.message })
  }
}

// API for doctor to cancel their own appointment
const cancelDoctorAppointment = async (req, res) => {
  try {
    const { doctorId } = req // Set by authDoctor middleware
    const { appointmentId } = req.body
    
    // Verify the appointment belongs to this doctor
    const appointment = await appointmentModel.findById(appointmentId)
    if (!appointment) {
      return res.json({ success: false, message: 'Appointment not found' })
    }
    
    if (appointment.docId !== doctorId) {
      return res.json({ success: false, message: 'Unauthorized to cancel this appointment' })
    }
    
    // Cancel appointment
    await appointmentModel.findByIdAndUpdate(appointmentId, { cancelled: true })
    
    // Release doctor slot
    const { slotDate, slotTime } = appointment
    const doctorData = await doctorModel.findById(doctorId)
    let slots_booked = doctorData.slots_booked || {}
    
    if (slots_booked[slotDate]) {
      slots_booked[slotDate] = slots_booked[slotDate].filter(e => e !== slotTime)
      await doctorModel.findByIdAndUpdate(doctorId, { slots_booked })
    }
    
    res.json({ success: true, message: 'Appointment cancelled successfully' })
  } catch (error) {
    console.error('Error cancelling appointment:', error)
    res.json({ success: false, message: error.message })
  }
}

// API to mark appointment as completed
const completeAppointment = async (req, res) => {
  try {
    const { doctorId } = req // Set by authDoctor middleware
    const { appointmentId } = req.body
    
    // Verify the appointment belongs to this doctor
    const appointment = await appointmentModel.findById(appointmentId)
    if (!appointment) {
      return res.json({ success: false, message: 'Appointment not found' })
    }
    
    if (appointment.docId !== doctorId) {
      return res.json({ success: false, message: 'Unauthorized to complete this appointment' })
    }
    
    // Mark as completed
    await appointmentModel.findByIdAndUpdate(appointmentId, { isCompleted: true })
    
    res.json({ success: true, message: 'Appointment marked as completed' })
  } catch (error) {
    console.error('Error completing appointment:', error)
    res.json({ success: false, message: error.message })
  }
}

export { loginDoctor, changeAvailablity, doctorList, getDoctorAppointments, getDoctorDashboard, cancelDoctorAppointment, completeAppointment }