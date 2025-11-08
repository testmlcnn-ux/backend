import jwt from 'jsonwebtoken'

// user authentication middleware
const authUser = async (req, res, next) => {

  try {

    const { token } = req.headers
    
    if (!token) {
      return res.status(401).json({ success: false, message: 'Not Authorized. Please login again.' })
    }

    // Check if JWT_SECRET is configured
    if (!process.env.JWT_SECRET) {
      console.error('JWT_SECRET is not configured in environment variables')
      return res.status(500).json({ success: false, message: 'Server configuration error. Please contact administrator.' })
    }

    // Verify token
    const token_decode = jwt.verify(token, process.env.JWT_SECRET)
    req.body.userId = token_decode.id

    next()

  } catch (error) {
    console.error('Auth error:', error)
    
    // Handle specific JWT errors
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ success: false, message: 'Invalid token. Please login again.' })
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Token expired. Please login again.' })
    }
    
    res.status(401).json({ success: false, message: 'Authentication failed. Please login again.' })
  }

}

export default authUser