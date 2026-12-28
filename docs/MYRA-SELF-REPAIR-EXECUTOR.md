# MYRA restricted self-repair executor

The Cloudflare Worker exposes `POST /api/self-repair/propose`. It creates a GitHub branch and pull request for a narrowly allowlisted set of frontend repair files. It does **not** merge or deploy changes.

## Required Cloudflare Worker secrets

Add these as GitHub repository Actions secrets under Settings → Secrets and variables → Actions. The deploy workflow syncs them into the Cloudflare Worker automatically. Alternatively, set them directly in Cloudflare Worker Settings → Variables and Secrets:

- `MYRA_REPAIR_TOKEN`: a new, high-entropy random secret used as a bearer token by the trusted MYRA backend.
- `MYRA_GITHUB_TOKEN`: a fine-grained GitHub token restricted to `minhaj20086-max/Minhaj-Ai`, with **Contents: Read and write** and **Pull requests: Read and write**. Do not use a broad personal access token.

Do not put either secret in GitHub Pages, browser JavaScript, localStorage, source files, or chat messages. Rotate the token immediately if it is exposed.

## Request contract

Send a server-to-server HTTPS POST to:

`https://minhaj-ai.minhaj20086.workers.dev/api/self-repair/propose`

Headers:
- `Authorization: Bearer <MYRA_REPAIR_TOKEN>`
- `Content-Type: application/json`

Body:
```json
{
  "changes": [
    {
      "path": "myra-self-repair.js",
      "content": "complete replacement file contents"
    }
  ]
}
```

Only these paths are accepted: `myra-self-repair.js`, `ai-chat-bridge.js`, `connection-health.js`. At most three files and 100,000 characters per file are accepted.

## Safety boundary

The executor creates a proposal branch and pull request only. It cannot edit Worker code, workflows, dependencies, secrets, or arbitrary files. It never merges or deploys. A human must review the diff and passing CI before merge. Missing secrets cause a fail-closed HTTP 503 response.
