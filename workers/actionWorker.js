// workers/actionWorker.js
const { getConnection } = require('../database/db');
const { log } = require('../utils/logger');
const { sendDirectMessage } = require('../handlers/dmHandler');
const { createTicket } = require('../handlers/ticketHandler');

async function processBotActions(client) {
    const db = await getConnection();

    try {
        const [actions] = await db.query(
            `SELECT * FROM bot_actions
             WHERE status = 'pending'
             ORDER BY created_at ASC
             LIMIT 10`
        );

        for (const action of actions) {
            const data = JSON.parse(action.action_data);
            let success = false;
            let errorMessage = null;

            try {
                switch (action.action_type) {
                    case 'dm': {
                        const sent = await sendDirectMessage(
                            client,
                            action.user_id,
                            data.title || 'إشعار',
                            data.message || '',
                            data.link || null
                        );
                        success = sent;
                        if (!sent) {
                            errorMessage = 'فشل إرسال الرسالة الخاصة (قد تكون مقفلة)';
                        }
                        break;
                    }
                    case 'create_ticket': {
                        await createTicket(
                            client,
                            action.user_id,
                            data.section || 'general',
                            data.title || 'تذكرة جديدة',
                            data.message || '',
                            data.customData || null
                        );
                        success = true;
                        break;
                    }
                    case 'announcement': {
                        const guild = client.guilds.cache.get(process.env.DISCORD_GUILD_ID);
                        if (!guild) {
                            throw new Error('السيرفر غير موجود');
                        }
                        const channel = guild.channels.cache.get(data.channel_id);
                        if (!channel) {
                            throw new Error('الروم غير موجود');
                        }
                        await channel.send(data.message);
                        success = true;
                        break;
                    }
                    case 'give_role': {
                        const guild = client.guilds.cache.get(process.env.DISCORD_GUILD_ID);
                        if (!guild) throw new Error('السيرفر غير موجود');

                        const member = await guild.members.fetch(data.discord_id).catch(() => null);
                        if (!member) throw new Error('العضو غير موجود في السيرفر');

                        // 🔥 نستخدم الـ ID الذي أرسله الموقع
                        const roleId = data.role_id;
                        if (!roleId) throw new Error('لم يتم إرسال معرف الرول (Role ID)');

                        const role = guild.roles.cache.get(roleId);
                        if (!role) throw new Error(`الرول ذو المعرف ${roleId} غير موجود في السيرفر`);

                        await member.roles.add(role);
                        success = true;
                        break;
                    }
                    case 'change_nickname': {
                        const guild = client.guilds.cache.get(process.env.DISCORD_GUILD_ID);
                        if (!guild) throw new Error('السيرفر غير موجود');

                        const member = await guild.members.fetch(data.discord_id).catch(() => null);
                        if (!member) throw new Error('العضو غير موجود في السيرفر');

                        await member.setNickname(data.nickname).catch(err => {
                            throw new Error('فشل تغيير النيكネーム: ' + err.message);
                        });
                        success = true;
                        break;
                    }
                    default:
                        log('warn', `نوع أمر غير معروف: ${action.action_type}`);
                        errorMessage = 'نوع أمر غير معروف';
                }
            } catch (error) {
                log('error', `فشل تنفيذ الأمر #${action.id}: ${error.message}`);
                errorMessage = error.message;
                success = false;
            }

            const status = success ? 'sent' : 'failed';
            await db.query(
                `UPDATE bot_actions
                 SET status = ?, processed_at = NOW(), error_message = ?
                 WHERE id = ?`,
                [status, errorMessage, action.id]
            );

            await new Promise(resolve => setTimeout(resolve, 500));
        }
    } catch (error) {
        log('error', `خطأ في معالج الأوامر: ${error.message}`);
    }
}

module.exports = { processBotActions };