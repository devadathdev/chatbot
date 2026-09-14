<a href="https://chatbot.ai-sdk.dev/demo">
  <img alt="Chatbot" src="app/(chat)/opengraph-image.png">
  <h1 align="center">Chatbot</h1>
</a>

<p align="center">
    Chatbot (formerly AI Chatbot) is a free, open-source template built with Next.js and the AI SDK that helps you quickly build powerful chatbot applications.
</p>

<p align="center">
  <a href="https://chatbot.ai-sdk.dev/docs"><strong>Read Docs</strong></a> ·
  <a href="#features"><strong>Features</strong></a> ·
  <a href="#multi-agent-system"><strong>Multi-Agent System</strong></a> ·
  <a href="#model-providers"><strong>Model Providers</strong></a> ·
  <a href="#knowledge-base"><strong>Knowledge Base</strong></a> ·
  <a href="#voice--speech"><strong>Voice & Speech</strong></a> ·
  <a href="#local-llm-support"><strong>Local LLM</strong></a> ·
  <a href="#deploy-your-own"><strong>Deploy Your Own</strong></a> ·
  <a href="#running-locally"><strong>Running locally</strong></a>
</p>
<br/>

## Features

- [Next.js](https://nextjs.org) App Router
  - Advanced routing for seamless navigation and performance
  - React Server Components (RSCs) and Server Actions for server-side rendering and increased performance
- [AI SDK](https://ai-sdk.dev/docs/introduction)
  - Unified API for generating text, structured objects, and tool calls with LLMs
  - Hooks for building dynamic chat and generative user interfaces
- Data Persistence
  - [Neon Serverless Postgres](https://vercel.com/marketplace/neon) for saving chat history and user data
  - [Vercel Blob](https://vercel.com/storage/blob) for efficient file storage
- [Auth.js](https://authjs.dev)
  - Simple and secure authentication
- **Multi-Agent System** - Run specialist agents in parallel and synthesize their findings with a lead agent
- **RAG Knowledge Base** - Upload documents and let the AI search them for answers
- **Voice Input / Read Aloud** - Speech-to-text input and text-to-speech output using the Web Speech API
- **Local LLM Support** - Connect to Ollama for fully local, private AI inference

## Multi-Agent System

The multi-agent layer provides a practical specialist/lead architecture:

- **Research Agent** - gathers facts, assumptions, constraints, and evidence
- **Analysis Agent** - independently reasons about approaches, trade-offs, and edge cases
- **Critic Agent** - challenges assumptions and identifies errors, risks, and failure modes
- **Planning Agent** - turns the task into an actionable execution plan
- **Lead Agent** - synthesizes the specialist reports, resolves disagreements, and produces the final answer

The specialist agents run concurrently, then the lead agent receives their reports for synthesis. The implementation is in `lib/ai/multi-agent.ts` and is exposed through an authenticated `POST /api/agents` endpoint.

Example request:

```bash
curl -X POST http://localhost:3000/api/agents \
  -H 'Content-Type: application/json' \
  -d '{"task":"Design a production-ready feature for my chatbot","roles":["researcher","analyst","critic","planner"]}'
```

The endpoint returns the synthesized `answer`, individual `agents` reports, and the `modelId` used. You can provide `modelId` to select any model already enabled in the chatbot, including configured Ollama models.

## Model Providers

This template uses the [Vercel AI Gateway](https://vercel.com/docs/ai-gateway) to access multiple AI models through a unified interface. Models are configured in `lib/ai/models.ts` with per-model provider routing. Included models: Mistral, Moonshot, DeepSeek, OpenAI, and xAI.

### AI Gateway Authentication

**For Vercel deployments**: Authentication is handled automatically via OIDC tokens.

**For non-Vercel deployments**: You need to provide an AI Gateway API key by setting the `AI_GATEWAY_API_KEY` environment variable in your `.env.local` file.

With the [AI SDK](https://ai-sdk.dev/docs/introduction), you can also switch to direct LLM providers like [OpenAI](https://openai.com), [Anthropic](https://anthropic.com), [Cohere](https://cohere.com/), and [many more](https://ai-sdk.dev/providers/ai-sdk-providers) with just a few lines of code.

## Knowledge Base

The Knowledge Base feature enables Retrieval-Augmented Generation (RAG) - upload documents and the AI will search them for relevant information when answering your questions.

### How it works

1. **Upload** documents (.txt, .md, .csv, .json, .html, .xml) via the Knowledge Base dialog (book icon in the input toolbar)
2. **Chunking** - Documents are split into 500-word overlapping chunks
3. **Embedding** - Each chunk is vectorized using Ollama (`nomic-embed-text`) or OpenAI (`text-embedding-3-small`) as a fallback
4. **Search** - When you ask a question, the AI uses the `searchKnowledgebase` tool to find relevant chunks via cosine similarity
5. **No embedding API?** Falls back to keyword-based search automatically

### Configuration

| Variable | Description | Default |
|---|---|---|
| `OLLAMA_BASE_URL` | Ollama server for embeddings | `http://localhost:11434` |
| `OLLAMA_EMBEDDING_MODEL` | Embedding model name | `nomic-embed-text` |
| `OPENAI_API_KEY` | Fallback embedding API | _(optional)_ |

Use the `/kb` slash command or click the book icon to open the Knowledge Base manager.

## Voice & Speech

### Voice Input (Speech-to-Text)

A microphone button appears in the chat input toolbar. Click it to start dictating - the transcribed text is inserted into the input field. Uses the browser's built-in Web Speech API (works in Chrome, Edge, Safari).

### Read Aloud (Text-to-Speech)

Each assistant message has a speaker icon. Click it to have the response read aloud. Click again to stop. Uses the browser's `SpeechSynthesis` API.

No additional dependencies or API keys required for voice features.

## Local LLM Support

Run AI models entirely on your machine using [Ollama](https://ollama.com). No data leaves your computer.

### Setup

1. Install Ollama from [ollama.com](https://ollama.com)
2. Pull a model: `ollama pull llama3.2` (or `mistral`, `codellama`)
3. Set `OLLAMA_BASE_URL` in your `.env.local` (defaults to `http://localhost:11434`)

### Available Local Models

- **Llama 3.2 (Local)** - `ollama/llama3.2`
- **Mistral (Local)** - `ollama/mistral`
- **CodeLlama (Local)** - `ollama/codellama`

When `OLLAMA_BASE_URL` is configured, local models appear alongside cloud models in the model selector. Switch between local and cloud models at any time.

## Deploy Your Own

You can deploy your own version of Chatbot to Vercel with one click:

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/templates/next.js/chatbot)

## Running locally

You will need to use the environment variables [defined in `.env.example`](.env.example) to run Chatbot. It's recommended to use [Vercel Environment Variables](https://vercel.com/docs/projects/environment-variables) for this, but a `.env` file is all that is necessary.

> Note: You should not commit your `.env` file or it will expose secrets that will allow others to control access to your various AI and authentication provider accounts.

1. Install Vercel CLI: `npm i -g vercel`
2. Link local instance with Vercel and GitHub accounts (creates `.vercel` directory): `vercel link`
3. Download your environment variables: `vercel env pull`

```bash
npm install
npm run db:migrate # Setup database or apply latest database changes
npm run dev
```

Your app template should now be running on [localhost:3000](http://localhost:3000).
