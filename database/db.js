// database/db.js
const mysql = require('mysql2/promise');
const config = require('../config/config');

let pool;

/**
 * الحصول على اتصال بقاعدة البيانات
 * @returns {Promise<mysql.Pool>}
 */
async function getConnection() {
  if (!pool) {
    pool = mysql.createPool(config.db);
  }
  return pool;
}

module.exports = { getConnection };