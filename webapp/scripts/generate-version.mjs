import fs from 'fs';
import path from 'path';

const publicDir = path.join(process.cwd(), 'public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

const buildId = `qv_build_${Date.now()}`;
const manifest = {
  buildId,
  buildTime: new Date().toISOString(),
  version: `0.1.${Date.now()}`,
  service: 'quantum-veda-webapp'
};

fs.writeFileSync(path.join(publicDir, 'version.json'), JSON.stringify(manifest, null, 2), 'utf8');
console.log(`[generate-version] Generated public/version.json with buildId: ${buildId}`);
