import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const webappDir = path.resolve(__dirname, '..');

const SOURCE_IMAGE = 'C:/Users/divya/.gemini/antigravity/brain/b79a2e1a-ef25-4011-bf5b-4503260f53fc/.user_uploaded/media_1793465849445_2a2af824.jpg';

// Helper to create multi-resolution ICO file
function createIco(pngBuffers) {
  const count = pngBuffers.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // ICO format
  header.writeUInt16LE(count, 4); // count of images

  let offset = 6 + count * 16;
  const entries = [];

  for (const img of pngBuffers) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(img.width >= 256 ? 0 : img.width, 0);
    entry.writeUInt8(img.height >= 256 ? 0 : img.height, 1);
    entry.writeUInt8(0, 2); // color count
    entry.writeUInt8(0, 3); // reserved
    entry.writeUInt16LE(1, 4); // planes
    entry.writeUInt16LE(32, 6); // bpp
    entry.writeUInt32LE(img.buffer.length, 8); // size
    entry.writeUInt32LE(offset, 12); // offset
    entries.push(entry);
    offset += img.buffer.length;
  }

  return Buffer.concat([header, ...entries, ...pngBuffers.map((i) => i.buffer)]);
}

async function main() {
  console.log('Generating Quantum Veda Brand Assets from:', SOURCE_IMAGE);

  if (!fs.existsSync(SOURCE_IMAGE)) {
    throw new Error(`Source image not found at ${SOURCE_IMAGE}`);
  }

  // 1. Extract and normalize the circular emblem
  // Original is 1024x1024, badge is centered around (512, 505) with outer rim ~400px radius
  const extracted = await sharp(SOURCE_IMAGE)
    .extract({ left: 118, top: 101, width: 788, height: 808 })
    .resize(800, 800, { fit: 'fill', kernel: 'lanczos3' })
    .png()
    .toBuffer();

  const circleMask = Buffer.from(
    '<svg width="800" height="800"><circle cx="400" cy="400" r="396" fill="#ffffff"/></svg>'
  );

  // High-res transparent masked circular badge (800x800)
  const circularBadge800 = await sharp(extracted)
    .composite([{ input: circleMask, blend: 'dest-in' }])
    .png()
    .toBuffer();

  // 2. Generate Favicon & App Icons
  console.log('1/4 Generating Webapp Icons & Favicons...');

  // 512x512 Icon
  const icon512 = await sharp(circularBadge800)
    .resize(512, 512, { kernel: 'lanczos3' })
    .png()
    .toBuffer();

  // 180x180 Apple Touch Icon with solid obsidian background
  const appleSvgBg = Buffer.from(`
    <svg width="180" height="180">
      <rect width="180" height="180" fill="#000000"/>
    </svg>
  `);
  const appleBadge = await sharp(circularBadge800)
    .resize(164, 164, { kernel: 'lanczos3' })
    .png()
    .toBuffer();

  const appleIcon180 = await sharp(appleSvgBg)
    .composite([{ input: appleBadge, left: 8, top: 8 }])
    .png()
    .toBuffer();

  // 48x48, 32x32, 16x16 for ICO
  const icon48 = await sharp(circularBadge800)
    .resize(48, 48, { kernel: 'lanczos3' })
    .png()
    .toBuffer();

  const icon32 = await sharp(circularBadge800)
    .resize(32, 32, { kernel: 'lanczos3' })
    .png()
    .toBuffer();

  const icon16 = await sharp(circularBadge800)
    .resize(16, 16, { kernel: 'lanczos3' })
    .png()
    .toBuffer();

  // Multi-resolution ICO
  const icoBuffer = createIco([
    { width: 48, height: 48, buffer: icon48 },
    { width: 32, height: 32, buffer: icon32 },
    { width: 16, height: 16, buffer: icon16 },
  ]);

  // Write icons to targets
  const iconTargets = [
    { p: path.join(webappDir, 'src/app/icon.png'), b: icon512 },
    { p: path.join(webappDir, 'public/icon.png'), b: icon512 },
    { p: path.join(webappDir, 'src/app/apple-icon.png'), b: appleIcon180 },
    { p: path.join(webappDir, 'public/apple-icon.png'), b: appleIcon180 },
    { p: path.join(webappDir, 'src/app/favicon.png'), b: icon32 },
    { p: path.join(webappDir, 'public/favicon.png'), b: icon32 },
    { p: path.join(webappDir, 'src/app/favicon.ico'), b: icoBuffer },
    { p: path.join(webappDir, 'public/favicon.ico'), b: icoBuffer },
  ];

  for (const t of iconTargets) {
    fs.mkdirSync(path.dirname(t.p), { recursive: true });
    fs.writeFileSync(t.p, t.b);
    console.log(`  ✓ Written: ${path.relative(webappDir, t.p)} (${t.b.length} bytes)`);
  }

  // 3. Update public/images/logo.png
  console.log('2/4 Updating public/images/logo.png...');
  const logoPath = path.join(webappDir, 'public/images/logo.png');
  const logoBackupPath = path.join(webappDir, 'public/images/logo.old.png');
  if (fs.existsSync(logoPath) && !fs.existsSync(logoBackupPath)) {
    fs.copyFileSync(logoPath, logoBackupPath);
    console.log(`  ✓ Backed up original logo to ${path.relative(webappDir, logoBackupPath)}`);
  }
  fs.writeFileSync(logoPath, icon512);
  console.log(`  ✓ Written: ${path.relative(webappDir, logoPath)}`);

  // 4. Generate 1200x630 OpenGraph / Google Card Image
  console.log('3/4 Generating 1200x630 OpenGraph / Google Card Asset...');
  const emblemCardSize = 310;
  const emblemCardResized = await sharp(circularBadge800)
    .resize(emblemCardSize, emblemCardSize, { kernel: 'lanczos3' })
    .png()
    .toBuffer();

  const emblemX = Math.round((1200 - emblemCardSize) / 2); // 445
  const emblemY = 74;

  const cardSvg = Buffer.from(`
    <svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <!-- Atmospheric plasma aura behind the emblem -->
        <radialGradient id="plasmaGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#FF3B1F" stop-opacity="0.30"/>
          <stop offset="35%" stop-color="#D97757" stop-opacity="0.14"/>
          <stop offset="65%" stop-color="#FF3B1F" stop-opacity="0.05"/>
          <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="vignette" cx="50%" cy="50%" r="70%">
          <stop offset="0%" stop-color="#0a0a0a" stop-opacity="0.3"/>
          <stop offset="60%" stop-color="#020202" stop-opacity="0.8"/>
          <stop offset="100%" stop-color="#000000" stop-opacity="1"/>
        </radialGradient>
      </defs>

      <!-- Background: OLED Obsidian Void -->
      <rect width="1200" height="630" fill="#020202"/>
      <rect width="1200" height="630" fill="url(#vignette)"/>

      <!-- Ambient event horizon aura behind the emblem -->
      <circle cx="600" cy="229" r="270" fill="url(#plasmaGlow)"/>

      <!-- Orbital dashed hairline guide rings -->
      <circle cx="600" cy="229" r="195" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="1" stroke-dasharray="5,7"/>
      <circle cx="600" cy="229" r="225" fill="none" stroke="rgba(255,59,31,0.24)" stroke-width="1" stroke-dasharray="3,10"/>

      <!-- Tactical Hairline Border Frame -->
      <rect x="28" y="28" width="1144" height="574" fill="none" stroke="rgba(255,255,255,0.10)" stroke-width="1" rx="4"/>

      <!-- Tactile Plasma Orange L-Brackets (Directive 03 / Child Directives) -->
      <!-- Top-Left -->
      <path d="M 28 54 L 28 28 L 54 28" fill="none" stroke="#FF3B1F" stroke-width="3" stroke-linecap="square"/>
      <!-- Top-Right -->
      <path d="M 1146 28 L 1172 28 L 1172 54" fill="none" stroke="#FF3B1F" stroke-width="3" stroke-linecap="square"/>
      <!-- Bottom-Left -->
      <path d="M 28 576 L 28 602 L 54 602" fill="none" stroke="#FF3B1F" stroke-width="3" stroke-linecap="square"/>
      <!-- Bottom-Right -->
      <path d="M 1146 602 L 1172 602 L 1172 576" fill="none" stroke="#FF3B1F" stroke-width="3" stroke-linecap="square"/>

      <!-- Telemetry Metadata (Widescreen Margins) -->
      <!-- Top Left -->
      <text x="56" y="60" font-family="'Consolas', 'Courier New', monospace" font-size="11" font-weight="600" fill="rgba(255,255,255,0.45)" letter-spacing="2">SYS_NODE • VEDA_HORIZON</text>
      <!-- Top Right -->
      <text x="1144" y="60" text-anchor="end" font-family="'Consolas', 'Courier New', monospace" font-size="11" font-weight="600" fill="rgba(255,255,255,0.45)" letter-spacing="2">MISSION_CONTROL • 2026</text>
      <!-- Bottom Left -->
      <text x="56" y="582" font-family="'Consolas', 'Courier New', monospace" font-size="11" font-weight="600" fill="rgba(255,255,255,0.45)" letter-spacing="2">AEROSPACE &amp; PROPULSION</text>
      <!-- Bottom Right -->
      <text x="1144" y="582" text-anchor="end" font-family="'Consolas', 'Courier New', monospace" font-size="11" font-weight="700" fill="#FF3B1F" letter-spacing="2">STATUS • ONLINE</text>

      <!-- Center Typography: High Contrast, Editorial + Tactical -->
      <!-- Main Brand Headline -->
      <text x="600" y="438" text-anchor="middle" font-family="'Segoe UI', -apple-system, 'Helvetica Neue', Arial, sans-serif" font-weight="800" font-size="36" fill="#FFFFFF" letter-spacing="7">THE QUANTUM VEDA</text>

      <!-- Tagline with centered bullets (comfortably fitted in 1:1 square crop) -->
      <text x="600" y="478" text-anchor="middle" font-family="'Segoe UI', -apple-system, 'Helvetica Neue', Arial, sans-serif" font-weight="500" font-size="13.5" fill="#E2E8F0" letter-spacing="2.8">AEROSPACE RESEARCH • SATELLITE MISSIONS • EXPLORATION</text>

      <!-- Technical CTA Pill / Bracketed domain -->
      <g transform="translate(470, 512)">
        <rect width="260" height="38" rx="6" fill="#0A0A0A" stroke="#FF3B1F" stroke-width="1.5" stroke-opacity="0.85"/>
        <text x="130" y="24" text-anchor="middle" font-family="'Consolas', 'Courier New', monospace" font-weight="700" font-size="13" fill="#FF3B1F" letter-spacing="3">[ QUANTUMVEDA.IN ]</text>
      </g>
    </svg>
  `);

  const cardBackground = await sharp(cardSvg)
    .png()
    .toBuffer();

  const finalOgCard = await sharp(cardBackground)
    .composite([
      {
        input: emblemCardResized,
        left: emblemX,
        top: emblemY,
      },
    ])
    .png({ quality: 95, compressionLevel: 9 })
    .toBuffer();

  const ogTargets = [
    path.join(webappDir, 'public/og-image.png'),
    path.join(webappDir, 'src/app/opengraph-image.png'),
    path.join(webappDir, 'public/images/og-banner.png'),
  ];

  for (const ogPath of ogTargets) {
    fs.mkdirSync(path.dirname(ogPath), { recursive: true });
    fs.writeFileSync(ogPath, finalOgCard);
    console.log(`  ✓ Written: ${path.relative(webappDir, ogPath)} (${finalOgCard.length} bytes)`);
  }

  console.log('4/4 Brand assets successfully generated!');
}

main().catch((err) => {
  console.error('Fatal error generating brand assets:', err);
  process.exit(1);
});
