# Trade desk

Interactive page for the `trade-analyst` agent.

Local:

```bash
# terminal 1
npx --yes "@grok/agent-sdk@0.8.3" serve --dir ../trade-analyst --mode single --port 3010

# terminal 2
npm install
npm run dev
```

Open `http://127.0.0.1:43123`.

Hosted analyst calls need `AGENT_ALIAS_URL` and `AGENT_ALIAS_TOKEN` on the server. The browser never receives the token.
