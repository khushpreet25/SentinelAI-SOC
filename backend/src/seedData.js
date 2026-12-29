// npm run seed:data  -> loads demo scenarios through the REAL pipeline (needs MongoDB + ML service running)
import mongoose from 'mongoose';
import { connectDb } from './config/db.js';
import { seedDefaults } from './services/seed.js';
import { ingestAndDetect } from './services/pipeline.js';
import { buildScenario } from './services/sampleLogs.js';
await connectDb(); await seedDefaults();
for (const s of ['normal_traffic', 'full_attack_story', 'brute_force', 'privilege_escalation']) {
  const r = await ingestAndDetect(buildScenario(s).map((raw) => ({ raw })), { source: 'sample' });
  console.log(s, '->', `${r.accepted} logs, ${r.alertsCreated} new alerts, incidents: ${r.incidents.join(', ') || 'none'}`);
}
await mongoose.disconnect();
