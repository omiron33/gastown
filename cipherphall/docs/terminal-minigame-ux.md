# Terminal Minigame UX

## Purpose
Define the UX flow for terminal minigame: login, credential hacking, mail/log browsing, and key extraction.

## UX Flow
1. **Login Screen**
   - Prompt: user handle + password.
   - Options: use credential, crack hash, or request token.

2. **Credential Hacking**
   - Mini flow: select hash -> run crack -> short timer -> success/fail.
   - Failure adds Trace and locks that hash for a cooldown.

3. **Inbox & Logs View**
   - Split layout: left folder tree, right content pane.
   - Mail items highlight keywords tied to quests (tokens, keys, codes).

4. **Key Extraction**
   - Action: “extract key” button in mail/log detail.
   - Confirmation toast + inventory update.

5. **Exit / Jack-Out**
   - Clean exit or emergency jack-out.
   - Reward summary screen if extraction succeeded.

## Command Set (MVP)
- `login <user> <pass>`
- `scan users`
- `crack <hash>`
- `open mail <id>`
- `open log <id>`
- `extract <key>`
- `exit`

## UI Beats
- Login banner (corp header + warning).
- Crack progress bar with sound cue.
- Inbox highlight for quest-relevant mail.
- “Key acquired” toast with icon.
- Trace meter visible in top bar.

## Notes
- All content is simulated; never reads real files.
- Quest templates seed terminal data.

