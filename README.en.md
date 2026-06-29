# PDFMask

AI-powered PDF and image redaction. OCR, LLM-based sensitive field detection, manual selection, rule-based redaction, and export.

[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-blue.svg)](LICENSE)
[![中文 README](https://img.shields.io/badge/README-中文-blue.svg)](README.md)

> This repository is the **AGPL-3.0 open-source core** (`web-app` + `shared-types`). Subscription and payment features are optional proprietary plugins and disabled by default.

## Features

- **Smart redaction**: OCR + LLM for names, IDs, emails, addresses, and more
- **Manual editing**: Box selection, preview, undo, multi-page PDF support
- **Rule engine**: Custom regex and keyword rules
- **History**: Supabase-backed processing history and reports (requires DB setup)
- **Multi-region**: Global (Google Cloud + OpenAI) / China (Aliyun OCR + OSS)

## Repository layout

```
PDFMask-core/
├── apps/web-app/           # Next.js app (AGPL-3.0)
├── packages/shared-types/  # Shared TypeScript types
├── docs/                   # Architecture, deployment, API docs
└── pnpm-workspace.yaml
```

## Quick start

### Requirements

- Node.js >= 18
- pnpm >= 8
- Supabase project (cloud or local via [Supabase CLI](https://supabase.com/docs/guides/cli))

### 1. Clone and install

```bash
git clone https://github.com/Sawyer-G/PDFMask-core.git
cd PDFMask-core
pnpm install
```

### 2. Environment

```bash
cp apps/web-app/.env.example apps/web-app/.env.local
```

Edit `apps/web-app/.env.local`. See [docs/open-source/02-quick-start.md](docs/open-source/02-quick-start.md) for a minimal setup.

### 3. Database

Run migrations under `apps/web-app/supabase/migrations/` in order, or use `supabase db push` from `apps/web-app`.

### 4. Run

```bash
pnpm dev:web
```

Open [http://localhost:3000](http://localhost:3000) and upload a PDF or image in **Workspace**.

### Open-source mode (default)

```env
COMMERCIAL_MODULE_ENABLED=false
```

Pricing and checkout UI are hidden; core redaction remains available.

## Commands

| Command | Description |
|---------|-------------|
| `pnpm dev:web` | Start web app |
| `pnpm build` | Build all packages |
| `pnpm lint:all` | Lint |
| `pnpm type-check` | TypeScript check |

## Deployment

- [Minimal self-host guide](docs/open-source/02-quick-start.md)
- [Production (PM2 + Nginx)](docs/deployment/01-deployment-guide.md)
- [Environment variables](docs/deployment/02-environment-config.md)

## License

[AGPL-3.0-or-later](LICENSE). If you offer a modified version as a network service, you must provide corresponding source code to users.

## Security

See [SECURITY.md](SECURITY.md). Do not post secrets or exploits in public issues.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).
