const fetch = require('node-fetch');

async function inspect(domain) {
  console.log(`=== Inspecting ${domain} ===`);
  try {
    const res = await fetch(`https://${domain}/`);
    console.log('HTML status:', res.status);
    const html = await res.text();
    const scripts = html.match(/\/_next\/static\/chunks\/[a-zA-Z0-9_\-\.]+\.js/g) || [];
    console.log('Found chunks in HTML:', scripts.length);
    for (const s of scripts) {
      const chunkUrl = `https://${domain}${s}`;
      const cRes = await fetch(chunkUrl);
      const cText = await cRes.text();
      if (cText.includes('dummy')) {
        console.log(`  ⚠️ CHUNK CONTAINS "dummy": ${chunkUrl}`);
      }
      if (cText.includes('AIzaSyAtPvqakr77i_jGlvC7SoE3kKLsjryhDqI')) {
        console.log(`  ✅ CHUNK CONTAINS REAL API KEY: ${chunkUrl}`);
      }
    }
  } catch (e) {
    console.log('Error inspecting', domain, e.message);
  }
}

async function run() {
  await inspect('quantumveda.web.app');
  await inspect('quantumveda.in');
}

run();
