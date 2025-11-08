import express from 'express'
import { loginDoctor, doctorList, getDoctorAppointments, getDoctorDashboard, cancelDoctorAppointment, completeAppointment } from '../controllers/doctorController.js'
import authDoctor from '../middlewares/authDoctor.js'

const doctorRouter = express.Router()

doctorRouter.post('/login', loginDoctor)
doctorRouter.get('/list', doctorList)
doctorRouter.get('/appointments', authDoctor, getDoctorAppointments)
doctorRouter.get('/dashboard', authDoctor, getDoctorDashboard)
doctorRouter.post('/cancel-appointment', authDoctor, cancelDoctorAppointment)
doctorRouter.post('/complete-appointment', authDoctor, completeAppointment)

export default doctorRouter