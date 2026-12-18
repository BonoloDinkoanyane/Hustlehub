require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('../models/User');

// not an API route, so no request can ever create an admin
async function seedAdmin() {
  const { MONGO_URI, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD in .env first.');
    process.exit(1);
  }

  await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  try {
    const email = ADMIN_EMAIL.toLowerCase();

    if (await User.findOne({ email })) {
      console.log('An account with that email already exists.');
      return;
    }

    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);

    await User.create({ email, passwordHash, role: 'admin' });
    
    console.log(`Admin created: ${email}`);
  } finally {
    await mongoose.disconnect();
  }
}

seedAdmin().catch((err) => {
  console.error('Seeding failed:', err.message);
  process.exit(1);
});