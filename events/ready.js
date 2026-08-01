// events/ready.js
const { log } = require('../utils/logger');
const { processBotActions } = require('../workers/actionWorker');
const config = require('../config/config');

module.exports = {
  name: 'ready',
  once: true,
  async execute(client) {
    log('success', `✅ البوت يعمل! ${client.user.tag}`);

    // تسجيل أمر /ticket (اختياري، يمكن تركه للاستخدام اليدوي)
    const guild = client.guilds.cache.get(config.discord.guildId);
    if (guild) {
      try {
        // حذف الأوامر القديمة (اختياري)
        // await guild.commands.set([]);
        // تسجيل أمر /ticket
        const command = require('../commands/ticket');
        await guild.commands.create(command.data);
        log('info', 'تم تسجيل الأمر /ticket');
      } catch (error) {
        log('error', `فشل تسجيل الأمر: ${error.message}`);
      }
    } else {
      log('error', 'السيرفر غير موجود، تحقق من DISCORD_GUILD_ID');
    }

    // بدء تشغيل العامل (Worker) لمعالجة الأوامر كل 5 ثوانٍ
    setInterval(() => {
      processBotActions(client).catch(err => log('error', `Worker error: ${err.message}`));
    }, 5000);

    log('info', '🔄 بدأ تشغيل معالج الأوامر (Worker)');
  },
};