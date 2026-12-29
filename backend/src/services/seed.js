import bcrypt from 'bcryptjs';
import { User } from '../models/index.js';
import { env } from '../config/env.js';
import { seedRules } from './ruleEngine.js';

export async function seedDefaults() {
  await seedRules();
  if ((await User.countDocuments()) === 0) {
    await User.create([
      { name: 'SOC Admin', email: env.seed.adminEmail, passwordHash: await bcrypt.hash(env.seed.adminPassword, 10), role: 'admin' },
      { name: 'SOC Analyst', email: env.seed.analystEmail, passwordHash: await bcrypt.hash(env.seed.analystPassword, 10), role: 'analyst' },
    ]);
    console.log(`Created demo users: ${env.seed.adminEmail} (admin) and ${env.seed.analystEmail} (analyst). Change these passwords!`);
  }
}
