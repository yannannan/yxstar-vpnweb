import { defineConfig } from "vite";
import vinext from "vinext";
export default defineConfig({
  plugins: [vinext()],
  server: { port: 3300, strictPort: true },
  ssr: { external: ["mysql2", "mysql2/promise"] }
});
