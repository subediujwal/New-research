# Private AI Memory Workspace — Design and Security Gate

Status: **SPECIFICATION ONLY — NOT IMPLEMENTED, NOT DEPLOYED**

Base branch at creation: `website`
Feature branch: `feat/private-ai-memory-workspace`

## User request

Create a private window/workspace in New Research where durable project memory and recent updates can be stored and revisited, so future ChatGPT sessions can continue the Crypto Live Data Network project without losing context.

## Important boundary

The current New Research application is a public React/TypeScript static site. A hidden route, obscured button, client-side password, or private-looking component does not make content private: frontend code, assets and static JSON can be fetched by anyone. Never bundle private notes into the static build or public audit report catalogue.

“Only ChatGPT can access” cannot be guaranteed as an identity boundary. ChatGPT has no permanent exclusive browser identity or private storage account on this website. The safe design is an owner-controlled private workspace that the owner can access and that ChatGPT can access only when the owner explicitly provides a supported authenticated connection/session. The owner remains in control.

## Functional requirements

- Add a clearly labelled “Private AI Workspace” entry, distinct from public audit reports and market research.
- Show a dated, searchable memory timeline with append/update entries, decisions, verified findings, test results, blockers, branch/commit references and next actions.
- Support export and owner-controlled deletion.
- Keep the canonical project memory in the API repository at `docs/AI_PROJECT_MEMORY.md` until private storage is implemented and proven durable.
- Separate private project memory from public reports, public JSON catalogues and website source bundles.

## Security requirements

- All reads and writes must be authorized server-side. No client-only gate.
- HTTPS only; `Cache-Control: no-store`; prevent search indexing.
- Use a proven owner identity/session mechanism (prefer supported OAuth with verified identity) and deny all unrecognized users. Do not ship passwords, OAuth client secrets, bearer tokens, MCP URL tokens, cookies or exchange credentials in frontend code, static files, Git, logs or memory records.
- Validate payloads, apply rate limits, protect against CSRF where cookie sessions are used, and audit metadata without recording secret values.
- Test unauthenticated denial, owner success, non-owner denial, no-store headers, and absence of private content from public assets and the report catalogue.
- Do not weaken API global access control or expose the private workspace through the current URL-token MCP endpoint.

## Storage and cost gate

- No paid resources or services are authorized.
- Inspect existing Render configuration and storage. The API service is on the Free plan; durable local filesystem persistence is not established in current records. Do not assume files survive restarts/redeploys.
- If secure durable free storage cannot be proven, retain GitHub project documentation as the source of truth and do not create a false promise of a website-based memory store.
- Do not create a database, disk, paid OAuth provider, or new service without explicit user approval.

## Implementation sequence

1. Inspect repository privacy, API authentication/session support, Render service storage and current branch head.
2. Identify a no-cost supported owner authentication approach; never ask user to paste credentials into chat.
3. Select storage with documented durability and access control.
4. Implement backend endpoints and owner-only UI on isolated branches.
5. Add authorization, persistence, cache-control, CSRF, rate-limit, export/delete and public-leak regression tests.
6. Run full tests/build and inspect generated static assets to prove private content is absent.
7. Provide a reviewable PR. Do not merge, alter production settings or deploy without explicit authorization.

## Current status

- This branch contains only this design document.
- No UI, backend route, database, disk, OAuth app, secret, or production configuration has been created or changed.
- No deployment has been performed.
- Canonical memory: `https://github.com/subediujwal/crypto-live-data-network/blob/claude/integrated-feed-reliability/docs/AI_PROJECT_MEMORY.md`.
