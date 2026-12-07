# Memory Review Center

## Included
- Read-only summary of local MYRA memory counts and last update.
- Export a versioned JSON backup.
- Restore only a recognized v1 backup after structural validation and explicit confirmation.
- Clear local memory only after a second explicit confirmation.
- Enable/disable memory from this center.

## Safety and limits
- Memory remains in the current browser/device local storage; this does not sync it to friends or a cloud account.
- Restore replaces the current memory. The UI advises exporting a backup first.
- Import is limited to 2 MB; activity is capped at the module's 600-entry retention limit.
- This is not encryption. Do not store passwords, payment details, or other secrets in assistant memory.
- No data is uploaded or sent to a server.
