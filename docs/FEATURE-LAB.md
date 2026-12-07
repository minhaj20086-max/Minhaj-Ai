# MINHAJ Autonomous Feature Lab

## What is implemented
- A dashboard button opens the Feature Lab dialog.
- A local daily review adds at most one new starter proposal per calendar day.
- The user can record feature ideas observed in other apps.
- Proposals can be approved, rejected, or marked implemented.
- Local proposal data can be exported as JSON backup.
- The UI uses textContent for user-provided content to avoid interpreting it as HTML.

## Data and safety
- Data is stored in browser localStorage on the current device.
- This module does not crawl other apps, access private app data, copy proprietary source, run generated code, or modify MINHAJ source files.
- Approving a proposal only places it in the approved queue. It is not an installation or code-execution authorization.
- Actual implementation still requires a reviewed code change, tests, backup, and explicit installation approval.

## Files
- `autonomous-feature-lab.js`: local proposal store and daily review logic.
- `feature-lab.css`: isolated UI styles.
- `index.html`: dashboard entry point, dialog markup, and script/style includes.
