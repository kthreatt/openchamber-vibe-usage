# Vibe Usage

An OpenChamber extension that shows your Mistral Vibe allowance on **Settings → Usage**: percent used, reset date and whether pay-as-you-go is on. It is meant to sit beside [opencode-vibe-agent](https://github.com/PVLPM/opencode-vibe-agent), and does not depend on it.

It asks the official `vibe-acp` for the account. No prompt is sent, so reading uses none of your allowance.

## Requirements

- OpenChamber 2.9.0 or later
- `vibe-acp` (`uv tool install mistral-vibe`), signed in with `vibe --setup`
- Node.js

## Install

Clone this repository, then add the folder in **Settings → Extensions** and allow its local service.

## Test

```bash
node --test test/main.test.cjs
```

The tests use made-up account data. The extension has not yet been checked against a signed-in account.
