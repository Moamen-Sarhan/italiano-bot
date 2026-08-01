// handlers/ticketHandler.js
const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  ChannelType,
  PermissionFlagsBits,
} = require('discord.js');
const { getConnection } = require('../database/db');
const { log } = require('../utils/logger');
const { retry, formatDate } = require('../utils/helpers');
const config = require('../config/config');

async function createTicket(client, userId, section, title, message, customData = null) {
  const db = await getConnection();

  const [users] = await db.query('SELECT username, discord_id FROM users WHERE id = ?', [userId]);
  if (users.length === 0) {
    throw new Error(`المستخدم ${userId} غير موجود`);
  }
  const dbUser = users[0];
  const discordId = dbUser.discord_id;

  if (!discordId) {
    throw new Error(`المستخدم ${userId} ليس لديه Discord ID`);
  }

  const guild = client.guilds.cache.get(config.discord.guildId);
  if (!guild) {
    throw new Error('السيرفر غير موجود');
  }

  let category = guild.channels.cache.find(
    (ch) => ch.name === config.ticket.categoryName && ch.type === ChannelType.GuildCategory
  );
  if (!category) {
    try {
      category = await guild.channels.create({
        name: config.ticket.categoryName,
        type: ChannelType.GuildCategory,
      });
      log('info', `تم إنشاء فئة التذاكر: ${category.name}`);
    } catch (err) {
      log('error', `فشل إنشاء فئة التذاكر: ${err.message}`);
    }
  }

  const [result] = await db.query(
    `INSERT INTO support_tickets 
     (user_id, section, title, message, status, created_at) 
     VALUES (?, ?, ?, ?, 'open', NOW())`,
    [userId, section, title, message]
  );
  const ticketId = result.insertId;

  const channelName = `ticket-${dbUser.username}-${ticketId}`.slice(0, 100).toLowerCase()
    .replace(/[^a-z0-9-]/g, '-');

  const overwrites = [
    {
      id: guild.id,
      deny: [PermissionFlagsBits.ViewChannel],
    },
    {
      id: discordId,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
      ],
    },
  ];

  const allowedRoleKeys = config.ticket.allowedRoles;
  const guildRoles = guild.roles.cache;
  for (const key of allowedRoleKeys) {
    const role = guildRoles.find((r) => r.name === key || r.name === key.replace('_', ' '));
    if (role) {
      overwrites.push({
        id: role.id,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ReadMessageHistory,
        ],
      });
    }
  }

  let channel;
  try {
    channel = await guild.channels.create({
      name: channelName,
      type: ChannelType.GuildText,
      parent: category ? category.id : null,
      permissionOverwrites: overwrites,
    });
  } catch (err) {
    log('error', `فشل إنشاء قناة التذكرة: ${err.message}`);
    throw err;
  }

  await db.query('UPDATE support_tickets SET channel_id = ? WHERE id = ?', [channel.id, ticketId]);

  const embed = new EmbedBuilder()
    .setTitle(`🎫 التذكرة #${ticketId}`)
    .setColor(0xce2b37)
    .setDescription(`**العنوان:** ${title}\n**القسم:** ${section}\n**الرسالة:**\n${message}`)
    .addFields(
      { name: '👤 اللاعب', value: dbUser.username, inline: true },
      { name: '🆔 Discord ID', value: discordId, inline: true },
      { name: '📅 وقت الإنشاء', value: formatDate(new Date()), inline: true }
    )
    .setFooter({ text: `Italiano Ticket System` })
    .setTimestamp();

  // ===== تعديل الأزرار: استلام، إغلاق، حذف =====
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`assign_${ticketId}`)
      .setLabel('📥 استلام')
      .setStyle(ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId(`close_${ticketId}`)
      .setLabel('🔒 إغلاق')
      .setStyle(ButtonStyle.Danger),
    new ButtonBuilder()
      .setCustomId(`delete_${ticketId}`)
      .setLabel('🗑️ حذف')
      .setStyle(ButtonStyle.Secondary)
  );

  await channel.send({
    content: `<@${discordId}>`,
    embeds: [embed],
    components: [row],
  });

  log('success', `تم إنشاء تذكرة #${ticketId} في القناة ${channel.name}`);
  return ticketId;
}

module.exports = { createTicket };