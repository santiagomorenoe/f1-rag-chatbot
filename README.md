# Formula 1 RAG Chatbot

![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=next.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Vercel AI SDK](https://img.shields.io/badge/Vercel_AI_SDK-7-000000?style=flat-square&logo=vercel&logoColor=white)
![LangChain.js](https://img.shields.io/badge/LangChain.js-Text_Splitters-1C3C3C?style=flat-square&logo=langchain&logoColor=white)
![DataStax Astra DB](https://img.shields.io/badge/Astra_DB-Vector_Search-000000?style=flat-square&logo=datastax&logoColor=white)

A Retrieval-Augmented Generation (RAG) chatbot focused on **Formula 1**, built with **Next.js 16**, **TypeScript**, **LangChain.js**, the **Vercel AI SDK**, and **DataStax Astra DB**.

It scrapes authoritative Formula 1 reference pages, chunks and embeds them into a vector database, and provides the foundation for a grounded, streaming F1 Q&A chat interface.

## Preview

<!-- TODO: Replace with a screenshot of the finished frontend (e.g., save to public/assets/screenshot.png) -->
<!-- ![Formula 1 RAG Chatbot Screenshot](./public/assets/screenshot.png) -->

> _Screenshot TODO

## Features

- **Automated F1 data ingestion (`scripts/seed.ts`)** — Scrapes Formula 1 Wikipedia articles with Puppeteer.
- **Semantic chunking** — Splits raw text into overlapping chunks (`512` chars, `64` overlap) using LangChain's `RecursiveCharacterTextSplitter`.
- **Vector embeddings** — Generates 1536-dimensional embeddings with `openai/text-embedding-3-small` via the Vercel AI Gateway.
- **Vector storage** — Creates and populates a DataStax Astra DB collection configured for `dot_product` similarity search.
- **Streaming chat API & UI** _(in progress)_ — Next.js App Router endpoint (`/api/chat`) powered by the Vercel AI SDK.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | [Next.js 16](https://nextjs.org/) (App Router, Turbopack) |
| Language | [TypeScript 5](https://www.typescriptlang.org/) |
| UI | [React 19](https://react.dev/), [Tailwind CSS 4](https://tailwindcss.com/) |
| AI Orchestration | [Vercel AI SDK](https://ai-sdk.dev/) (`ai`), [Vercel AI Gateway](https://vercel.com/ai-gateway) |
| Text Processing | [LangChain.js](https://js.langchain.com/) (`langchain`, `@langchain/textsplitters`) |
| Embeddings | `openai/text-embedding-3-small` (1536 dimensions) via OpenAI SDK |
| Vector Database | [DataStax Astra DB](https://www.datastax.com/products/astra-db) (`@datastax/astra-db-ts`) |
| Web Scraping | [Puppeteer](https://pptr.dev/) |
| Package Manager | [pnpm](https://pnpm.io/) |

## Project Structure

```text
f1-rag-chatbot/
├── public/
│   └── assets/           # Place frontend assets and screenshots here
├── scripts/
│   └── seed.ts           # Scraping, chunking, embedding, and Astra DB seeding script
├── src/
│   └── app/
│       ├── api/
│       │   └── chat/
│       │       └── route.ts   # Chat API route (WIP)
│       ├── globals.css
│       ├── layout.tsx
│       └── page.tsx
├── next.config.ts
├── package.json
└── tsconfig.json
```

## Getting Started

### Prerequisites

- Node.js 20+
- [pnpm](https://pnpm.io/)
- A [DataStax Astra DB](https://astra.datastax.com/) database with vector search enabled
- A [Vercel AI Gateway](https://vercel.com/ai-gateway) API key

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment variables

Create a `.env` file in the root directory with the following variables:

| Variable | Description |
| --- | --- |
| `ASTRA_DB_NAMESPACE` | Target Astra DB keyspace/namespace |
| `ASTRA_DB_COLLECTION` | Collection name for storing F1 vector chunks |
| `ASTRA_DB_API_ENDPOINT` | Astra DB Data API endpoint URL |
| `ASTRA_DB_APPLICATION_TOKEN` | Astra DB application token (`AstraCS:...`) |
| `AI_GATEWAY_API_KEY` | Vercel AI Gateway API key used for embeddings and LLM requests |

### 3. Seed the vector database

```bash
pnpm run seed
```

This creates the Astra DB collection (if it does not already exist with the same vector configuration), scrapes the configured Formula 1 Wikipedia pages, splits them into chunks, embeds each chunk, and stores them in Astra DB.

### 4. Start the development server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Available Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Starts the Next.js development server |
| `pnpm build` | Builds the application for production |
| `pnpm start` | Runs the production build |
| `pnpm lint` | Runs ESLint |
| `pnpm run seed` | Runs the Astra DB ingestion script (`tsx scripts/seed.ts`) |