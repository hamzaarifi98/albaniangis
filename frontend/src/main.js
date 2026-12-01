// Albania GIS frontend: MapLibre GL draws the map, Esri supplies the basemaps, FastAPI (/api) supplies the data.
import "maplibre-gl/dist/maplibre-gl.css";
import "./style.css";
import * as maplibregl from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";

// MapLibre looks for its worker next to its own file; Vite's bundling moves that file, so point to it directly
maplibregl.setWorkerUrl(workerUrl);

const ESRI_KEY = import.meta.env.VITE_ESRI_API_KEY;     // from the shared .env
const ESRI_STYLES = "https://basemapstyles-api.arcgis.com/arcgis/rest/services/styles/v2/styles";
const BASEMAPS = {
  streets: { label: "Streets", style: "arcgis/navigation" },
  satellite: { label: "Satellite", style: "arcgis/imagery" },
};
const styleUrl = (name) => `${ESRI_STYLES}/${BASEMAPS[name].style}?token=${ESRI_KEY}`;

const map = new maplibregl.Map({
  container: "map",
  style: styleUrl("streets"),
  center: [20.1, 41.15],                                 // longitude, latitude
  zoom: 7,
  attributionControl: { customAttribution: "Powered by <a href='https://www.esri.com'>Esri</a>" },
});
map.addControl(new maplibregl.NavigationControl(), "top-left");
map.addControl(new maplibregl.ScaleControl(), "bottom-left");

// ---------------------------------------------------------------- Albania border (from FastAPI)
// absolute URL: MapLibre loads GeoJSON in a web worker, where "/api/..." would not resolve
const BORDER_URL = new URL("/api/albania", location.href).href;

function addBorder() {
  if (map.getSource("albania")) return;
  map.addSource("albania", { type: "geojson", data: BORDER_URL });
  map.addLayer({
    id: "albania-border",
    type: "line",
    source: "albania",
    paint: { "line-color": "#d4500a", "line-width": 2 },
  });
}
// a new basemap style replaces every layer, so the border is added again after each switch
map.on("style.load", addBorder);

// ---------------------------------------------------------------- streets / satellite switch
class BasemapToggle {
  current = "streets";

  onAdd(map) {
    this.button = document.createElement("button");
    this.button.type = "button";
    this.button.className = "basemap-toggle";
    this.button.addEventListener("click", () => {
      this.current = this.current === "streets" ? "satellite" : "streets";
      map.setStyle(styleUrl(this.current), { diff: false });
      this.render();
    });
    this.render();
    const box = document.createElement("div");
    box.className = "maplibregl-ctrl maplibregl-ctrl-group";
    box.append(this.button);
    return box;
  }

  render() {
    const next = this.current === "streets" ? "satellite" : "streets";
    this.button.textContent = BASEMAPS[next].label;     // the button shows where a click takes you
    this.button.title = `Switch to ${BASEMAPS[next].label.toLowerCase()}`;
  }

  onRemove() {
    this.button.parentElement.remove();
  }
}
map.addControl(new BasemapToggle(), "bottom-right");

// ---------------------------------------------------------------- errors
// a bad or expired key otherwise just gives a blank map
let shownError = false;
map.on("error", ({ error }) => {
  const status = error?.status;
  if (shownError || !(status === 401 || status === 403 || status === 498)) return;
  shownError = true;
  showError(`Esri basemap failed to load (HTTP ${status}). Check VITE_ESRI_API_KEY in .env.`);
});

function showError(message) {
  const box = document.createElement("div");
  box.className = "map-error";
  box.textContent = message;
  document.body.append(box);
}
