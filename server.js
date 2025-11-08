import express from 'express'
import cors from 'cors'
import 'dotenv/config'
import connectDB from './config/mongodb.js'
import connectCloudinary from './config/cloudinary.js'
import adminRouter from './routes/adminRoute.js'
import doctorRouter from './routes/doctorRoute.js'
import userRouter from './routes/userRoute.js'

// app config
const app = express()
const port = process.env.PORT || 4000

// middlewares
app.use(express.json())

// CORS configuration - supports both development and production
const allowedOrigins = [
  process.env.FRONTEND_URL,
  process.env.ADMIN_URL,
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
  'http://127.0.0.1:5175'
].filter(Boolean) // Remove undefined values

// Log CORS configuration on server start
console.log('='.repeat(50))
console.log('🌐 CORS Configuration:')
console.log('  Allowed Origins:')
allowedOrigins.forEach(origin => console.log(`    - ${origin}`))
if (allowedOrigins.length === 0) {
  console.warn('  ⚠️  No allowed origins configured! Set FRONTEND_URL and ADMIN_URL environment variables.')
}
console.log('='.repeat(50))

// Enhanced CORS configuration with preflight support
app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps, Postman, curl, etc.)
    if (!origin) {
      return callback(null, true)
    }
    
    // Allow localhost for development (check first for performance)
    if (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
      return callback(null, true)
    }
    
    // Allow ALL Vercel deployments (production, preview, branch deployments)
    // Vercel URLs can be: *.vercel.app or *.vercel.app/*
    if (origin.includes('.vercel.app')) {
      console.log(`✅ Allowing Vercel origin: ${origin}`)
      return callback(null, true)
    }
    
    // Check if origin is in explicitly configured allowed list
    if (allowedOrigins.includes(origin)) {
      return callback(null, true)
    }
    
    // Block other origins
    console.warn(`❌ CORS blocked origin: ${origin}`)
    console.warn(`   Configured allowed origins:`, allowedOrigins)
    console.warn(`   To allow this origin, set FRONTEND_URL or ADMIN_URL in Render environment variables`)
    callback(new Error(`Not allowed by CORS. Origin: ${origin}`))
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'token', 'aToken', 'dToken', 'X-Requested-With'],
  exposedHeaders: ['Content-Type', 'Authorization'],
  preflightContinue: false,
  optionsSuccessStatus: 204 // Some legacy browsers (IE11, various SmartTVs) choke on 204
}))

// Request logging middleware (for debugging)
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path} - Origin: ${req.headers.origin || 'none'}`)
  next()
})

// api end point
app.use('/api/admin', adminRouter)
app.use('/api/doctor', doctorRouter)
app.use('/api/user', userRouter)

// Health check endpoint
app.get('/', (req, res) => {
  res.json({ 
    message: 'API is working...',
    status: 'success',
    timestamp: new Date().toISOString()
  })
})

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err)
  
  // CORS errors
  if (err.message && err.message.includes('CORS')) {
    return res.status(403).json({
      success: false,
      message: 'CORS error: ' + err.message
    })
  }
  
  // Generic error response
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error'
  })
})

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  })
})

// Start server
const startServer = async () => {
  try {
    // Connect to database (required)
    await connectDB()
    
    // Connect to Cloudinary (optional - for image uploads)
    await connectCloudinary()
    
    // Start listening
    app.listen(port, '0.0.0.0', () => {
      console.log('='.repeat(50))
      console.log(`🚀 Server is running on port ${port}`)
      console.log(`📍 API URL: http://localhost:${port}`)
      if (process.env.RAILWAY_PUBLIC_DOMAIN) {
        console.log(`🌍 Railway URL: https://${process.env.RAILWAY_PUBLIC_DOMAIN}`)
      }
      if (process.env.RENDER_EXTERNAL_URL) {
        console.log(`🌍 Render URL: ${process.env.RENDER_EXTERNAL_URL}`)
      }
      console.log(`📚 Health Check: http://localhost:${port}/`)
      console.log(`🌐 CORS: Enabled`)
      console.log(`   - Vercel deployments: Allowed`)
      console.log(`   - Localhost: Allowed`)
      if (allowedOrigins.length > 0) {
        console.log(`   - Configured origins: ${allowedOrigins.length}`)
      }
      console.log('='.repeat(50))
    })
  } catch (error) {
    console.error('❌ Failed to start server:', error)
    console.error('Error details:', error.message)
    process.exit(1)
  }
}

startServer() 