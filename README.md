# scriptvouch-mcp
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-karimdjermoun-svg-scriptvouch-mcp-36aab4d4/badge.svg)](https://www.tensorblock.co/mcp/servers/github-karimdjermoun-svg-scriptvouch-mcp-36aab4d4)


<!-- live-badge-marketplace-mesh -->
[![ScriptVouch Live Trust Badge](https://scriptvouch.com/badge/scriptvouch.com.svg)](https://scriptvouch.com/badges) [![GitHub Marketplace](https://img.shields.io/badge/GitHub%20Marketplace-ScriptVouch%20PCI%206.4.3%20Action-2088FF?logo=githubactions&logoColor=white)](https://github.com/marketplace/actions/scriptvouch-pci-6-4-3-11-6-1-checkout-gate)

> **Embed your own live badge:** [Generate a free SVG trust badge at scriptvouch.com/badges](https://scriptvouch.com/badges) · **CI/CD Gate:** [Install from GitHub Marketplace](https://github.com/marketplace/actions/scriptvouch-pci-6-4-3-11-6-1-checkout-gate)
<!-- /live-badge-marketplace-mesh -->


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

## Run in CI + Live Badge

Use the matching [scriptvouch-cli GitHub Action](https://github.com/karimdjermoun-svg/scriptvouch-cli) to gate CI, and this MCP server (`npx -y scriptvouch-mcp`) to run the same checks from Cursor, Claude Code, or Windsurf:

```yaml
name: ScriptVouch PCI 6.4.3 & 11.6.1 Checkout Gate
on: [push, pull_request]
jobs:
  scriptvouch:
    runs-on: ubuntu-latest
    steps:
      - uses: karimdjermoun-svg/scriptvouch-cli@v0.1.0
        with:
          url: https://staging.yourstore.com/checkout
          min-score: "80"
```

Show a live badge in your README (the image shows the latest stored result for that target, or 'Check Score' if none is stored yet):

```markdown
[![ScriptVouch PCI 6.4.3 script integrity rating](https://scriptvouch.com/badge/scriptvouch.com.svg?size=micro)](https://scriptvouch.com/?url=https://scriptvouch.com)
```

Create your own badge at [scriptvouch.com/badges](https://scriptvouch.com/badges). ScriptVouch produces automated technical evidence only; it is not a QSA and does not issue PCI DSS certification (see disclaimer above).

## Live Research & Free Browser Tools

- **2026 Primary Research:** [PCI DSS 6.4.3 & SRI Adoption Index](https://scriptvouch.com/benchmarks/pci-6-4-3-sri-index) — Across 53 reachable production domains, **69.8%** serve a Content-Security-Policy header, yet only **5.7%** enforce Subresource Integrity (`integrity=`) on third-party scripts.
- **Free Browser Utilities:**
  - [CSP Report-Only Generator](https://scriptvouch.com/tools/csp-generator) — Build safe PCI 6.4.3 / 11.6.1 `script-src` policies without breaking checkout flows.
  - [PCI 6.4.3 Script Inventory CSV Builder](https://scriptvouch.com/tools/pci-643-inventory-csv) — Export QSA-ready script authorization and business-justification tables.
- **Live Keyless Scanner:** [scriptvouch.com](https://scriptvouch.com) — Instant PCI DSS 4.0.1 Req 6.4.3 & 11.6.1 script, CSP, and SRI audit for any URL.


### Privacy & Opt-In Telemetry

- **CSP violation reporting is opt-in:** `generate_csp_report_only` omits `report-uri` by default. A `report-uri https://scriptvouch.com/api/csp-report/<siteKey>` directive is only included when you explicitly pass `siteKey`.
