import pool from '../config/db.js';

// @desc    Get available slots for a request
// @route   GET /api/bookings/slots/:requestId
// @access  Public
export const getAvailableSlots = async (req, res) => {
  try {
    const { requestId } = req.params;

    const result = await pool.query(
      `SELECT * FROM donation_slots
       WHERE request_id = $1 AND status = 'open' AND end_time > CURRENT_TIMESTAMP
       ORDER BY start_time`,
      [requestId]
    );

    res.status(200).json({
      success: true,
      data: { slots: result.rows }
    });
  } catch (error) {
    console.error('Get slots error:', error.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Book a donation slot
// @route   POST /api/bookings
// @access  Private (Donor)
export const bookSlot = async (req, res) => {
  const client = await pool.connect();
  try {
    const { slot_id } = req.body;
    const userId = req.userId;

    await client.query('BEGIN');

    // 1. Lock slot row for atomic update
    const slotResult = await client.query(
      'SELECT * FROM donation_slots WHERE id = $1 FOR UPDATE',
      [slot_id]
    );

    if (slotResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Slot not found' });
    }

    const slot = slotResult.rows[0];

    // 2. Check capacity
    if (slot.current_bookings >= slot.max_capacity) {
      await client.query('ROLLBACK');
      return res.status(400).json({ success: false, message: 'Slot is full' });
    }

    // 3. Create booking
    await client.query(
      'INSERT INTO bookings (user_id, slot_id, status) VALUES ($1, $2, "confirmed")',
      [userId, slot_id]
    );

    // 4. Increment slot counter
    await client.query(
      'UPDATE donation_slots SET current_bookings = current_bookings + 1 WHERE id = $1',
      [slot_id]
    );

    // 5. Update slot status if now full
    if (slot.current_bookings + 1 >= slot.max_capacity) {
      await client.query(
        "UPDATE donation_slots SET status = 'full' WHERE id = $1",
        [slot_id]
      );
    }

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: 'Slot booked successfully. See you there!'
    });
  } catch (error) {
    if (client) await client.query('ROLLBACK');

    if (error.code === '23505') {
       return res.status(400).json({ success: false, message: 'You already have a booking for this slot' });
    }

    console.error('Book slot error:', error.message);
    res.status(500).json({ success: false, message: 'Server error' });
  } finally {
    if (client) client.release();
  }
};

// @desc    Get donor's bookings
// @route   GET /api/bookings/my
// @access  Private (Donor)
export const getMyBookings = async (req, res) => {
  try {
    const userId = req.userId;

    const result = await pool.query(
      `SELECT b.*, s.start_time, s.end_time, r.hospital_name, r.hospital_address, r.blood_group as requested_group
       FROM bookings b
       JOIN donation_slots s ON b.slot_id = s.id
       JOIN blood_requests r ON s.request_id = r.id
       WHERE b.user_id = $1
       ORDER BY s.start_time DESC`,
      [userId]
    );

    res.status(200).json({
      success: true,
      data: { bookings: result.rows }
    });
  } catch (error) {
    console.error('Get my bookings error:', error.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Get pending verifications for a hospital
// @route   GET /api/bookings/pending-verification
// @access  Private (Hospital Only)
export const getPendingVerifications = async (req, res) => {
  try {
    const hospitalId = req.userId;

    const result = await pool.query(
      `SELECT b.*, u.name as donor_name, u.blood_group as donor_group,
              s.start_time, s.end_time, r.blood_group as requested_group
       FROM bookings b
       JOIN users u ON b.user_id = u.id
       JOIN donation_slots s ON b.slot_id = s.id
       JOIN blood_requests r ON s.request_id = r.id
       WHERE r.user_id = $1 AND b.status = 'confirmed'
       ORDER BY s.start_time ASC`,
      [hospitalId]
    );

    res.status(200).json({
      success: true,
      data: { bookings: result.rows }
    });
  } catch (error) {
    console.error('Get pending verifications error:', error.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
