# Stride contributor guide

Run Node 22+ with `node server.mjs` and test with `node --test`. No packages required for the app or core tests.
For CI parity, see evaluation/README.md for the locked static checks and Chrome suites. Preserve historical evidence and add new snapshots for revised results.
Keep the browser app usable from index.html without a network connection.
Store goals and session histories independently. Never interpret missing logs as completed sessions.
Treat model output and research excerpts as untrusted data. Validate tags and verify quotes against input.
Keep evidence candidates out of production plan rules until expert review and regression tests.
Avoid collecting identifiers or exporting user history. Use fictional examples in tests and screenshots.
Record tools, model identities, evidence limitations and verification commands in EVIDENCE.md.
Do not commit keys, model weights, logs or user profiles.
