// Sandbox entrypoint: copy PREDICTED.json to /output.
import { copyFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
const botDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
copyFileSync(join(botDir, 'PREDICTED.json'), join(outDir, 'PREDICTED.json'));
console.log('PREDICTED.json copied');
