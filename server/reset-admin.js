import 'dotenv/config';
import mongoose from 'mongoose';
import User from './models/User.js';

if (!process.env.MONGODB_URI || !process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
  throw new Error('Set MONGODB_URI, ADMIN_EMAIL, and a new ADMIN_PASSWORD in .env first.');
}

await mongoose.connect(process.env.MONGODB_URI, { dbName: 'foodlink' });
try {
  const email = process.env.ADMIN_EMAIL.toLowerCase().trim();
  const user = await User.findOne({ email });
  if (!user || user.role !== 'admin') {
    throw new Error('No Admin account was found for ADMIN_EMAIL. Run npm run seed first.');
  }
  user.password = process.env.ADMIN_PASSWORD;
  await user.save();
  console.log('FoodLink Admin password updated successfully.');
} finally {
  await mongoose.disconnect();
}
