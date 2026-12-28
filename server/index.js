import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), prod = process.env.NODE_ENV === 'production', port = Number(process.env.PORT) || 3001;
try { process.loadEnvFile(path.join(root, '.env')); } catch { /* .env is optional */ }
const password = process.env.ADMIN_PASSWORD || '';
if (!password) console.log('\nOwner page password: owner123, unless you have changed it on the owner page.\nChange it there before you put the website online.\n');
const app = await createApp({ dataDir: process.env.DATA_DIR || path.join(root, 'data'), dist: prod ? path.join(root, 'client/dist') : null, adminPassword: password });
app.listen(port, () => console.log(prod ? `Website: http://localhost:${port}` : `API ready on port ${port}. Open http://localhost:5173`));
