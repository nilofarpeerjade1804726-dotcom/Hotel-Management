// backend/server/index.js

const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');
const path = require('path');

const app = express();
const PORT = 5000;

// Enable CORS and JSON Parsing middleware
app.use(cors());
app.use(express.json());

// Establish SQLite database connection using better-sqlite3
const db = new Database(path.join(__dirname, 'data.db'));

// Create 'rooms' table if it doesn't exist
db.exec(`
  CREATE TABLE IF NOT EXISTS rooms (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    guest_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT,
    room_number TEXT NOT NULL,
    room_type TEXT NOT NULL,
    check_in_date TEXT NOT NULL,
    check_out_date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Booked',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`);

// --- REST API ROUTES ---

// POST /rooms - Add a new hotel booking
app.post('/rooms', (req, res) => {
  const { guest_name, email, phone, room_number, room_type, check_in_date, check_out_date, status } = req.body;

  // Server-side Validation: check for missing required fields
  if (!guest_name || !email || !room_number || !room_type || !check_in_date || !check_out_date) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const insertQuery = db.prepare(`
      INSERT INTO rooms (guest_name, email, phone, room_number, room_type, check_in_date, check_out_date, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = insertQuery.run(
      guest_name,
      email,
      phone || null,
      room_number,
      room_type,
      check_in_date,
      check_out_date,
      status || 'Booked'
    );

    const newBooking = db.prepare('SELECT * FROM rooms WHERE id = ?').get(result.lastInsertRowid);
    return res.status(21).json(newBooking);
  } catch (err) {
    // Unique constraint failed for email
    if (err.message.includes('UNIQUE constraint failed: rooms.email')) {
      return res.status(409).json({ error: 'Email already exists' });
    }
    return res.status(500).json({ error: 'Database error occurred' });
  }
});

// GET /rooms - Return all bookings with pagination, search, and sorting
app.get('/rooms', (req, res) => {
  let page = parseInt(req.query.page) || 1;
  let limit = parseInt(req.query.limit) || 5;
  const search = req.query.search || '';

  if (page < 1) page = 1;
  if (limit < 1) limit = 5;

  const offset = (page - 1) * limit;

  try {
    let bookingsQueryStr = 'SELECT * FROM rooms';
    let countQueryStr = 'SELECT COUNT(*) as total FROM rooms';
    const queryParams = [];

    // Filter partial match logic using case-insensitive LIKE
    if (search) {
      const searchWildcard = `%${search}%`;
      const searchFilter = ' WHERE guest_name LIKE ? OR room_number LIKE ? OR room_type LIKE ?';
      bookingsQueryStr += searchFilter;
      countQueryStr += searchFilter;
      queryParams.push(searchWildcard, searchWildcard, searchWildcard);
    }

    // Sort by created_at descending
    bookingsQueryStr += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    
    // Total count query execution
    const totalRow = db.prepare(countQueryStr).get(...(search ? queryParams : []));
    const total = totalRow ? totalRow.total : 0;

    // Bookings execution
    const executionParams = [...queryParams, limit, offset];
    const data = db.prepare(bookingsQueryStr).all(...executionParams);

    const totalPages = Math.ceil(total / limit) || 1;

    return res.json({
      data,
      page,
      limit,
      total,
      totalPages
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to retrieve bookings' });
  }
});

// GET /rooms/:id - Return a single booking by ID
app.get('/rooms/:id', (req, res) => {
  const { id } = req.params;
  try {
    const booking = db.prepare('SELECT * FROM rooms WHERE id = ?').get(id);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    return res.json(booking);
  } catch (err) {
    return res.status(500).json({ error: 'Database error occurred' });
  }
});

// PUT /rooms/:id - Update an existing booking by ID
app.put('/rooms/:id', (req, res) => {
  const { id } = req.params;
  const { guest_name, email, phone, room_number, room_type, check_in_date, check_out_date, status } = req.body;

  try {
    // Check if item exists first
    const existing = db.prepare('SELECT * FROM rooms WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    // Construct dynamic update statements safely
    const updates = [];
    const values = [];

    if (guest_name !== undefined) { updates.push('guest_name = ?'); values.push(guest_name); }
    if (email !== undefined) { updates.push('email = ?'); values.push(email); }
    if (phone !== undefined) { updates.push('phone = ?'); values.push(phone); }
    if (room_number !== undefined) { updates.push('room_number = ?'); values.push(room_number); }
    if (room_type !== undefined) { updates.push('room_type = ?'); values.push(room_type); }
    if (check_in_date !== undefined) { updates.push('check_in_date = ?'); values.push(check_in_date); }
    if (check_out_date !== undefined) { updates.push('check_out_date = ?'); values.push(check_out_date); }
    if (status !== undefined) { updates.push('status = ?'); values.push(status); }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No update parameters provided' });
    }

    values.push(id);
    const updateQuery = db.prepare(`UPDATE rooms SET ${updates.join(', ')} WHERE id = ?`);
    updateQuery.run(...values);

    const updatedBooking = db.prepare('SELECT * FROM rooms WHERE id = ?').get(id);
    return res.json(updatedBooking);
  } catch (err) {
    if (err.message.includes('UNIQUE constraint failed: rooms.email')) {
      return res.status(409).json({ error: 'Email already exists' });
    }
    return res.status(500).json({ error: 'Failed to update booking' });
  }
});

// DELETE /rooms/:id - Delete a booking by ID
app.delete('/rooms/:id', (req, res) => {
  const { id } = req.params;
  try {
    const existing = db.prepare('SELECT * FROM rooms WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    db.prepare('DELETE FROM rooms WHERE id = ?').run(id);
    return res.json({ message: 'Booking deleted successfully', id });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to delete booking' });
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});