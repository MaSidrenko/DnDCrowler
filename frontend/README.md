# PartyForge frontend

React + TypeScript frontend for PartyForge.

## Local development

The Vite development server proxies `/api` requests to the Spring Boot backend
at `http://localhost:8080`. Start the backend first when testing complete user
flows.

```bash
npm install
npm run dev
```

The frontend is then available at `http://localhost:5173`.

## Checks

```bash
npm run lint
npm test
npm run build
```

## Structure

- `src/api` contains REST contracts and the shared HTTP client.
- `src/auth` owns the current server-backed session.
- `src/pages` contains route-level user flows.
- `src/layouts` contains authenticated and anonymous application shells.
- `src/components` contains reusable interface controls.
