const mongoose = require('mongoose');
require('dotenv').config();
mongoose.connect(process.env.MONGODB_URI).then(async () => {
    const User = require('./models/User');
    const users = await User.find();
    console.log('Users count:', users.length);
    console.log(users);
    process.exit(0);
}).catch(console.error);
