"""Albania GIS backend: serves map data to the ArcGIS SDK frontend.

Dev:   .venv/bin/python main.py          (API on port 8000; the frontend's Vite server forwards /api here)
Prod:  build the frontend (npm run build) and this app also serves frontend/dist at /
"""
import json
import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

BASE = Path(__file__).parent
ROOT = BASE.parent
load_dotenv(ROOT / ".env")                              # shared .env in albanianGis/
ESRI_API_KEY = os.getenv("ESRI_API_KEY", "").strip()    # for Esri calls made from Python (none yet)

ALBANIA = json.loads((BASE / "data" / "albania.geojson").read_text(encoding="utf-8"))

app = FastAPI(title="Albania GIS API")                  # API docs at /docs while developing


@app.get("/api/health")
def health():
    return {"ok": True, "esri_key_loaded": bool(ESRI_API_KEY)}


@app.get("/api/albania")
def albania():
    """Albania's national border as GeoJSON (Natural Earth 1:10m)."""
    return ALBANIA


# production: serve the built frontend; registered last so /api/* routes win
DIST = ROOT / "frontend" / "dist"
if DIST.is_dir():
    app.mount("/", StaticFiles(directory=DIST, html=True), name="frontend")


if __name__ == "__main__":
    import uvicorn
    # 0.0.0.0 so the Windows browser can reach it inside WSL
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
