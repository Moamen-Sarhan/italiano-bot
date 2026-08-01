// routes/status.js
const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  res.json({
    status: 'online',
    botName: req.client ? req.client.user?.username : 'Unknown',
    guilds: req.client ? req.client.guilds.cache.size : 0,
    uptime: process.uptime(),
  });
});

module.exports = router;