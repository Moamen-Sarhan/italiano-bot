// routes/channels.js
const express = require('express');
const router = express.Router();
const { ChannelType } = require('discord.js');

router.get('/', (req, res) => {
  const guild = req.client.guilds.cache.get(process.env.DISCORD_GUILD_ID);
  if (!guild) {
    return res.status(404).json({ error: 'السيرفر غير موجود' });
  }

  const channels = guild.channels.cache
    .filter(c => c.type === ChannelType.GuildText)
    .map(c => ({
      id: c.id,
      name: c.name,
      parent: c.parent ? c.parent.name : null,
    }));

  res.json(channels);
});

module.exports = router;