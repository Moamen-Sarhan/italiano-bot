// config/config.js
const dotenv = require('dotenv');
dotenv.config();

module.exports = {
  discord: {
    token: process.env.DISCORD_TOKEN,
    guildId: process.env.DISCORD_GUILD_ID,
  },
  db: {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  },
  api: {
    port: process.env.BOT_API_PORT || 3001,
  },
  bot: {
    intents: [
      'Guilds',
      'GuildMessages',
      'MessageContent',
      'GuildMembers',
    ],
    partials: ['CHANNEL', 'MESSAGE'],
  },
  // إعدادات التذاكر
  ticket: {
    categoryName: '🎫 التذاكر',
    ticketPrefix: 'ticket-',
    // الرتب المسموح لها برؤية التذاكر (role keys من قاعدة البيانات)
    allowedRoles: ['admin', 'founder', 'farm_rental_manager', 'housing_apps_manager'],
  },
};