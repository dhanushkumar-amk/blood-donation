import pool from '../config/db.js';

// @desc    Confirm a successful donation
// @route   POST /api/donations/confirm
// @access  Private (Only request owner)
export const confirmDonation = async (req, res) => {
  const client = await pool.connect();
  try {
    const { request_id, donor_id, units_donated, hospital_name } = req.body;
    const requesterId = req.userId;

    if (!request_id || !donor_id || !units_donated) {
      return res.status(400).json({
        success: false,
        message: 'Please provide request_id, donor_id, and units_donated'
      });
    }

    // Start transaction
    await client.query('BEGIN');

    // 1. Verify ownership of the request
    const requestCheck = await pool.query(
      'SELECT * FROM blood_requests WHERE id = $1 AND user_id = $2',
      [request_id, requesterId]
    );

    if (requestCheck.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(403).json({
        success: false,
        message: 'Not authorized to confirm donation for this request'
      });
    }

    // 2. Insert into donations table
    const donationResult = await client.query(
      `INSERT INTO donations (donor_id, request_id, donation_date, units_donated, hospital_name, status)
       VALUES ($1, $2, CURRENT_DATE, $3, $4, 'completed')
       RETURNING *`,
      [donor_id, request_id, units_donated, hospital_name || requestCheck.rows[0].hospital_name]
    );

    // 3. Update the volunteer status to 'completed'
    await client.query(
      "UPDATE volunteers SET status = 'donated' WHERE user_id = $1 AND request_id = $2",
      [donor_id, request_id]
    );

    // 4. Update the blood request status if fulfilled (optional logic)
    // For now, we just keep it simple.

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: 'Donation confirmed successfully! Thank you for the update.',
      data: {
        donation: donationResult.rows[0]
      }
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Confirm donation error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  } finally {
    client.release();
  }
};

// @desc    Get donation history for a user
// @route   GET /api/donations/my-history
// @access  Private
export const getMyDonationHistory = async (req, res) => {
  try {
    const userId = req.userId;

    const result = await pool.query(
      `SELECT d.*, r.blood_group as requested_group, r.hospital_name, r.city
       FROM donations d
       LEFT JOIN blood_requests r ON d.request_id = r.id
       WHERE d.donor_id = $1
       ORDER BY d.donation_date DESC`,
      [userId]
    );

    res.status(200).json({
      success: true,
      data: {
        donations: result.rows,
        totalDonations: result.rows.length
      }
    });
  } catch (error) {
    console.error('Get donation history error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  }
};
