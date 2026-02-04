import pool from '../config/db.js';
import { setCache, getCache, deleteCache } from '../config/redis.js';

// @desc    Create new blood request
// @route   POST /api/requests
// @access  Private
export const createRequest = async (req, res) => {
  try {
    const {
      blood_group,
      units_needed,
      hospital_name,
      hospital_address,
      city,
      state,
      urgency,
      contact_number,
      additional_info
    } = req.body;

    const userId = req.userId;

    // Insert blood request into database
    const result = await pool.query(
      `INSERT INTO blood_requests
       (user_id, blood_group, units_needed, hospital_name, hospital_address,
        city, state, urgency, contact_number, additional_info, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'active')
       RETURNING *`,
      [
        userId,
        blood_group,
        units_needed,
        hospital_name,
        hospital_address,
        city,
        state,
        urgency || 'normal',
        contact_number,
        additional_info || null
      ]
    );

    const request = result.rows[0];

    // Clear relevant caches
    await deleteCache('requests:all');
    await deleteCache(`requests:blood_group:${blood_group}`);
    await deleteCache(`requests:city:${city.toLowerCase()}`);

    res.status(201).json({
      success: true,
      message: 'Blood request created successfully',
      data: {
        request
      }
    });
  } catch (error) {
    console.error('Create request error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  }
};

// @desc    Get all blood requests with filters
// @route   GET /api/requests
// @access  Public
export const getAllRequests = async (req, res) => {
  try {
    const { blood_group, city, state, urgency, status, page, limit } = req.query;

    // Parse pagination with defaults
    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 10;

    // Build cache key based on filters
    const cacheKey = `requests:${blood_group || 'all'}:${city || 'all'}:${state || 'all'}:${urgency || 'all'}:${status || 'active'}:page${pageNum}:limit${limitNum}`;

    // Try to get from cache (skip if Redis unavailable)
    const cachedData = await getCache(cacheKey);
    if (cachedData && typeof cachedData === 'object') {
      return res.status(200).json({
        success: true,
        cached: true,
        ...cachedData
      });
    }

    // Build dynamic query base
    let baseQuery = ' FROM blood_requests WHERE 1=1';
    const queryParams = [];
    let paramCount = 1;

    if (blood_group) {
      // Fix: Handle '+' being converted to space in URL encoding (common issue with O+, A+, etc.)
      const searchGroup = blood_group.replace(' ', '+');
      baseQuery += ` AND UPPER(blood_group) = UPPER($${paramCount})`;
      queryParams.push(searchGroup);
      paramCount++;
    }

    if (city) {
      baseQuery += ` AND LOWER(city) = LOWER($${paramCount})`;
      queryParams.push(city);
      paramCount++;
    }

    if (state) {
      baseQuery += ` AND LOWER(state) = LOWER($${paramCount})`;
      queryParams.push(state);
      paramCount++;
    }

    if (urgency) {
      baseQuery += ` AND urgency = $${paramCount}`;
      queryParams.push(urgency);
      paramCount++;
    }

    // Default to active requests unless status is provided
    const statusVal = status || 'active';
    baseQuery += ` AND status = $${paramCount}`;
    queryParams.push(statusVal);
    paramCount++;

    // Get total count (WITHOUT ORDER BY to avoid SQL errors)
    const countResult = await pool.query(
      `SELECT COUNT(*) ${baseQuery}`,
      queryParams
    );
    const totalRequests = parseInt(countResult.rows[0].count);

    // Build data query with ORDER BY
    let dataQuery = `SELECT * ${baseQuery}`;
    dataQuery += ` ORDER BY
      CASE urgency
        WHEN 'critical' THEN 1
        WHEN 'urgent' THEN 2
        WHEN 'normal' THEN 3
        ELSE 4
      END,
      created_at DESC`;

    // Add pagination
    const offset = (pageNum - 1) * limitNum;
    dataQuery += ` LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    queryParams.push(limitNum, offset);

    // Execute data query
    const result = await pool.query(dataQuery, queryParams);

    const responseData = {
      data: {
        requests: result.rows,
        pagination: {
          currentPage: pageNum,
          totalPages: Math.ceil(totalRequests / limitNum),
          totalRequests,
          requestsPerPage: limitNum,
          hasNextPage: pageNum < Math.ceil(totalRequests / limitNum),
          hasPrevPage: pageNum > 1
        }
      }
    };

    // Cache for 5 minutes (300 seconds)
    await setCache(cacheKey, responseData, 300);

    res.status(200).json({
      success: true,
      cached: false,
      ...responseData
    });
  } catch (error) {
    console.error('Get all requests error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  }
};

// @desc    Get single blood request by ID
// @route   GET /api/requests/:id
// @access  Public
export const getRequestById = async (req, res) => {
  try {
    const { id } = req.params;

    // Try cache first (skip if Redis unavailable)
    const cacheKey = `request:${id}`;
    const cachedRequest = await getCache(cacheKey);

    if (cachedRequest && typeof cachedRequest === 'object') {
      return res.status(200).json({
        success: true,
        cached: true,
        data: {
          request: cachedRequest
        }
      });
    }

    // Get from database
    const result = await pool.query(
      'SELECT * FROM blood_requests WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Blood request not found'
      });
    }

    const request = result.rows[0];

    // Cache for 10 minutes
    await setCache(cacheKey, request, 600);

    res.status(200).json({
      success: true,
      cached: false,
      data: {
        request
      }
    });
  } catch (error) {
    console.error('Get request by ID error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  }
};

// @desc    Get user's own blood requests
// @route   GET /api/requests/my
// @access  Private
export const getMyRequests = async (req, res) => {
  try {
    const userId = req.userId;

    const result = await pool.query(
      `SELECT * FROM blood_requests
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [userId]
    );

    res.status(200).json({
      success: true,
      data: {
        requests: result.rows,
        total: result.rows.length
      }
    });
  } catch (error) {
    console.error('Get my requests error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  }
};

// @desc    Update blood request
// @route   PUT /api/requests/:id
// @access  Private (only request creator)
export const updateRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.userId;

    // Check if request exists and belongs to user
    const checkResult = await pool.query(
      'SELECT * FROM blood_requests WHERE id = $1',
      [id]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Blood request not found'
      });
    }

    const existingRequest = checkResult.rows[0];

    if (existingRequest.user_id !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this request'
      });
    }

    // Build dynamic update query
    const updates = [];
    const values = [];
    let paramCount = 1;

    const allowedFields = [
      'blood_group',
      'units_needed',
      'hospital_name',
      'hospital_address',
      'city',
      'state',
      'urgency',
      'contact_number',
      'additional_info',
      'status'
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = $${paramCount}`);
        values.push(req.body[field]);
        paramCount++;
      }
    }

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }

    // Add updated_at
    updates.push(`updated_at = CURRENT_TIMESTAMP`);

    // Add id to values
    values.push(id);

    const query = `
      UPDATE blood_requests
      SET ${updates.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const result = await pool.query(query, values);
    const updatedRequest = result.rows[0];

    // Clear caches
    await deleteCache(`request:${id}`);
    await deleteCache('requests:all');
    await deleteCache(`requests:blood_group:${existingRequest.blood_group}`);
    await deleteCache(`requests:city:${existingRequest.city.toLowerCase()}`);

    res.status(200).json({
      success: true,
      message: 'Blood request updated successfully',
      data: {
        request: updatedRequest
      }
    });
  } catch (error) {
    console.error('Update request error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  }
};

// @desc    Delete blood request
// @route   DELETE /api/requests/:id
// @access  Private (only request creator)
export const deleteRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.userId;

    // Check if request exists and belongs to user
    const checkResult = await pool.query(
      'SELECT * FROM blood_requests WHERE id = $1',
      [id]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Blood request not found'
      });
    }

    const request = checkResult.rows[0];

    if (request.user_id !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this request'
      });
    }

    // Delete the request
    await pool.query('DELETE FROM blood_requests WHERE id = $1', [id]);

    // Clear caches
    await deleteCache(`request:${id}`);
    await deleteCache('requests:all');
    await deleteCache(`requests:blood_group:${request.blood_group}`);
    await deleteCache(`requests:city:${request.city.toLowerCase()}`);

    res.status(200).json({
      success: true,
      message: 'Blood request deleted successfully'
    });
  } catch (error) {
    console.error('Delete request error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  }
};
