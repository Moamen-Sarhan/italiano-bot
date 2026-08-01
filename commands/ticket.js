// commands/ticket.js
const { SlashCommandBuilder, ActionRowBuilder, StringSelectMenuBuilder, StringSelectMenuOptionBuilder } = require('discord.js');
const { getConnection } = require('../database/db');
const { createTicket } = require('../handlers/ticketHandler');
const { log } = require('../utils/logger');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ticket')
    .setDescription('فتح قائمة إنشاء تذكرة دعم'),

  async execute(interaction) {
    // إنشاء القائمة المنسدلة
    const select = new StringSelectMenuBuilder()
      .setCustomId('ticket_menu')
      .setPlaceholder('اختر نوع التذكرة...')
      .addOptions(
        new StringSelectMenuOptionBuilder()
          .setLabel('استفسارات عامة')
          .setDescription('أسئلة عامة أو استفسارات')
          .setValue('general'),
        new StringSelectMenuOptionBuilder()
          .setLabel('مشاكل بالموقع')
          .setDescription('الإبلاغ عن مشكلة تقنية في الموقع')
          .setValue('site_issue')
      );

    const row = new ActionRowBuilder()
      .addComponents(select);

    // 🔥 التعديل هنا: حذفنا `ephemeral: true` عشان الرسالة تظهر للكل في القناة
    await interaction.reply({
      content: '📋 **اختر نوع التذكرة التي تريد فتحها:**',
      components: [row],
      // ephemeral: false (هو الافتراضي، مش محتاج نكتبه)
    });
  },
};