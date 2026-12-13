# EBOBRA Bot — Project Checkpoint

Checkpoint date: 2026-12-13
Repository: danielebobra35-sudo/ebobra-bot
Default branch at inspection: main
Checkpoint branch: project-checkpoint-update-system-2026-12-13

## What was inspected
The repository root currently exposes:
- `server.js`
- `package.json`
- `README.md`

The package declares an Express Node.js application, Node >=18, and `npm start`.
The server source implements a Telegram webhook bot, Gemini-first / Groq-fallback text responses, Pollinations image generation, normal/supportive-listening modes, per-chat history, and a keyword-based crisis response.

## Important inconsistencies to resolve
- `package.json` describes a WhatsApp bot, while `server.js` is clearly Telegram-oriented and calls the Telegram Bot API.
- `README.md` currently contains only the repository name and does not explain setup, deployment, configuration, privacy, or recovery.
- Runtime user history is stored in `users.json` beside the server. Confirm whether this file is committed or deployed as persistent storage before making changes.
- The current crisis keyword net is not a complete safety system. Its coverage and crisis-resource accuracy require a dedicated review before public use.
- API keys are read from environment variables. Never commit real tokens or keys.

## Verified current scope
This repository appears to be the EBOBRA Telegram bot, not the complete local Ebobra AI application described in the Termux project history. Do not assume it contains the local Flask dashboard, encrypted vault, video engine, or social publishing workflows.

## Change policy
- Do not edit production code until its intended product scope is confirmed.
- Never commit credentials, user histories, databases, private uploads, or signing keys.
- Back up before any deployment or update.
- Review changes and run checks before deployment.
- Keep a rollback point for every release.

## Next work
See `NEXT_STEPS.md`.