import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';
import { isValidEmail, isValidPassword, isValidPhone, isValidBloodGroup } from '../utils/validators.js';
import { setCache, getCache, deleteCache, incrementCounter, setExpiration } from '../config/redis.js';

// Generate JWT Token
const generateToken = (userId, role) => {
  return jwt.sign({ userId, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
};

// @desc    Register new user
// @route   POST /api/auth/register
// @access  Public
export const register = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      blood_group,
      date_of_birth,
      gender,
      weight,
      address,
      city,
      state,
      pincode,
      latitude,
      longitude,
      role, // 'donor' or 'hospital'
      license_number, // for hospitals
      is_donor,
      is_recipient
    } = req.body;

    // Validate required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, and password'
      });
    }

    // Role validation
    const validRoles = ['donor', 'hospital', 'admin'];
    const userRole = role && validRoles.includes(role) ? role : 'donor';

    // Hospital validation
    if (userRole === 'hospital' && !license_number) {
      return res.status(400).json({
        success: false,
        message: 'License number is required for hospitals'
      });
    }

    // Validate email
    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address'
      });
    }

    // Validate password
    if (!isValidPassword(password)) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long'
      });
    }

    // Validate phone if provided
    if (phone && !isValidPhone(phone)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid 10-digit phone number'
      });
    }

    // Validate blood group if provided
    if (blood_group && !isValidBloodGroup(blood_group)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid blood group (A+, A-, B+, B-, AB+, AB-, O+, O-)'
      });
    }

    // Check if user already exists
    const userExists = await pool.query('SELECT * FROM users WHERE email = $1', [email]);

    if (userExists.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }

    // Hash password (using 8 rounds for faster performance while still secure)
    const salt = await bcrypt.genSalt(8);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Insert new user
    const result = await pool.query(
      `INSERT INTO users (
        name, email, password, phone, blood_group, date_of_birth,
        gender, weight, address, city, state, pincode,
        latitude, longitude, role, license_number, is_donor, is_recipient
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
      RETURNING id, name, email, phone, blood_group, city, state, role, reward_points, created_at`,
      [
        name,
        email,
        hashedPassword,
        phone || null,
        blood_group || null,
        date_of_birth || null,
        gender || null,
        weight || null,
        address || null,
        city || null,
        state || null,
        pincode || null,
        latitude || null,
        longitude || null,
        userRole,
        license_number || null,
        is_donor || (userRole === 'donor'), // Default to donor if role is donor
        is_recipient || false
      ]
    );

    const user = result.rows[0];

    // Generate token with role
    const token = generateToken(user.id, user.role);

    // Cache user profile for 1 hour (3600 seconds)
    await setCache(`user:profile:${user.id}`, user, 3600);

    res.status(201).json({
      success: true,
      message: `${userRole.charAt(0).toUpperCase() + userRole.slice(1)} registered successfully`,
      data: {
        user,
        token
      }
    });
  } catch (error) {
    console.error('Register error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password'
      });
    }

    // Rate limiting: 5 attempts per 15 minutes per email (skip if Redis unavailable)
    const rateLimitKey = `login:attempts:${email}`;
    const attempts = await incrementCounter(rateLimitKey);

    // Only enforce rate limiting if Redis is working
    if (attempts !== null) {
      // Set expiration on first attempt
      if (attempts === 1) {
        await setExpiration(rateLimitKey, 900); // 15 minutes
      }

      // Check if rate limit exceeded
      if (attempts > 5) {
        return res.status(429).json({
          success: false,
          message: 'Too many login attempts. Please try again in 15 minutes.',
          remainingTime: '15 minutes'
        });
      }
    }

    // Check if user exists
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    const user = result.rows[0];

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Login successful - reset rate limit
    await deleteCache(rateLimitKey);

    // Generate token with role
    const token = generateToken(user.id, user.role);

    // Remove password from response
    delete user.password;

    // Cache user profile for 1 hour
    await setCache(`user:profile:${user.id}`, user, 3600);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        user,
        token
      }
    });
  } catch (error) {
    console.error('Login error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  }
};

// @desc    Get user profile
// @route   GET /api/auth/profile
// @access  Private (requires token)
export const getProfile = async (req, res) => {
  try {
    const cacheKey = `user:profile:${req.userId}`;

    // Try to get from cache first
    const cachedUser = await getCache(cacheKey);

    if (cachedUser) {
      return res.status(200).json({
        success: true,
        data: {
          user: cachedUser
        },
        cached: true // For debugging
      });
    }

    // If not in cache, get from database
    const result = await pool.query(
      `SELECT id, name, email, phone, blood_group, date_of_birth, gender,
       weight, address, city, state, pincode, latitude, longitude,
       role, reward_points, is_verified, license_number, is_donor, is_recipient,
       created_at, updated_at FROM users WHERE id = $1`,
      [req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const user = result.rows[0];

    // Cache for 1 hour
    await setCache(cacheKey, user, 3600);

    res.status(200).json({
      success: true,
      data: {
        user
      },
      cached: false // For debugging
    });
  } catch (error) {
    console.error('Get profile error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  }
};

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private (requires token)
export const logout = async (req, res) => {
  try {
    // Get token from header
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'No token provided'
      });
    }

    // Decode token to get expiration time
    const decoded = jwt.decode(token);
    const expiresIn = decoded.exp - Math.floor(Date.now() / 1000);

    // Add token to blacklist with expiration matching token expiry
    await setCache(`blacklist:${token}`, true, expiresIn > 0 ? expiresIn : 1);

    // Clear user profile cache
    await deleteCache(`user:profile:${req.userId}`);

    res.status(200).json({
      success: true,
      message: 'Logged out successfully'
    });
  } catch (error) {
    console.error('Logout error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  }
};

// @desc    Get donor reward points
// @route   GET /api/auth/rewards
// @access  Private (Donor)
export const getRewardStatus = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT reward_points, name FROM users WHERE id = $1',
      [req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.status(200).json({
      success: true,
      data: {
        reward_points: result.rows[0].reward_points || 0,
        tier: (result.rows[0].reward_points || 0) > 100 ? 'Hero' : 'Regular'
      }
    });
  } catch (error) {
    console.error('Get rewards error:', error.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
