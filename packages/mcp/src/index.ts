#!/usr/bin/env -S npx tsx
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createServer } from './lib.ts';

const { server } = createServer({
  apiUrl: (process.env.DESK2APP_API_URL ?? 'https://desk2app.digeo.nl').replace(/\/$/, ''),
  token: process.env.DESK2APP_TOKEN || undefined,
});
await server.connect(new StdioServerTransport());
