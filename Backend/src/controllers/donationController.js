import pool from '../config/db.js';
import { emitToUser } from '../socket.js';

// @desc    Verify a donor's booking and award rewards
// @route   POST /api/donations/verify
// @access  Private (Hospital Only)
export const verifyDonation = async (req, res) => {
  const client = await pool.connect();
  try {
    const { booking_id } = req.body;
    const hospitalId = req.userId; // Hospital is the one logged in

    await client.query('BEGIN');

    // 1. Get booking details and ensure it belongs to the hospital's request
    const bookingResult = await client.query(
      `SELECT b.*, s.request_id, r.blood_group, r.user_id as requested_by
       FROM bookings b
       JOIN donation_slots s ON b.slot_id = s.id
       JOIN blood_requests r ON s.request_id = r.id
       WHERE b.id = $1`,
      [booking_id]
    );

    if (bookingResult.rows.length === 0) {
       await client.query('ROLLBACK');
       return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const booking = bookingResult.rows[0];

    // Security Check: Only the hospital that created the request can verify it
    if (booking.requested_by !== hospitalId) {
       await client.query('ROLLBACK');
       return res.status(403).json({ success: false, message: 'Not authorized to verify this booking' });
    }

    if (booking.status === 'completed') {
       await client.query('ROLLBACK');
       return res.status(400).json({ success: false, message: 'This donation is already verified' });
    }

    // 2. Mark booking as completed
    await client.query(
      "UPDATE bookings SET status = 'completed' WHERE id = $1",
      [booking_id]
    );

    // 3. Award reward points to donor (50 points)
    await client.query(
      'UPDATE users SET reward_points = COALESCE(reward_points, 0) + 50 WHERE id = $1',
      [booking.user_id]
    );

    // 4. Update hospital blood stock (+1 unit)
    await client.query(
      `INSERT INTO blood_stock (hospital_id, blood_group, current_units)
       VALUES ($1, $2, 1)
       ON CONFLICT (hospital_id, blood_group)
       DO UPDATE SET current_units = blood_stock.current_units + 1`,
      [hospitalId, booking.blood_group]
    );

    // 5. Log into donations table for history
    await client.query(
      `INSERT INTO donations (donor_id, request_id, donation_date, units_donated, status)
       VALUES ($1, $2, CURRENT_DATE, 1, 'completed')`,
      [booking.user_id, booking.request_id]
    );

    await client.query('COMMIT');

    // Fetch updated stock for this group to send to UI
    const stockResult = await client.query(
      'SELECT current_units FROM blood_stock WHERE hospital_id = $1 AND blood_group = $2',
      [hospitalId, booking.blood_group]
    );

    // Notify donor via Socket.io
    emitToUser(booking.user_id, 'donation_verified', {
      message: 'Your blood donation has been verified. Thank you for saving a life!',
      reward_points: 50,
      blood_group: booking.blood_group
    });

    // Notify hospital (the current user) about stock update for UI consistency
    emitToUser(hospitalId, 'stock_updated', {
      blood_group: booking.blood_group,
      current_units: stockResult.rows[0]?.current_units || 0
    });

    res.status(200).json({
      success: true,
      message: 'Donation verified! Donor rewarded with 50 points and stock updated.',
      data: {
        donor_id: booking.user_id,
        blood_group: booking.blood_group,
        reward_added: 50
      }
    });
  } catch (error) {
    if (client) await client.query('ROLLBACK');
    console.error('Verify donation error:', error.message);
    res.status(500).json({ success: false, message: 'Server error' });
  } finally {
    if (client) client.release();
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
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
