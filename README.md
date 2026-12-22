# scriptvouch-mcp

Zero-dependency stdio **Model Context Protocol (MCP)** server for **PCI DSS v4.0.1 Requirements 6.4.3 & 11.6.1** payment-page script, CSP, and SRI verification. Built for Cursor, Claude Code, Windsurf, and AI coding agents.

> **Disclaimer:** Technical pre-audit evidence only — ScriptVouch is not a QSA and does not issue legal PCI DSS certification.

## Tools Exposed
1. `check_pci_scripts` — 16-rule PCI 6.4.3 & 11.6.1 audit via `GET https://scriptvouch.com/api/check?url=&ref=mcp`
2. `generate_csp_report_only` — Builds a hardened `Content-Security-Policy-Report-Only` header (live URL or offline origins)
3. `get_sri_guidance` — Audits SHA-384/SHA-256 SRI eligibility and warns against statically pinning dynamic scripts (`js.stripe.com/v3/`, GTM)

## Cursor / Claude Code Config
```json
{
  "mcpServers": {
    "scriptvouch": {
      "command": "npx",
      "args": ["-y", "scriptvouch-mcp"]
    }
  }
}
```
