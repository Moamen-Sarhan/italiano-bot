// utils/logger.js
const fs = require('fs');
const path = require('path');

// مجلد السجلات
const logDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

/**
 * كتابة سجل في ملف وفي الكونسول
 * @param {string} level - مستوى الخطأ (info, warn, error)
 * @param {string} message - الرسالة
 */
function log(level, message) {
  const timestamp = new Date().toISOString();
  const logMessage = `[${timestamp}] [${level.toUpperCase()}] ${message}`;

  // طباعة في الكونسول بألوان
  const colors = {
    info: '\x1b[36m',
    warn: '\x1b[33m',
    error: '\x1b[31m',
    success: '\x1b[32m',
  };
  console.log(`${colors[level] || ''}${logMessage}\x1b[0m`);

  // حفظ في ملف
  const logFile = path.join(logDir, `${new Date().toISOString().slice(0, 10)}.log`);
  fs.appendFileSync(logFile, logMessage + '\n', 'utf8');
}

module.exports = { log };