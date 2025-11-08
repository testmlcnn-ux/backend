import express from 'express'
import { loginDoctor, doctorList } from '../controllers/doctorController.js'

const doctorRouter = express.Router()

doctorRouter.post('/login', loginDoctor)
doctorRouter.get('/list', doctorList)

export default doctorRouter