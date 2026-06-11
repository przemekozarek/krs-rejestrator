import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// W trybie dev Vite sam robi proxy do API ministerstwa (bez CORS),
// więc `npm run dev` działa bez uruchamiania server.js.
// W produkcji to samo robi server.js.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api/krs": {
        target: "https://api-krs.ms.gov.pl",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api\/krs/, "/api/krs/OdpisAktualny"),
      },
    },
  },
});
