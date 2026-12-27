# ChemShip

ChemShip is a responsive chemistry learning app starter with Sheepico, a virtual lab backed by a small verified reaction set, a question practice flow, and local learner progress.

## Run it

Requires Node.js 18 or later. From this folder:

```sh
npm start
```

Open `http://localhost:4173`.

## Optional AI tutor connection

The tutor has built-in sample explanations when no provider is configured. To connect an OpenAI-compatible chat endpoint, set these server environment variables before starting:

```sh
OPENAI_API_KEY=your_server_side_key
OPENAI_API_URL=https://your-provider.example/v1/chat/completions
OPENAI_MODEL=your-model-name
```

The API key stays on the server. Do not put it in `app.js` or other browser files. If the provider requires a different request format, adapt the `/api/chat` handler in `server.js`.

## Scope and production setup

- Lab reactions are intentionally limited to four curated pairs. Other combinations return “no verified entry” instead of guessing.
- Learner progress, chat history, and demo profile are kept in browser `localStorage`; this is not production authentication or cloud storage.
- Account recovery, secure registration, subscription management, and payment checkout need an identity/database and payment provider integration. The pricing screen does not collect payment.
- The question bank is a small starter set and should be expanded and reviewed against the current CBSE syllabus before classroom use.
