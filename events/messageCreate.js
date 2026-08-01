// events/messageCreate.js
const { getConnection } = require('../database/db');
const { log } = require('../utils/logger');

module.exports = {
  name: 'messageCreate',
  async execute(message) {
    // تجاهل رسائل البوت والرسائل غير النصية
    if (message.author.bot || !message.guild) return;

    const db = await getConnection();

    try {
      // التحقق مما إذا كانت القناة تابعة لتذكرة
      const [tickets] = await db.query(
        `SELECT id, user_id FROM support_tickets 
         WHERE channel_id = ? AND is_reply = 0`,
        [message.channel.id]
      );
      if (tickets.length === 0) return;
      const ticket = tickets[0];

      // جلب معرف المستخدم في قاعدة البيانات
      const [users] = await db.query('SELECT id FROM users WHERE discord_id = ?', [message.author.id]);
      if (users.length === 0) return;
      const dbUser = users[0];

      // تحديد إذا كان المرسل مسؤولاً
      const [roles] = await db.query(
        `SELECT r.role_key FROM user_roles ur
         JOIN roles r ON ur.role_id = r.id
         WHERE ur.user_id = ?`,
        [dbUser.id]
      );
      const userRoles = roles.map(r => r.role_key);
      const isAdmin = userRoles.some(r => ['founder', 'admin', 'farm_rental_manager', 'housing_apps_manager'].includes(r));

      // حفظ الرد في قاعدة البيانات
      await db.query(
        `INSERT INTO ticket_replies (ticket_id, user_id, message, is_admin, created_at) 
         VALUES (?, ?, ?, ?, NOW())`,
        [ticket.id, dbUser.id, message.content, isAdmin ? 1 : 0]
      );

      // تحديث وقت آخر رد
      await db.query(`UPDATE support_tickets SET last_reply_at = NOW() WHERE id = ?`, [ticket.id]);

      log('info', `تم حفظ رد في التذكرة #${ticket.id} من ${message.author.username}`);
    } catch (error) {
      log('error', `فشل حفظ الرد: ${error.message}`);
    }
  },
};