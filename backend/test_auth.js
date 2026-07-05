const mongoose = require('mongoose');
require('dotenv').config();
mongoose.connect(process.env.MONGODB_URI).then(async () => {
    const Licence = require('./models/Licence');
    const User = require('./models/User');
    const auth = require('./middleware/auth');
    console.log(auth);
    process.exit(0);
}).catch(console.error);
