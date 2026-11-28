const express = require('express');
const { getActiveStore } = require('../config/db');
const router = express.Router();

// GET /api/health - Public health check endpoint
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'aarogya-vani-backend',
    store: getActiveStore(),
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development'
  });
});

module.exports = router;
