// handlers/dmHandler.js
const { getConnection } = require('../database/db');
const { log } = require('../utils/logger');
const { retry } = require('../utils/helpers');

async function sendDirectMessage(client, userId, title, message, link = null) {
    const db = await getConnection();

    const [users] = await db.query('SELECT discord_id FROM users WHERE id = ?', [userId]);
    if (users.length === 0) {
        log('error', `المستخدم ${userId} غير موجود في قاعدة البيانات`);
        return false;
    }

    const discordId = users[0].discord_id;
    if (!discordId) {
        log('error', `المستخدم ${userId} ليس لديه Discord ID`);
        return false;
    }

    try {
        let user;
        try {
            user = await retry(() => client.users.fetch(discordId), 2, 500);
        } catch (fetchError) {
            log('error', `تعذر جلب المستخدم ${discordId}: ${fetchError.message}`);
            return false;
        }

        let fullMessage = `**${title}**\n\n${message}`;
        if (link) {
            fullMessage += `\n\n🔗 ${link}`;
        }

        await retry(() => user.send(fullMessage), 2, 1000);
        log('success', `تم إرسال DM للمستخدم ${user.username} (${userId})`);
        return true;
    } catch (error) {
        log('error', `فشل إرسال DM للمستخدم ${userId} - السبب: ${error.message}`);
        if (error.code === 50007) {
            log('error', '⚠️ السبب: المستخدم أغلق الرسائل الخاصة');
        }
        return false;
    }
}

module.exports = { sendDirectMessage };