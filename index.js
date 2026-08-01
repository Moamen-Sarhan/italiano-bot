// index.js
require('dotenv').config();
const { Client, Collection, GatewayIntentBits, Partials } = require('discord.js');
const express = require('express');
const { log } = require('./utils/logger');
const config = require('./config/config');

// ============================
// تهيئة البوت
// ============================
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
  ],
  partials: [Partials.Channel, Partials.Message],
});

client.commands = new Collection();

// ============================
// تحميل الأحداث (Events)
// ============================
const fs = require('fs');
const path = require('path');

const eventsPath = path.join(__dirname, 'events');
const eventFiles = fs.readdirSync(eventsPath).filter(file => file.endsWith('.js'));

for (const file of eventFiles) {
  const filePath = path.join(eventsPath, file);
  const event = require(filePath);
  if (event.once) {
    client.once(event.name, (...args) => event.execute(...args));
  } else {
    client.on(event.name, (...args) => event.execute(...args));
  }
  log('info', `تم تحميل الحدث: ${event.name}`);
}

// ============================
// تحميل الأوامر (Commands)
// ============================
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
  const filePath = path.join(commandsPath, file);
  const command = require(filePath);
  client.commands.set(command.data.name, command);
  log('info', `تم تحميل الأمر: ${command.data.name}`);
}

// ============================
// تشغيل API Express
// ============================
const app = express();
app.use(express.json());

// تمرير client إلى الـ requests عبر middleware
app.use((req, res, next) => {
  req.client = client;
  next();
});

// تحميل الراوتر
const apiRouter = require('./routes');
app.use('/api', apiRouter);

const PORT = config.api.port;
app.listen(PORT, () => {
  log('info', `🌐 API Server يعمل على المنفذ ${PORT}`);
});

// ============================
// تسجيل الدخول إلى Discord
// ============================
client.login(config.discord.token).catch(err => {
  log('error', `فشل تسجيل الدخول: ${err.message}`);
  process.exit(1);
});

// ============================
// معالجة الأخطاء العامة
// ============================
process.on('unhandledRejection', (reason, promise) => {
  log('error', `Unhandled Rejection at: ${promise}, reason: ${reason}`);
});

process.on('uncaughtException', (error) => {
  log('error', `Uncaught Exception: ${error.message}`);
});