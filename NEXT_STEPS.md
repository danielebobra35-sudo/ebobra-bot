# EBOBRA Bot — Next Steps

Work in this order; do not skip the scope-confirmation step.

1. Confirm whether this repository is intended to be the Telegram bot or the main Ebobra AI product. Current source indicates Telegram, while package metadata says WhatsApp.
2. Correct the product description and README only after the owner confirms the intended identity.
3. Add safe configuration documentation and an example environment file containing placeholders only.
4. Review persistence: determine how `users.json` is backed up, protected, and retained in deployment. Do not expose chat histories.
5. Add automated checks for syntax, required environment configuration, and webhook route behavior.
6. Review Telegram webhook authentication/secret-token handling and request validation.
7. Review rate limiting, error handling, data retention, and crisis-response wording/resources.
8. Establish tagged releases and deployment rollback instructions.
9. Test in a non-production environment before any production update.

## Known files
- `server.js`: main Express/Telegram bot implementation.
- `package.json`: Node package metadata and start script.
- `README.md`: currently minimal.

## Resume instruction
Start by fetching the latest `main` and checkpoint branch, compare them, then confirm the intended product scope with the owner. Do not assume this repository represents the local Termux Ebobra AI application.