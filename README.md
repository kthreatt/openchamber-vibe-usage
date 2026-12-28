# Vibe Usage

An OpenChamber extension that puts your Mistral Vibe usage on Settings → Usage. It shows the percent of your allowance used, the reset date, and whether pay-as-you-go is on. It works with or without the [opencode-vibe-agent](https://github.com/PVLPM/opencode-vibe-agent) plugin.

The extension gets these figures from `vibe-acp` without sending a prompt, so checking them uses none of your allowance.

## Requirements

- OpenChamber 2.9.0 or later
- Node.js
- Vibe (`uv tool install mistral-vibe`), signed in with `vibe --setup`

## Install

Clone this repository, add the folder in Settings → Extensions, and allow its local service.

## Test

```bash
node --test test/main.test.cjs
```

The tests use made-up account data. Nobody has tried the extension with a signed-in account yet.
