const mongoose = require('mongoose');
require('dotenv').config();
mongoose.connect(process.env.MONGODB_URI).then(async () => {
    const Settings = require('./models/Settings');
    const s = await Settings.find();
    console.log(s);
    process.exit(0);
}).catch(console.error);
