from datetime import datetime, timezone
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="New Research API", version="0.1.0", description="Research workspace API with explicit data quality states.")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=False, allow_methods=["*"], allow_headers=["*"])

@app.get("/")
def root():
    return {"name": "New Research API", "status": "OK", "docs": "/docs"}

@app.get("/health")
def health():
    return {"status": "OK", "timestamp": datetime.now(timezone.utc).isoformat(), "service": "api"}

@app.get("/api/v1/overview")
def overview():
    return {
        "status": "UNAVAILABLE",
        "message": "No external data providers are configured.",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "sources": [],
        "metrics": {"connected_sources": 0, "quality_checks": 0, "research_notes": 0}
    }

@app.get("/api/v1/sources")
def sources():
    return {"status": "UNAVAILABLE", "generated_at": datetime.now(timezone.utc).isoformat(), "items": []}
