require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');
const { pool, initDB } = require('./db');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ─── Vendors ────────────────────────────────────────────────────────────────

// GET all vendors (with average rating)
app.get('/api/vendors', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT v.*,
        ROUND(AVG(f.rating), 1) AS avg_rating,
        COUNT(f.id)::int        AS feedback_count
      FROM vendors v
      LEFT JOIN feedback f ON f.vendor_id = v.id
      GROUP BY v.id
      ORDER BY v.created_at DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET single vendor
app.get('/api/vendors/:id', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM vendors WHERE id = $1', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Vendor not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create vendor
app.post('/api/vendors', async (req, res) => {
  const { name, category, phone, email, notes } = req.body;
  if (!name || !category) return res.status(400).json({ error: 'Name and category are required' });
  try {
    const { rows } = await pool.query(
      'INSERT INTO vendors (name, category, phone, email, notes) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [name, category, phone || null, email || null, notes || null]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update vendor
app.put('/api/vendors/:id', async (req, res) => {
  const { name, category, phone, email, notes } = req.body;
  try {
    const { rows } = await pool.query(
      `UPDATE vendors SET name=$1, category=$2, phone=$3, email=$4, notes=$5
       WHERE id=$6 RETURNING *`,
      [name, category, phone || null, email || null, notes || null, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Vendor not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE vendor
app.delete('/api/vendors/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM vendors WHERE id = $1', [req.params.id]);
    res.json({ message: 'Vendor deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Feedback ────────────────────────────────────────────────────────────────

// GET all feedback for a vendor
app.get('/api/vendors/:id/feedback', async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM feedback WHERE vendor_id = $1 ORDER BY date DESC',
      [req.params.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST add feedback
app.post('/api/vendors/:id/feedback', async (req, res) => {
  const { rating, comment, date } = req.body;
  if (!rating) return res.status(400).json({ error: 'Rating is required' });
  try {
    const { rows } = await pool.query(
      'INSERT INTO feedback (vendor_id, rating, comment, date) VALUES ($1,$2,$3,$4) RETURNING *',
      [req.params.id, rating, comment || null, date || new Date()]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE feedback entry
app.delete('/api/feedback/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM feedback WHERE id = $1', [req.params.id]);
    res.json({ message: 'Feedback deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Start ───────────────────────────────────────────────────────────────────

initDB().then(() => {
  app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
}).catch(err => {
  console.error('Failed to connect to database:', err.message);
  process.exit(1);
});
