import { defineConfig } from "vite";

export default defineConfig({
  envDir: "..",                                  // read the shared .env in albanianGis/
  server: {
    host: true,                                  // listen on all addresses so Windows can reach WSL
    proxy: { "/api": "http://127.0.0.1:8000" },  // forward API calls to FastAPI
  },
  build: { target: "es2022" },                   // modern browsers only (MapLibre needs WebGL2 anyway)
});
