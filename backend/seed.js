/**
 * Seed script – creates / updates the platform owner account.
 * Run: node seed.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

const {
  MONGODB_URI,
  PLATFORM_OWNER_MOBILE,
  PLATFORM_OWNER_PASSWORD,
  PLATFORM_OWNER_NAME,
  PLATFORM_OWNER_EMAIL,
} = process.env;

async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB:', MONGODB_URI);

  // Check if already exists
  let user = await User.findOne({ mobileNumber: PLATFORM_OWNER_MOBILE });

  if (user) {
    // Update password in case it changed
    user.password = PLATFORM_OWNER_PASSWORD;   // pre-save hook will hash it
    user.name     = PLATFORM_OWNER_NAME  || user.name;
    user.email    = PLATFORM_OWNER_EMAIL || user.email;
    user.role     = 'admin';
    user.isActive = true;
    await user.save();
    console.log(`✓ Platform owner updated  (mobile: ${PLATFORM_OWNER_MOBILE})`);
  } else {
    await User.create({
      name:         PLATFORM_OWNER_NAME  || 'Platform Owner',
      mobileNumber: PLATFORM_OWNER_MOBILE,
      email:        PLATFORM_OWNER_EMAIL || 'owner@example.com',
      password:     PLATFORM_OWNER_PASSWORD,
      role:         'admin',
      isActive:     true,
      licenceId:    null,
    });
    console.log(`✓ Platform owner created  (mobile: ${PLATFORM_OWNER_MOBILE})`);
  }

  await mongoose.disconnect();
  console.log('Done.');
}

seed().catch(err => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
