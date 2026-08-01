// routes/index.js
const express = require('express');
const router = express.Router();

const statusRoute = require('./status');
const channelsRoute = require('./channels');
const usersRoute = require('./users');
const ticketsRoute = require('./tickets');

router.use('/status', statusRoute);
router.use('/channels', channelsRoute);
router.use('/users', usersRoute);
router.use('/tickets', ticketsRoute);

module.exports = router;