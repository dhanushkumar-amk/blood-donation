import pool from '../config/db.js';
import { getCache, setCache } from '../config/redis.js';
import { calculateDistance } from '../utils/compatibility.js';

// @desc    Search for donors by city, blood group & location
// @route   GET /api/donors
// @access  Public
export const searchDonors = async (req, res) => {
  try {
    const { blood_group, city, state, lat, lon, page, limit } = req.query;

    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 10;
    const offset = (pageNum - 1) * limitNum;

    // Use a cache key based on search parameters
    const cacheKey = `donors:${blood_group || 'any'}:${city || 'any'}:${lat || '0'}:${lon || '0'}:p${pageNum}`;
    const cachedData = await getCache(cacheKey);

    if (cachedData) {
      return res.status(200).json({
        success: true,
        cached: true,
        data: cachedData
      });
    }

    let queryStr = `FROM users WHERE is_donor = true AND role = 'donor'`;
    const queryParams = [];
    let paramCount = 1;

    if (blood_group) {
      queryStr += ` AND UPPER(blood_group) = UPPER($${paramCount})`;
      queryParams.push(blood_group.replace(' ', '+'));
      paramCount++;
    }

    if (city) {
      queryStr += ` AND LOWER(city) = LOWER($${paramCount})`;
      queryParams.push(city);
      paramCount++;
    }

    // Get total count
    const countResult = await pool.query(`SELECT COUNT(*) ${queryStr}`, queryParams);
    const totalDonors = parseInt(countResult.rows[0].count);

    // Get donor data
    const dataQuery = `
      SELECT id, name, blood_group, city, state, latitude, longitude, created_at
      ${queryStr}
      ORDER BY created_at DESC
      LIMIT $${paramCount} OFFSET $${paramCount + 1}
    `;

    const result = await pool.query(dataQuery, [...queryParams, limitNum, offset]);

    let donors = result.rows;

    // If coordinates provided, calculate distance and sort
    if (lat && lon) {
      const userLat = parseFloat(lat);
      const userLon = parseFloat(lon);

      donors = donors.map(donor => ({
        ...donor,
        distance_km: calculateDistance(userLat, userLon, parseFloat(donor.latitude), parseFloat(donor.longitude))
      })).sort((a, b) => a.distance_km - b.distance_km);
    }

    const responseData = {
      donors,
      pagination: {
        totalDonors,
        totalPages: Math.ceil(totalDonors / limitNum),
        currentPage: pageNum
      }
    };

    await setCache(cacheKey, responseData, 300);

    res.status(200).json({
      success: true,
      data: responseData
    });
  } catch (error) {
    console.error('Search donors error:', error.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
