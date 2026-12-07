import { defineConfig } from "vite";
import vinext from "vinext";
export default defineConfig({
  plugins: [vinext()],
  ssr: { external: ["mysql2", "mysql2/promise"] }
});
