# MINHAJ AI — Safe Auto Code Repair

This feature is being introduced in safe stages. The browser module is only a
coordinator; it does not contain a GitHub token and cannot write to GitHub by
itself.

## Required backend contract

Set `MINHAJ_AI_CODE_REPAIR_ENDPOINT` to the HTTPS base URL of an authenticated
backend. The backend must implement:

- `POST /inspect`: read a selected repository file, analyze it, and return a
  proposed diff plus a unique `reviewId`. Must not write to GitHub.
- `POST /test`: run allow-listed tests in an isolated runner and return
  `testsPassed`, logs, and the review ID. Never execute arbitrary user code
  on the web server host.
- `POST /apply`: require an authenticated owner session, explicit approval,
  a successful test result, and a fresh backup. Apply the reviewed diff on a
  separate feature branch and return an `operationId` and commit/PR URL.
- `POST /rollback`: require an authenticated owner session and explicit
  approval; revert only the operation identified by `operationId`.

## Security requirements

- Store GitHub App credentials or a fine-grained token only as server secrets.
- Never expose tokens in frontend JavaScript, HTML, logs, or AI prompts.
- Restrict repositories and paths to an owner-approved allow-list.
- Use least-privilege permissions; prefer branch + pull request over direct
  writes to the default branch.
- Reject path traversal, oversized files, binary files, and untrusted commands.
- Require CSRF protection, origin checks, rate limits, audit logs, and owner
  authentication for every write operation.
- Never merge or deploy automatically. The owner reviews and merges the PR.
- Preserve a backup before applying changes and support a verified rollback.

## Browser API

Load `auto-code-repair.js` after the app's configuration scripts. It exposes
`window.MinhajAutoCodeRepair.inspect()`, `.test()`, `.apply()`,
`.rollback()`, and `.getStatus()`.

The module deliberately refuses to apply a patch unless the caller passes both
`approved: true` and `testsPassed: true`. These checks are not a substitute
for repeating all authorization and validation on the backend.
