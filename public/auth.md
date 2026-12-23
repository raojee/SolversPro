---
title: SolversPro Agent Access & Discovery Policy
version: 1.1.0
last_updated: 2026-12-23
issuer: https://solverspro.com
docs: https://solverspro.com/docs/
contact: support@solverspro.com
---

# SolversPro Agent Access & Discovery (auth.md)

This document describes current programmatic access and discovery mechanisms for AI assistants, crawlers, and automated tools interacting with SolversPro.

## Current Access Model

- **Public Utilities & Calculators**: 100% free, client-side, and require **no authentication**, API keys, or user accounts.
- **AI Multi-Step Solver Endpoint (`POST /api/solve`)**: Public REST text-streaming endpoint accepting JSON `{ "prompt": "..." }` (and optional base64 `image`). No OAuth 2.0 or JWT bearer authentication is currently issued or required; fair-use limits apply.
- **In-Browser WebMCP Tools**: Client-side tools are exposed on browser pages via `/scripts/webmcp.js` (`window.__solverspro_webmcp_tools`).

## Discovery Endpoints

- **LLM Directory**: [/llms.txt](https://solverspro.com/llms.txt) and [/llms-full.txt](https://solverspro.com/llms-full.txt)
- **OpenAPI 3.1 Specification**: [/api/openapi.json](https://solverspro.com/api/openapi.json)
- **API Catalog (RFC 9727)**: [/.well-known/api-catalog](https://solverspro.com/.well-known/api-catalog)
- **AI Resource Catalog**: [/.well-known/ai-catalog.json](https://solverspro.com/.well-known/ai-catalog.json)
- **Agent Skills Discovery Index**: [/.well-known/agent-skills/index.json](https://solverspro.com/.well-known/agent-skills/index.json)

## Recommended Agent Request Format

Autonomous agents calling `/api/solve` should send an identifying `User-Agent` header:

```http
POST /api/solve HTTP/1.1
Host: solverspro.com
Content-Type: application/json
User-Agent: MyAgent/1.0 (+https://example.com/bot)

{
  "prompt": "Solve 2x^2 + 5x - 3 = 0"
}
```

## Contact
For higher-volume integration or partnership inquiries, contact `support@solverspro.com` or visit [solverspro.com/contact/](https://solverspro.com/contact/).
