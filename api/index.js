const bot = require('./bot');

module.exports = (req, res) => {
    res.status(200).json({ 
        status: 'Discord Key Bot is running ✅',
        timestamp: new Date().toISOString(),
        message: 'Bot is online and ready to serve /key commands'
    });
};
