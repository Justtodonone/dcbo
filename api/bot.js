const { Client, GatewayIntentBits, SlashCommandBuilder, REST, Routes, EmbedBuilder } = require('discord.js');

// Import fetch for Node.js
const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));

const bot = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages]
});

// Global variables to store key data
let keyData = null;
let lastFetch = null;

// Function to fetch key data from your API
async function fetchKeyData() {
    try {
        const response = await fetch('https://none-13rt.vercel.app/api/key');
        const data = await response.json();
        
        if (data.success) {
            keyData = data;
            lastFetch = new Date();
            console.log('✅ Key data updated:', data.dailyKey);
        }
        return data;
    } catch (error) {
        console.error('❌ Error fetching key data:', error);
        return null;
    }
}

// Initialize REST for commands
const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_BOT_TOKEN);

// Register slash commands
async function registerCommands() {
    const commands = [
        new SlashCommandBuilder()
            .setName('key')
            .setDescription('Get today\'s KEYSYS authentication key')
            .toJSON(),
        new SlashCommandBuilder()
            .setName('keyrefresh')
            .setDescription('Force refresh the key data')
            .toJSON()
    ];

    try {
        await rest.put(
            Routes.applicationCommands(process.env.DISCORD_CLIENT_ID),
            { body: commands }
        );
        console.log('✅ Slash commands registered successfully!');
    } catch (error) {
        console.error('❌ Error registering commands:', error);
    }
}

// Handle slash commands
bot.on('interactionCreate', async (interaction) => {
    if (!interaction.isChatInputCommand()) return;

    await interaction.deferReply({ ephemeral: true });

    if (interaction.commandName === 'key') {
        try {
            // Use cached data or fetch new data
            let data = keyData;
            if (!data || Date.now() - lastFetch > 60000) { // 1 minute cache
                data = await fetchKeyData();
            }

            if (!data || !data.success) {
                throw new Error('Failed to get key data');
            }

            const embed = new EmbedBuilder()
                .setColor(0x5865F2)
                .setTitle('🔑 KEYSYS Daily Key')
                .setDescription('Your daily authentication key')
                .addFields(
                    { name: '📅 Valid Date', value: data.keyDate, inline: true },
                    { name: '🔑 Your Key', value: `\`${data.dailyKey}\``, inline: true },
                    { name: '⏰ Next Key Change', value: `<t:${Math.floor(new Date(data.nextKeyChange).getTime() / 1000)}:R>`, inline: false }
                )
                .setFooter({ text: 'Key changes daily at midnight UTC' })
                .setTimestamp();

            await interaction.editReply({ embeds: [embed] });
            console.log(`🔑 Key delivered to ${interaction.user.tag}`);

        } catch (error) {
            console.error('Error fetching key:', error);
            await interaction.editReply({
                content: '❌ Failed to get key from server. Please try again later.',
            });
        }
    }

    if (interaction.commandName === 'keyrefresh') {
        try {
            const newData = await fetchKeyData();
            if (newData && newData.success) {
                await interaction.editReply({
                    content: '✅ Key data refreshed successfully!'
                });
            } else {
                throw new Error('Refresh failed');
            }
        } catch (error) {
            await interaction.editReply({
                content: '❌ Failed to refresh key data.'
            });
        }
    }
});

// Bot startup
bot.once('ready', async () => {
    console.log(`🤖 Logged in as ${bot.user.tag}!`);
    console.log(`📊 Serving ${bot.guilds.cache.size} servers`);
    
    // Fetch initial key data
    await fetchKeyData();
    
    // Register commands
    await registerCommands();
    
    console.log('🚀 Bot is ready!');
});

// Error handling
bot.on('error', (error) => {
    console.error('🚨 Discord bot error:', error);
});

// Login to Discord
bot.login(process.env.DISCORD_BOT_TOKEN);

// Export for Vercel
module.exports = (req, res) => {
    res.status(200).json({ 
        status: 'Bot is running', 
        keyData: keyData,
        lastFetch: lastFetch 
    });
};
