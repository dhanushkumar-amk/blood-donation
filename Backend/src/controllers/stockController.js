import pool from '../config/db.js';
import { setCache, getCache, deleteCache } from '../config/redis.js';
import { emitToUser } from '../socket.js';

// @desc    Get blood stock for a hospital
// @route   GET /api/stock
// @access  Private (Hospital/Admin)
export const getStock = async (req, res) => {
  try {
    const hospitalId = req.userId;
    const cacheKey = `stock:hospital:${hospitalId}`;

    // Try cache
    const cachedStock = await getCache(cacheKey);
    if (cachedStock) {
      return res.status(200).json({
        success: true,
        data: { stock: cachedStock },
        cached: true
      });
    }

    const result = await pool.query(
      'SELECT * FROM blood_stock WHERE hospital_id = $1 ORDER BY blood_group',
      [hospitalId]
    );

    // If no stock found, initialize it
    if (result.rows.length === 0) {
      return await initializeStock(req, res);
    }

    const stock = result.rows;
    await setCache(cacheKey, stock, 600); // 10 mins

    res.status(200).json({
      success: true,
      data: { stock }
    });
  } catch (error) {
    console.error('Get stock error:', error.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Update blood stock level
// @route   PUT /api/stock
// @access  Private (Hospital/Admin)
export const updateStock = async (req, res) => {
  try {
    const { blood_group, current_units, min_threshold } = req.body;
    const hospitalId = req.userId;

    if (!blood_group) {
      return res.status(400).json({ success: false, message: 'Blood group is required' });
    }

    const result = await pool.query(
      `INSERT INTO blood_stock (hospital_id, blood_group, current_units, min_threshold, updated_at)
       VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
       ON CONFLICT (hospital_id, blood_group)
       DO UPDATE SET
         current_units = EXCLUDED.current_units,
         min_threshold = COALESCE(EXCLUDED.min_threshold, blood_stock.min_threshold),
         updated_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [hospitalId, blood_group.toUpperCase(), current_units || 0, min_threshold || 10]
    );

    await deleteCache(`stock:hospital:${hospitalId}`);

    // Emit real-time update to the hospital
    emitToUser(hospitalId, 'stock_updated', {
      blood_group: result.rows[0].blood_group,
      current_units: result.rows[0].current_units,
      min_threshold: result.rows[0].min_threshold
    });

    res.status(200).json({
      success: true,
      message: 'Stock updated successfully',
      data: { stock: result.rows[0] }
    });
  } catch (error) {
    console.error('Update stock error:', error.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Internal Helper: Initialize all 8 blood groups for a hospital
const initializeStock = async (req, res) => {
  const hospitalId = req.userId;
  const groups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

  try {
    for (const group of groups) {
      await pool.query(
        'INSERT INTO blood_stock (hospital_id, blood_group, current_units) VALUES ($1, $2, 0) ON CONFLICT DO NOTHING',
        [hospitalId, group]
      );
    }

    const result = await pool.query(
      'SELECT * FROM blood_stock WHERE hospital_id = $1 ORDER BY blood_group',
      [hospitalId]
    );

    res.status(200).json({
      success: true,
      data: { stock: result.rows }
    });
  } catch (error) {
    throw error;
  }
};
