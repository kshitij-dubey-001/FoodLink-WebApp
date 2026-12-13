import 'dotenv/config';
import mongoose from 'mongoose';
import User from './models/User.js';

if (!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI before seeding.');
if (!process.env.ADMIN_NAME || !process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
  throw new Error('Set ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD to create the first admin account.');
}
await mongoose.connect(process.env.MONGODB_URI, { dbName: 'foodlink' });
const email = process.env.ADMIN_EMAIL.toLowerCase().trim();
const existing = await User.findOne({ email });
if (existing) {
  console.log(`Admin account already exists for ${email}.`);
} else {
  await User.create({ name: process.env.ADMIN_NAME, email, password: process.env.ADMIN_PASSWORD, role: 'admin' });
  console.log(`Created admin account for ${email}.`);
}
await mongoose.disconnect();
