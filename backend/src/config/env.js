import dotenv from 'dotenv';
dotenv.config();
export const env = {
  port: process.env.PORT || 5000,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sentinelai',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpires: process.env.JWT_EXPIRES_IN || '8h',
  mlUrl: process.env.ML_URL || 'http://127.0.0.1:8000',
  seed: {
    adminEmail: process.env.SEED_ADMIN_EMAIL || 'admin@sentinel.local', adminPassword: process.env.SEED_ADMIN_PASSWORD || 'Admin@12345',
    analystEmail: process.env.SEED_ANALYST_EMAIL || 'analyst@sentinel.local', analystPassword: process.env.SEED_ANALYST_PASSWORD || 'Analyst@12345',
  },
};
if (!env.jwtSecret || env.jwtSecret.startsWith('change-this')) {
  console.warn('WARNING: JWT_SECRET is not set to a strong value. Edit backend/.env before any real use.');
  env.jwtSecret = env.jwtSecret || 'dev-only-insecure-secret';
}
