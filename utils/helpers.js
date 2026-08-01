// utils/helpers.js
const { log } = require('./logger');

/**
 * انتظار لمدة معينة (تأخير)
 * @param {number} ms
 * @returns {Promise<void>}
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * محاولة تنفيذ دالة مع إعادة المحاولة عند الفشل
 * @param {Function} fn - الدالة غير المتزامنة
 * @param {number} retries - عدد المحاولات
 * @param {number} delay - التأخير بين المحاولات (بالمللي)
 * @returns {Promise<any>}
 */
async function retry(fn, retries = 3, delay = 1000) {
  try {
    return await fn();
  } catch (error) {
    if (retries <= 0) throw error;
    log('warn', `إعادة المحاولة (${retries} متبقية) بسبب: ${error.message}`);
    await sleep(delay);
    return retry(fn, retries - 1, delay);
  }
}

/**
 * تنسيق التاريخ
 * @param {Date|string} date
 * @returns {string}
 */
function formatDate(date) {
  const d = new Date(date);
  return d.toLocaleString('ar-EG', { timeZone: 'Africa/Cairo' });
}

module.exports = { sleep, retry, formatDate };