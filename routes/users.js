// routes/users.js
const express = require('express');
const router = express.Router();
const { getConnection } = require('../database/db');

router.get('/', async (req, res) => {
  try {
    const db = await getConnection();
    const [rows] = await db.query('SELECT id, username, discord_id FROM users ORDER BY username');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;