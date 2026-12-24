# New Research

A research and data-quality workspace built with React, TypeScript, Vite and FastAPI.

## Structure
- `src/`: React dashboard
- `backend/`: FastAPI service
- `render.yaml`: free-tier Render Blueprint (deploy only after review)

## Run locally
```bash
npm install
npm run dev
```

## API
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```

The dashboard intentionally contains no fabricated live data. Integrations must report provider, timestamp, freshness, coverage and a state of `OK`, `PARTIAL`, `STALE` or `UNAVAILABLE`.

## Deployment
Review `render.yaml` and deploy as a separate project in Render. Existing services are not modified.