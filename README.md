# Vibe Usage

An OpenChamber extension that puts your Mistral Vibe usage on Settings → Usage. It shows the percent of your monthly and weekly allowance used, when each resets, and whether pay-as-you-go is on. It works with or without the [opencode-vibe-agent](https://github.com/PVLPM/opencode-vibe-agent) plugin.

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

The tests use made-up account data. Both figures have been checked on a real account on Windows.
