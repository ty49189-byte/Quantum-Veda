import fs from "fs";
import path from "path";

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  for (const file of list) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      results = results.concat(walk(fullPath));
    } else if (fullPath.endsWith(".tsx") || fullPath.endsWith(".ts")) {
      results.push(fullPath);
    }
  }
  return results;
}

const targetDir = path.resolve("webapp/src/app/qv-adm-S1Lb75OQRtC4FH8nlg5AUfS");
const files = walk(targetDir);

const findings = [];

files.forEach((file) => {
  const content = fs.readFileSync(file, "utf8");
  const lines = content.split("\n");

  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (trimmed.startsWith("//") || trimmed.startsWith("/*") || trimmed.startsWith("*")) return;

    // Check double slash in UI strings or JSX
    if (
      (line.includes("//") && !line.includes("://") && !line.includes("//-")) ||
      />\s*\/\/\s*</.test(line)
    ) {
      // make sure it's not a code comment at the end of line
      const commentIdx = line.indexOf("//");
      const beforeComment = line.slice(0, commentIdx);
      if (line.includes(`"//"` ) || line.includes(`'//'` ) || line.includes(`//`) && (line.includes("`") || line.includes('"') || line.includes(">"))) {
        // check if inside string or JSX
        if (/>.*?\/\/.*?</.test(line) || /["'`].*?\/\/.*?["'`]/.test(line)) {
          findings.push({ file, line: idx + 1, rule: "NO_DOUBLE_SLASH", text: trimmed });
        }
      }
    }

    // Check third binding pattern: [ SOMETHING ] in UI
    const bracketMatches = line.match(/\[([A-Z0-9_\s]{2,})\]/g);
    if (bracketMatches) {
      for (const m of bracketMatches) {
        const charBefore = line[line.indexOf(m) - 1];
        if (charBefore !== "-" && charBefore !== ":" && charBefore !== "$") {
          findings.push({ file, line: idx + 1, rule: "NO_BRACKETED_CTA", text: trimmed });
          break;
        }
      }
    }

    // Check sci-fi slop words
    if (/mission control|cadet|cockpit|telemetry/i.test(line)) {
      // Exclude harmless technical comments
      if (!trimmed.startsWith("//") && !trimmed.startsWith("/*")) {
        findings.push({ file, line: idx + 1, rule: "NO_SCI_FI_ROLEPLAY", text: trimmed });
      }
    }
  });
});

console.log(`Audited ${files.length} files. Total findings: ${findings.length}`);
findings.forEach((f) => {
  console.log(`[${f.rule}] ${path.relative(process.cwd(), f.file)}:${f.line} -> ${f.text}`);
});
