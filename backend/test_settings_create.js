const mongoose = require('mongoose');
require('dotenv').config();
mongoose.connect(process.env.MONGODB_URI).then(async () => {
    const Settings = require('./models/Settings');
    try {
        await Settings.create({ licenceId: undefined });
    } catch(e) {
        console.error(e.message);
    }
    process.exit(0);
}).catch(console.error);
