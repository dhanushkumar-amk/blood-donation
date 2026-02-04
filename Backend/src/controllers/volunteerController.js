import pool from '../config/db.js';

// @desc    Express interest in a blood request
// @route   POST /api/volunteers/express-interest
// @access  Private
export const expressInterest = async (req, res) => {
  try {
    const { request_id, message } = req.body;
    const userId = req.userId; // From auth middleware

    if (!request_id) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a request_id'
      });
    }

    // 1. Check if the blood request exists and is still active
    const requestCheck = await pool.query(
      'SELECT * FROM blood_requests WHERE id = $1',
      [request_id]
    );

    if (requestCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Blood request not found'
      });
    }

    if (requestCheck.rows[0].status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'This request is no longer active'
      });
    }

    // 2. Prevent user from volunteering for their own request
    if (requestCheck.rows[0].user_id === userId) {
      return res.status(400).json({
        success: false,
        message: 'You cannot volunteer for your own blood request'
      });
    }

    // 3. Register the interest
    // The UNIQUE constraint in DB will prevent duplicate interest from same user
    const result = await pool.query(
      `INSERT INTO volunteers (user_id, request_id, message)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [userId, request_id, message || null]
    );

    res.status(201).json({
      success: true,
      message: 'Interest expressed successfully! The requester will be notified.',
      data: {
        volunteer: result.rows[0]
      }
    });
  } catch (error) {
    if (error.code === '23505') { // PostgreSQL unique violation error code
      return res.status(400).json({
        success: false,
        message: 'You have already expressed interest in this request'
      });
    }

    console.error('Express interest error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  }
};

// @desc    Get volunteers for a specific request
// @route   GET /api/volunteers/request/:requestId
// @access  Private (Only request owner)
export const getVolunteersForRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const userId = req.userId;

    // Verify ownership of the request
    const requestCheck = await pool.query(
      'SELECT * FROM blood_requests WHERE id = $1 AND user_id = $2',
      [requestId, userId]
    );

    if (requestCheck.rows.length === 0) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view volunteers for this request'
      });
    }

    // Fetch volunteers with user details (excluding passwords)
    const result = await pool.query(
      `SELECT v.id as volunteer_id, v.message, v.status, v.created_at,
              u.id as user_id, u.name, u.email, u.phone, u.blood_group, u.city
       FROM volunteers v
       JOIN users u ON v.user_id = u.id
       WHERE v.request_id = $1
       ORDER BY v.created_at DESC`,
      [requestId]
    );

    res.status(200).json({
      success: true,
      data: {
        volunteers: result.rows
      }
    });
  } catch (error) {
    console.error('Get volunteers error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  }
};
