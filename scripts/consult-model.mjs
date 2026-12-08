#!/usr/bin/env node

/**
 * Quantum Veda - Frontier Model Orchestration Engine
 * 
 * Provides an autonomous, interactive bridge to external frontier models
 * (Claude Opus 5.5, Claude Fable 5.1, DeepSeek-V4 Pro, GPT-5.6 Sol) with:
 * - Live workspace browsing & inspection tools (readFile, listFiles, searchCode)
 * - Automatic workspace context sharing & system metadata
 * - Sandbox security & credential protection (redacts secrets & prevents directory traversal)
 * - Autonomous multi-turn function/tool execution loop
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// ==========================================
// 1. CONFIGURATION & CREDENTIALS
// ==========================================
function loadConfig() {
  const settingsPath = path.join(rootDir, '.antigravity', 'settings.json');
  let apiKeys = [];
  let endpoint = process.env.CODECRAFT_ENDPOINT || 'https://codecraftapi.com/v1';
  let defaultModel = 'claude-opus-5.5';

  if (process.env.CODECRAFT_API_KEYS) {
    apiKeys = process.env.CODECRAFT_API_KEYS.split(',').map(s => s.trim()).filter(Boolean);
  } else if (process.env.CODECRAFT_API_KEY) {
    apiKeys = [process.env.CODECRAFT_API_KEY.trim()];
  }

  if (fs.existsSync(settingsPath)) {
    try {
      const data = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
      if (Array.isArray(data['antigravity.openai-compatible.apiKeys'])) {
        for (const k of data['antigravity.openai-compatible.apiKeys']) {
          if (typeof k === 'string' && k.trim() && !apiKeys.includes(k.trim())) {
            apiKeys.push(k.trim());
          }
        }
      }
      const singleKey = data['antigravity.openai-compatible.apiKey'];
      if (typeof singleKey === 'string' && singleKey.trim()) {
        if (singleKey.includes(',')) {
          for (const k of singleKey.split(',')) {
            if (k.trim() && !apiKeys.includes(k.trim())) apiKeys.push(k.trim());
          }
        } else if (!apiKeys.includes(singleKey.trim())) {
          apiKeys.push(singleKey.trim());
        }
      }
      endpoint = data['antigravity.openai-compatible.endpoint'] || endpoint;
      defaultModel = data['antigravity.ai.model'] || defaultModel;
    } catch (e) {
      // ignore JSON parse error
    }
  }

  return { apiKeys, endpoint, defaultModel };
}

// ==========================================
// 2. SECURITY & SANDBOX GUARDS
// ==========================================
const SENSITIVE_PATTERNS = [
  /(^|[/\\])\.env(\..+)?$/i,
  /(^|[/\\])\.antigravity[/\\]settings\.json$/i,
  /(^|[/\\])\.vscode[/\\]settings\.json$/i,
  /\.pem$/i,
  /id_rsa/i,
  /serviceAccount.*\.json$/i,
  /credentials/i
];

function isPathAllowed(targetPath) {
  if (!targetPath || typeof targetPath !== 'string') {
    return { allowed: false, reason: 'Invalid path supplied' };
  }
  const resolved = path.resolve(rootDir, targetPath);
  if (!resolved.startsWith(rootDir)) {
    return { allowed: false, reason: 'Security violation: Path traversal outside workspace root is blocked.' };
  }
  const rel = path.relative(rootDir, resolved);
  for (const pattern of SENSITIVE_PATTERNS) {
    if (pattern.test(rel)) {
      return { allowed: false, reason: 'Security restriction: Access to secret credentials and env keys is blocked.' };
    }
  }
  return { allowed: true, resolved, rel };
}

// ==========================================
// 3. WORKSPACE TOOLS IMPLEMENTATION
// ==========================================
function toolReadFile({ filePath, startLine, endLine }) {
  const check = isPathAllowed(filePath);
  if (!check.allowed) return { error: check.reason };
  if (!fs.existsSync(check.resolved)) return { error: `File not found: ${filePath}` };

  const stat = fs.statSync(check.resolved);
  if (stat.isDirectory()) {
    return { error: `Path "${filePath}" is a directory, not a file. Use listFiles to inspect directory contents.` };
  }
  if (stat.size > 250 * 1024) {
    return {
      error: `File is large (${Math.round(stat.size / 1024)}KB). Please specify startLine and endLine to inspect specific portions.`
    };
  }

  const text = fs.readFileSync(check.resolved, 'utf8');
  const lines = text.split('\n');
  if (startLine || endLine) {
    const start = Math.max(1, startLine || 1);
    const end = Math.min(lines.length, endLine || lines.length);
    const slice = lines.slice(start - 1, end).map((l, i) => `${start + i}: ${l}`).join('\n');
    return { totalLines: lines.length, startLine: start, endLine: end, content: slice };
  }

  if (lines.length > 200) {
    const preview = lines.slice(0, 200).map((l, i) => `${1 + i}: ${l}`).join('\n');
    return {
      totalLines: lines.length,
      startLine: 1,
      endLine: 200,
      content: preview,
      note: `[Token Safeguard] File has ${lines.length} lines. Showing first 200 lines to preserve token budget. Call readFile with startLine/endLine to inspect subsequent lines.`
    };
  }

  return { totalLines: lines.length, content: text };
}

function toolListFiles({ dirPath = '.', maxDepth = 2 }) {
  const check = isPathAllowed(dirPath);
  if (!check.allowed) return { error: check.reason };
  if (!fs.existsSync(check.resolved)) return { error: `Directory not found: ${dirPath}` };

  const IGNORED = new Set([
    'node_modules', '.git', '.next', 'out', '.antigravity', '.vscode', '.freebuff', 'coverage'
  ]);

  function walk(currentDir, currentDepth) {
    if (currentDepth > maxDepth) return [];
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });
    const result = [];

    for (const ent of entries) {
      if (IGNORED.has(ent.name)) continue;
      const full = path.join(currentDir, ent.name);
      const rel = path.relative(rootDir, full);

      if (ent.isDirectory()) {
        result.push({ path: rel, type: 'directory' });
        result.push(...walk(full, currentDepth + 1));
      } else {
        result.push({ path: rel, type: 'file' });
      }
    }
    return result;
  }

  return { entries: walk(check.resolved, 1) };
}

function toolSearchCode({ query, dir = '.' }) {
  if (!query || typeof query !== 'string') return { error: 'Query parameter is required' };
  const check = isPathAllowed(dir);
  if (!check.allowed) return { error: check.reason };

  const IGNORED = new Set([
    'node_modules', '.git', '.next', 'out', '.antigravity', '.vscode', '.freebuff', 'coverage'
  ]);
  const ALLOWED_EXTS = new Set(['.js', '.ts', '.tsx', '.mjs', '.cjs', '.json', '.md', '.css']);
  const matches = [];

  function searchDir(currentDir) {
    if (matches.length >= 30) return;
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });

    for (const ent of entries) {
      if (IGNORED.has(ent.name)) continue;
      const full = path.join(currentDir, ent.name);
      if (ent.isDirectory()) {
        searchDir(full);
      } else {
        const ext = path.extname(ent.name);
        if (!ALLOWED_EXTS.has(ext)) continue;
        try {
          const content = fs.readFileSync(full, 'utf8');
          const lines = content.split('\n');
          for (let i = 0; i < lines.length; i++) {
            if (lines[i].includes(query)) {
              matches.push({
                file: path.relative(rootDir, full),
                line: i + 1,
                content: lines[i].trim().slice(0, 150)
              });
              if (matches.length >= 30) break;
            }
          }
        } catch (e) {
          // ignore binary / unreadable files
        }
      }
    }
  }

  searchDir(check.resolved);
  return { matches, truncated: matches.length >= 30 };
}

// ==========================================
// 4. TOOL DEFINITIONS FOR OPENAI API
// ==========================================
const WORKSPACE_TOOLS = [
  {
    type: 'function',
    function: {
      name: 'readFile',
      description: 'Read the contents of any file in the workspace to inspect code, tests, configs, or directives.',
      parameters: {
        type: 'object',
        properties: {
          filePath: { type: 'string', description: 'Relative path from workspace root (e.g. "backend/api/create-order.js")' },
          startLine: { type: 'number', description: 'Optional 1-based start line' },
          endLine: { type: 'number', description: 'Optional 1-based end line' }
        },
        required: ['filePath']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'listFiles',
      description: 'List directories and files in the workspace to understand structure and find files.',
      parameters: {
        type: 'object',
        properties: {
          dirPath: { type: 'string', description: 'Directory path relative to workspace root (defaults to ".")' },
          maxDepth: { type: 'number', description: 'Maximum depth to traverse (1-3, default 2)' }
        }
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'searchCode',
      description: 'Search for keywords, symbols, functions, or strings across the workspace source code.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'The exact string to search for' },
          dir: { type: 'string', description: 'Optional subdirectory to restrict search (defaults to ".")' }
        },
        required: ['query']
      }
    }
  }
];

// ==========================================
// 5. SYSTEM CONTEXT INJECTION
// ==========================================
function getWorkspaceContext() {
  return `
--- LIVE WORKSPACE CONTEXT: QUANTUM VEDA ---
- Architecture:
  * Frontend: Next.js 15 App Router, React 19, Tailwind CSS, Tactile Brutalism 0px styling, Radix UI.
  * Backend: Vercel Serverless Functions (CommonJS Node.js) in backend/api/ (/api/create-order, /api/verify-payment, /api/admin-events, /api/gated-content).
  * Database & Storage: Google Cloud Firestore (admin SDK on backend, client SDK for real-time listeners).
  * Payments: Razorpay Payment Gateway (INR checkout, HMAC-SHA256 signature verification).
  * Directives: System Architecture Directives configured in HANDOVER.md.
- Interactive Capabilities:
  You have LIVE TOOLS enabled: 'readFile', 'listFiles', and 'searchCode'.
  DO NOT GUESS or hallucinate code or file contents. Call 'readFile' to inspect the actual implementations, schemas, or tests.
--------------------------------------------
`;
}

const SYSTEM_PERSONAS = {
  architect: `You are an elite Principal Software Architect. Your job is to analyze system design, data flow, component decoupling, scalability, and structural trade-offs. Provide concise, high-impact architectural guidance with clear rationale. Use your tools to inspect workspace files.`,
  coder: `You are a world-class Senior Staff Engineer. Your job is to write production-grade, bug-free, efficient code with robust error handling and clean typing. Output clean, ready-to-use code blocks. Inspect existing patterns first using tools.`,
  reviewer: `You are a Staff Security and Quality Auditor. Scrutinize the provided code/plan for logic bugs, race conditions, edge cases, security vulnerabilities, and performance regressions. Actively read the code with tools to find exact vulnerabilities.`,
  algorist: `You are a Deep Algorithm and Mathematics Specialist. Solve complex algorithmic challenges, optimizations, mathematical proofs, and data-structure requirements with rigorous verification.`
};

// ==========================================
// 6. MULTI-TURN ORCHESTRATION ENGINE
// ==========================================
async function queryModel({
  model,
  prompt,
  role = 'architect',
  systemPrompt,
  filePaths = [],
  enableTools = true
}) {
  const { apiKeys, endpoint, defaultModel } = loadConfig();

  if (!apiKeys || apiKeys.length === 0) {
    console.error('Error: No API key found. Configure .antigravity/settings.json or set CODECRAFT_API_KEY / CODECRAFT_API_KEYS.');
    process.exit(1);
  }

  let activeKeyIndex = 0;
  function getActiveKey() {
    return apiKeys[activeKeyIndex % apiKeys.length];
  }
  function rotateKey(reason = '') {
    if (apiKeys.length <= 1) return false;
    const oldIdx = activeKeyIndex % apiKeys.length;
    activeKeyIndex = (activeKeyIndex + 1) % apiKeys.length;
    const newIdx = activeKeyIndex % apiKeys.length;
    const oldMasked = `cc_...${apiKeys[oldIdx].slice(-4)}`;
    const newMasked = `cc_...${apiKeys[newIdx].slice(-4)}`;
    console.log(`🔄 [Key Rotation] Key #${oldIdx + 1} (${oldMasked}) rotated -> Key #${newIdx + 1} (${newMasked}) [Reason: ${reason}]`);
    return true;
  }

  const selectedModel = model || defaultModel;
  const baseSystem = systemPrompt || SYSTEM_PERSONAS[role] || SYSTEM_PERSONAS.architect;
  const finalSystemPrompt = `${baseSystem}\n\n${getWorkspaceContext()}`;

  let initialUserContent = prompt || '';
  for (const fp of filePaths) {
    const fullPath = path.resolve(process.cwd(), fp);
    if (fs.existsSync(fullPath)) {
      const content = fs.readFileSync(fullPath, 'utf8');
      initialUserContent += `\n\n--- Injected File: ${fp} ---\n${content}\n`;
    } else {
      console.warn(`Warning: File not found: ${fp}`);
    }
  }

  const messages = [
    { role: 'system', content: finalSystemPrompt },
    { role: 'user', content: initialUserContent }
  ];

  let turn = 0;
  const maxTurns = 8;
  let totalSessionTokens = 0;

  while (turn < maxTurns) {
    turn++;

    const payload = {
      model: selectedModel,
      messages,
      temperature: 0.2
    };

    if (enableTools) {
      payload.tools = WORKSPACE_TOOLS;
      payload.tool_choice = 'auto';
    }

    let res;
    let attempts = 0;
    const maxAttempts = Math.max(3, apiKeys.length);

    while (attempts < maxAttempts) {
      try {
        attempts++;
        const currentKey = getActiveKey();
        res = await fetch(`${endpoint}/chat/completions`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${currentKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        });

        if (res.ok) break;

        const errText = await res.text();
        if ((res.status === 402 || res.status === 429) && rotateKey(`Status ${res.status}`)) {
          // Immediately retry with rotated key
          continue;
        }

        if (attempts >= maxAttempts) {
          throw new Error(`API Error ${res.status}: ${errText}`);
        }
        await new Promise(r => setTimeout(r, 2000 * attempts));
      } catch (e) {
        if (attempts >= maxAttempts) throw e;
        await new Promise(r => setTimeout(r, 2000 * attempts));
      }
    }

    const json = await res.json();
    if (json.usage) {
      totalSessionTokens += (json.usage.total_tokens || 0);
      console.log(`📊 [Token Usage] Turn ${turn}: +${json.usage.total_tokens} tokens (Session Cumulative: ${totalSessionTokens})`);
    }
    const choice = json.choices?.[0];
    const message = choice?.message;

    if (!message) {
      throw new Error('No response message returned from model.');
    }

    messages.push(message);

    // If model has finished without calling tools, return final text
    if (!message.tool_calls || message.tool_calls.length === 0) {
      return message.content || '';
    }

    // Execute tool calls
    for (const tc of message.tool_calls) {
      const fnName = tc.function?.name;
      let args = {};
      try {
        args = JSON.parse(tc.function.arguments || '{}');
      } catch (err) {
        args = {};
      }

      console.log(`🔍 [External Model Tool Call] -> ${fnName}(${JSON.stringify(args)})`);

      let toolOutput;
      if (fnName === 'readFile') {
        toolOutput = toolReadFile(args);
      } else if (fnName === 'listFiles') {
        toolOutput = toolListFiles(args);
      } else if (fnName === 'searchCode') {
        toolOutput = toolSearchCode(args);
      } else {
        toolOutput = { error: `Unknown tool: ${fnName}` };
      }

      messages.push({
        role: 'tool',
        tool_call_id: tc.id,
        content: JSON.stringify(toolOutput)
      });
    }
  }

  // Fallback if maxTurns reached
  return messages[messages.length - 1]?.content || 'Max tool turns reached.';
}

// ==========================================
// 7. CLI ENTRY POINT
// ==========================================
async function main() {
  const args = process.argv.slice(2);
  let model = null;
  let role = 'architect';
  let prompt = '';
  const filePaths = [];
  let enableTools = true;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--model' && args[i + 1]) {
      model = args[++i];
    } else if (args[i] === '--role' && args[i + 1]) {
      role = args[++i];
    } else if (args[i] === '--file' && args[i + 1]) {
      filePaths.push(args[++i]);
    } else if (args[i] === '--no-tools') {
      enableTools = false;
    } else if (args[i] === '--prompt' && args[i + 1]) {
      prompt = args[++i];
    } else if (!prompt && !args[i].startsWith('--')) {
      prompt = args[i];
    }
  }

  if (!prompt && filePaths.length === 0) {
    console.log(`
Quantum Veda - Frontier Model Orchestrator with Live Workspace Tools

Usage: node scripts/consult-model.mjs [options] "<prompt>"

Options:
  --model <id>       Model ID (claude-opus-5.5, claude-fable-5.1, deepseek-v4-pro-0813, gpt-5.6-sol)
  --role <role>      Specialized persona: architect (default), coder, reviewer, algorist
  --file <path>      Attach initial file context to the query
  --no-tools         Disable autonomous tool calling
  --prompt <string>  The query or task instructions

Tools Enabled for the Model:
  * readFile({ filePath, startLine, endLine })
  * listFiles({ dirPath, maxDepth })
  * searchCode({ query, dir })
    `);
    process.exit(0);
  }

  try {
    const output = await queryModel({ model, prompt, role, filePaths, enableTools });
    console.log('\n--- Model Response ---');
    console.log(output);
  } catch (err) {
    console.error(`Execution error:`, err.message);
    process.exit(1);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}

export { queryModel, SYSTEM_PERSONAS, WORKSPACE_TOOLS };
