const mongoose = require('mongoose');
require('dotenv').config();
mongoose.connect(process.env.MONGODB_URI).then(async () => {
    const Licence = require('./models/Licence');
    const licences = await Licence.find();
    console.log('Licences count:', licences.length);
    console.log(licences);
    process.exit(0);
}).catch(console.error);
