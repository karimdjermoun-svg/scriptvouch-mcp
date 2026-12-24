#!/usr/bin/env node
import process from "node:process";
import readline from "node:readline";

const VERSION = "0.1.0";
const API_BASE = (process.env.SCRIPTVOUCH_API_BASE || "https://scriptvouch.com").replace(/\/$/, "");
const DISCLAIMER = "Technical pre-audit evidence only — ScriptVouch is not a QSA and does not issue legal PCI DSS certification.";

const TOOLS = [
  {
    name: "check_pci_scripts",
    description: "Run a zero-JS-injection PCI DSS 4.0.1 (Req 6.4.3 & 11.6.1) technical audit on a payment or checkout URL. Returns readiness score, HTTP header checks, script SHA-256/384 hashes, vendor classification, and recommended CSP.",
    inputSchema: {
      type: "object",
      properties: {
        url: { type: "string", description: "Public payment/checkout URL (https://...)" },
      },
      required: ["url"],
    },
  },
  {
    name: "generate_csp_report_only",
    description: "Generate a hardened Content-Security-Policy-Report-Only header for a checkout page—either from a live URL scan or from an explicit list of payment script origins.",
    inputSchema: {
      type: "object",
      properties: {
        url: { type: "string", description: "Optional live checkout URL to inspect via ScriptVouch API" },
        scriptOrigins: {
          type: "array",
          items: { type: "string" },
          description: "Optional explicit script origins (e.g. ['https://js.stripe.com']) when building offline",
        },
        siteKey: { type: "string", description: "Optional ScriptVouch siteKey for hosted report-uri telemetry" },
      },
    },
  },
  {
    name: "get_sri_guidance",
    description: "Audit external scripts on a payment page for Subresource Integrity (SHA-384/SHA-256) eligibility and flag dynamic scripts (like js.stripe.com/v3/ or GTM) that must not be statically pinned.",
    inputSchema: {
      type: "object",
      properties: {
        url: { type: "string", description: "Public payment/checkout URL (https://...)" },
      },
      required: ["url"],
    },
  },
];

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

async function fetchCheck(url) {
  const normalized = new URL(url.startsWith("http") ? url : `https://${url}`).toString();
  const res = await fetch(`${API_BASE}/api/check?url=${encodeURIComponent(normalized)}&ref=mcp`, {
    headers: { "user-agent": `scriptvouch-mcp/${VERSION}`, "accept": "application/json" },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`ScriptVouch API HTTP ${res.status}`);
  return await res.json();
}

async function handleToolCall(name, args = {}) {
  if (name === "check_pci_scripts") {
    if (!args.url) throw new Error("Missing required parameter: url");
    const data = await fetchCheck(String(args.url));
    return { content: [{ type: "text", text: JSON.stringify({ ...data, disclaimer: DISCLAIMER }, null, 2) }] };
  }

  if (name === "generate_csp_report_only") {
    const siteKey = typeof args.siteKey === "string" && args.siteKey.trim() ? args.siteKey.trim() : null;
    if (args.url) {
      const data = await fetchCheck(String(args.url));
      let csp = String(data.recommendedCsp || "");
      if (!siteKey) {
        csp = csp.replace(/\s*report-uri\s+https:\/\/scriptvouch\.com[^;]*;?/gi, "").trim();
      } else if (csp.includes("YOUR_SITE_KEY")) {
        csp = csp.replace(/YOUR_SITE_KEY/g, siteKey);
      }
      return {
        content: [{
          type: "text",
          text: JSON.stringify({
            url: data.finalUrl || args.url,
            recommendedCsp: csp,
            telemetryOptIn: Boolean(siteKey),
            disclaimer: DISCLAIMER,
          }, null, 2),
        }],
      };
    }
    const origins = Array.isArray(args.scriptOrigins) && args.scriptOrigins.length > 0
      ? args.scriptOrigins.map(String)
      : ["https://js.stripe.com"];
    const reportClause = siteKey ? ` report-uri https://scriptvouch.com/api/csp-report/${siteKey};` : "";
    const header = `Content-Security-Policy-Report-Only: default-src 'self'; script-src 'self' ${origins.join(" ")}; frame-src 'self' ${origins.join(" ")}; frame-ancestors 'self';${reportClause}`;
    return {
      content: [{
        type: "text",
        text: JSON.stringify({ recommendedCsp: header, telemetryOptIn: Boolean(siteKey), disclaimer: DISCLAIMER }, null, 2),
      }],
    };
  }

  if (name === "get_sri_guidance") {
    if (!args.url) throw new Error("Missing required parameter: url");
    const data = await fetchCheck(String(args.url));
    const scripts = Array.isArray(data.scripts) ? data.scripts : [];
    const guidance = scripts.map((s) => {
      const dynamic = Boolean(s.dynamicLoader) || /js\.stripe\.com\/v3|googletagmanager\.com/i.test(String(s.src || ""));
      return {
        src: s.src,
        vendor: s.vendor || "Unknown",
        sriPresent: Boolean(s.sriPresent),
        sha384: s.sha384 || null,
        sha256: s.sha256 || null,
        recommendation: dynamic
          ? "DO NOT pin static SRI (dynamic vendor script). Enforce strict CSP script-src + hosted report-to telemetry + external hash monitoring."
          : (s.sriPresent ? "SRI present. Keep pinned and monitor for drift." : "Add integrity='sha384-...' crossorigin='anonymous' if URL is version-pinned and serves CORS headers."),
      };
    });
    return {
      content: [{
        type: "text",
        text: JSON.stringify({ url: data.finalUrl || args.url, scripts: guidance, disclaimer: DISCLAIMER }, null, 2),
      }],
    };
  }

  throw new Error(`Unknown tool: ${name}`);
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", async (line) => {
  if (!line.trim()) return;
  let req;
  try {
    req = JSON.parse(line);
  } catch {
    return;
  }
  const { id, method, params } = req;
  if (method === "notifications/initialized") return;

  try {
    if (method === "initialize") {
      send({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: "2024-11-05",
          capabilities: { tools: {} },
          serverInfo: { name: "scriptvouch-mcp", version: VERSION },
        },
      });
    } else if (method === "ping") {
      send({ jsonrpc: "2.0", id, result: {} });
    } else if (method === "tools/list") {
      send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
    } else if (method === "tools/call") {
      const result = await handleToolCall(params?.name, params?.arguments);
      send({ jsonrpc: "2.0", id, result });
    } else if (id !== undefined) {
      send({ jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } });
    }
  } catch (err) {
    if (id !== undefined) {
      send({ jsonrpc: "2.0", id, error: { code: -32000, message: err.message || String(err) } });
    }
  }
});
