import pool from '../config/db.js';
import { getCache, setCache } from '../config/redis.js';

// @desc    Search for donors by city and blood group
// @route   GET /api/donors
// @access  Public
export const searchDonors = async (req, res) => {
  try {
    const { blood_group, city, state, page, limit } = req.query;

    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 10;
    const offset = (pageNum - 1) * limitNum;

    // Use a cache key based on search parameters
    const cacheKey = `donors:${blood_group || 'any'}:${city || 'any'}:${state || 'any'}:p${pageNum}`;
    const cachedData = await getCache(cacheKey);

    if (cachedData) {
      return res.status(200).json({
        success: true,
        cached: true,
        data: cachedData
      });
    }

    // Base query: Only select users who have marked themselves as donors
    // We don't return passwords or confidential info
    let queryStr = `
      FROM users
      WHERE is_donor = true
    `;
    const queryParams = [];
    let paramCount = 1;

    // Filter by blood group (case-insensitive and handling '+' sign)
    if (blood_group) {
      const searchGroup = blood_group.replace(' ', '+');
      queryStr += ` AND UPPER(blood_group) = UPPER($${paramCount})`;
      queryParams.push(searchGroup);
      paramCount++;
    }

    // Filter by city
    if (city) {
      queryStr += ` AND LOWER(city) = LOWER($${paramCount})`;
      queryParams.push(city);
      paramCount++;
    }

    // Filter by state
    if (state) {
      queryStr += ` AND LOWER(state) = LOWER($${paramCount})`;
      queryParams.push(state);
      paramCount++;
    }

    // Get total count for pagination
    const countResult = await pool.query(`SELECT COUNT(*) ${queryStr}`, queryParams);
    const totalDonors = parseInt(countResult.rows[0].count);

    // Get detailed data
    const dataQuery = `
      SELECT id, name, email, phone, blood_group, city, state, is_donor, created_at
      ${queryStr}
      ORDER BY created_at DESC
      LIMIT $${paramCount} OFFSET $${paramCount + 1}
    `;

    // Add pagination params
    queryParams.push(limitNum, offset);

    const result = await pool.query(dataQuery, queryParams);

    const responseData = {
      donors: result.rows,
      pagination: {
        totalDonors,
        totalPages: Math.ceil(totalDonors / limitNum),
        currentPage: pageNum,
        limit: limitNum
      }
    };

    // Cache results for 5 minutes
    await setCache(cacheKey, responseData, 300);

    res.status(200).json({
      success: true,
      cached: false,
      data: responseData
    });
  } catch (error) {
    console.error('Search donors error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  }
};
