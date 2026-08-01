// events/interactionCreate.js
const { log } = require('../utils/logger');
const { getConnection } = require('../database/db');
const { createTicket } = require('../handlers/ticketHandler');

module.exports = {
  name: 'interactionCreate',
  async execute(interaction) {
    
    // ===== 1. معالجة الأوامر المنزلقة (Slash Commands) =====
    if (interaction.isChatInputCommand()) {
      const command = interaction.client.commands.get(interaction.commandName);
      if (!command) return;
      try {
        await command.execute(interaction);
      } catch (error) {
        log('error', `خطأ في تنفيذ الأمر ${interaction.commandName}: ${error.message}`);
        await interaction.reply({
          content: '❌ حدث خطأ أثناء تنفيذ الأمر.',
          ephemeral: true,
        });
      }
      return;
    }

    // ===== 2. معالجة القوائم المنسدلة (Select Menus) =====
    if (interaction.isStringSelectMenu()) {
      if (interaction.customId === 'ticket_menu') {
        // رد التأكيد يظل خاص بالمستخدم حتى لا يمتلئ الشات
        await interaction.deferReply({ ephemeral: true });

        const selected = interaction.values[0]; // 'general' أو 'site_issue'
        const db = await getConnection();
        const user = interaction.user;

        try {
          // التحقق من وجود المستخدم في قاعدة البيانات
          const [users] = await db.query('SELECT id FROM users WHERE discord_id = ?', [user.id]);
          if (users.length === 0) {
            await interaction.editReply('❌ أنت غير مسجل في الموقع. يرجى تسجيل الدخول عبر الموقع أولاً.');
            return;
          }
          const userId = users[0].id;

          // تحديد العنوان والرسالة الافتراضية حسب الاختيار
          let title, message;
          if (selected === 'general') {
            title = 'استفسار عام';
            message = 'يرجى كتابة تفاصيل استفسارك في القناة.';
          } else if (selected === 'site_issue') {
            title = 'مشكلة في الموقع';
            message = 'يرجى شرح المشكلة التي تواجهها في الموقع.';
          } else {
            await interaction.editReply('❌ نوع التذكرة غير معروف.');
            return;
          }

          // إنشاء التذكرة
          const ticketId = await createTicket(
            interaction.client,
            userId,
            selected, // section
            title,
            message
          );

          await interaction.editReply(`✅ تم فتح تذكرتك (#${ticketId}) وسيتم إنشاء القناة خلال لحظات.`);
        } catch (error) {
          log('error', `خطأ في قائمة التذاكر: ${error.message}`);
          await interaction.editReply('❌ حدث خطأ أثناء فتح التذكرة. حاول مرة أخرى.');
        }
        return;
      }
    }

    // ===== 3. معالجة أزرار التذاكر (Buttons) - استلام، إغلاق، حذف =====
    if (interaction.isButton()) {
      const customId = interaction.customId;
      const [action, ticketId] = customId.split('_');
      if (!ticketId) return;

      const db = await getConnection();
      const user = interaction.user;

      try {
        const [tickets] = await db.query(
          `SELECT t.*, u.username as user_name, a.username as assigned_name 
           FROM support_tickets t
           LEFT JOIN users u ON t.user_id = u.id
           LEFT JOIN users a ON t.assigned_to = a.id
           WHERE t.id = ?`,
          [ticketId]
        );
        if (tickets.length === 0) {
          await interaction.reply({ content: '❌ التذكرة غير موجودة.', ephemeral: true });
          return;
        }
        const ticket = tickets[0];

        const [users] = await db.query('SELECT id FROM users WHERE discord_id = ?', [user.id]);
        if (users.length === 0) {
          await interaction.reply({ content: '❌ أنت غير مسجل في الموقع.', ephemeral: true });
          return;
        }
        const dbUser = users[0];

        const [roles] = await db.query(
          `SELECT r.role_key FROM user_roles ur
           JOIN roles r ON ur.role_id = r.id
           WHERE ur.user_id = ?`,
          [dbUser.id]
        );
        const userRoles = roles.map(r => r.role_key);
        const isFounder = userRoles.includes('founder');
        const isAdmin = userRoles.includes('admin');
        const isFarmManager = userRoles.includes('farm_rental_manager');
        const isHousingManager = userRoles.includes('housing_apps_manager');

        function canManageSection(section) {
          if (isFounder) return true;
          if (section === 'general' || section === 'site_issue') return isAdmin;
          if (section === 'farm') return isFarmManager;
          if (section === 'purchase' || section === 'engine') return isHousingManager;
          return false;
        }

        let replyContent = '';

        switch (action) {
          case 'assign':
            if (!canManageSection(ticket.section) && ticket.assigned_to !== dbUser.id) {
              replyContent = '❌ غير مصرح لك باستلام هذه التذكرة.';
            } else {
              await db.query(
                `UPDATE support_tickets 
                 SET assigned_to = ?, status = 'in_progress', assigned_at = NOW() 
                 WHERE id = ?`,
                [dbUser.id, ticketId]
              );
              replyContent = `✅ تم استلام التذكرة بواسطة ${user.username}`;
            }
            break;

          case 'close':
            if (!canManageSection(ticket.section) && ticket.assigned_to !== dbUser.id) {
              replyContent = '❌ غير مصرح لك بإغلاق هذه التذكرة.';
            } else {
              await db.query(`UPDATE support_tickets SET status = 'closed' WHERE id = ?`, [ticketId]);
              replyContent = `🔒 تم إغلاق التذكرة بواسطة ${user.username}`;
            }
            break;

          case 'delete':
            if (!canManageSection(ticket.section) && ticket.assigned_to !== dbUser.id) {
              replyContent = '❌ غير مصرح لك بحذف هذه التذكرة.';
            } else {
              await db.query(`UPDATE support_tickets SET status = 'closed' WHERE id = ?`, [ticketId]);
              const channel = interaction.client.channels.cache.get(ticket.channel_id);
              if (channel) {
                await channel.delete().catch(err => log('error', `فشل حذف القناة: ${err.message}`));
              }
              replyContent = `🗑️ تم حذف التذكرة وإغلاق القناة بواسطة ${user.username}`;
            }
            break;

          default:
            replyContent = '❌ إجراء غير معروف.';
        }

        await interaction.reply({ content: replyContent, ephemeral: false });
      } catch (error) {
        log('error', `خطأ في معالجة الزر: ${error.message}`);
        await interaction.reply({ content: '❌ حدث خطأ أثناء معالجة الطلب.', ephemeral: true });
      }
      return;
    }
  },
};