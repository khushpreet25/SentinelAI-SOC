import mongoose from 'mongoose';
import { env } from './env.js';
export async function connectDb() {
  try { await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 5000 }); console.log('MongoDB connected'); }
  catch (e) { console.error(`\nCannot connect to MongoDB at ${env.mongoUri}\n-> Start MongoDB (or use docker compose up -d) or set MONGO_URI in backend/.env\n`); process.exit(1); }
}
