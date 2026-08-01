// routes/tickets.js
const express = require('express');
const router = express.Router();
const { getConnection } = require('../database/db');

router.get('/', async (req, res) => {
  try {
    const db = await getConnection();
    const [rows] = await db.query(
      `SELECT t.*, u.username as user_name 
       FROM support_tickets t
       LEFT JOIN users u ON t.user_id = u.id
       ORDER BY t.created_at DESC`
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;