# pi-runbare

[Pi](https://pi.dev) extension for [**runbare**](https://runbare.dev) — run local bare-metal LLM micro-VMs (**Inkling-2-Mini**, **Qwen3-4B**, and any locally pulled `runbare` image) directly inside Pi via `bared`.

## Install

1. Install **runbare** (`v0.1.5+`) and pull a model:
```bash
curl -fsSL https://runbare.dev/install.sh | sh
bare service install
bare pull inkling-2-mini
```

2. Install **`pi-runbare`** in Pi:
```bash
pi install git:github.com/tlpinney/pi-runbare
```

Or test directly from a local clone:
```bash
pi -e ~/code/pi-runbare/src/index.ts
```

## Usage

Select a local `runbare` model in Pi:
```bash
pi --provider runbare --model inkling-2-mini
pi --provider runbare --model qwen3-4b
```

Manage local bare-metal VMs from inside Pi with `/runbare`:
- `/runbare ps` — list running bare-metal VMs
- `/runbare images` — list locally pulled images
- `/runbare pull inkling-2-mini` — pull a model image
- `/runbare run inkling-2-mini` — boot on demand

## Environment Variables

- `RUNBARE_BASE_URL` — `bared` OpenAI endpoint (default: `http://127.0.0.1:8080/v1`)
- `RUNBARE_BIN` — path to `bare` CLI binary (default: `bare`)
- `RUNBARE_API_KEY` — optional API key if `bared` is behind an auth proxy (default: `runbare`)

## License

MIT
