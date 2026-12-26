# ASTRA DUAL AI

A bilingual English/Filipino collaborative AI web app with a Cloudflare Workers backend and installable PWA interface for Android.

## Features
- Minimal responsive browser interface
- PWA install support for Android
- OpenAI and Anthropic provider adapters
- Parallel collaborative responses
- API keys entered per browser session; not persisted by this app
- One provider can be used when the other is not configured

## Deploy to Cloudflare
1. Create a Cloudflare account.
2. Open Workers & Pages and connect this GitHub repository.
3. Set the deploy command to `npx wrangler deploy`.
4. Keep the project root at the repository root.
5. Deploy. The Worker serves the interface from `public/`.

Alternatively, use Wrangler from a development environment:
```bash
npm install
npx wrangler deploy
```

## Provider keys
Enter OpenAI and/or Anthropic API keys in Settings. Keys are held only in the current browser tab's JavaScript memory and sent to the Worker over HTTPS for each request. They are not written to Worker storage or browser local storage by this starter. Do not share keys or commit them to GitHub.

Provider API use may cost money and is subject to each provider's quotas and terms. Cloudflare's free plan also has usage limits; this project does not provide unlimited AI usage.

## Current scope
This first scaffold returns each provider's answer side-by-side. A later release can add a multi-step synthesis/review agent, shared Skills execution, authentication, chat history, and native Android packaging.
