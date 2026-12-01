import { createApp } from './app.js';
import { config } from './config.js';
import { pool } from './db.js';
import { migrate } from './migrate.js';
import { settleClubs } from './services/clubs.js';
import { releaseStale } from './services/payments.js';

await migrate();
const app = createApp();
const srv = app.listen(config.port, () => console.log(`Prakriti API on :${config.port} (${config.env})`));
// lightweight background jobs (no Redis needed at this scale): close expired clubs, free abandoned checkouts
const jobs = setInterval(() => { settleClubs().catch((e) => console.error('settleClubs', e)); releaseStale().catch((e) => console.error('releaseStale', e)); }, 60_000);
const stop = () => { clearInterval(jobs); srv.close(() => pool.end().then(() => process.exit(0))); };
process.on('SIGTERM', stop); process.on('SIGINT', stop);
