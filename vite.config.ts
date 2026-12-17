import { defineConfig, type Plugin } from "vite";
import vinext from "vinext";

// Vinext beta.3's dynamic Link import loses its named export in the production client bundle.
function preserveLinkNavigation(): Plugin {
  return {
    name: "vpn-preserve-link-navigation",
    apply: "build",
    enforce: "pre",
    transform(code, id) {
      if (!id.replaceAll("\\", "/").endsWith("/vinext/dist/shims/link.js")) return;
      const dynamicImport = 'const { navigateClientSide } = await import("./navigation.js");';
      if (!code.includes(dynamicImport)) return;
      return code.replace(dynamicImport, "").replace('"use client";', '"use client";\nimport { navigateClientSide } from "./navigation.js";');
    }
  };
}

export default defineConfig({
  plugins: [preserveLinkNavigation(), vinext()],
  server: { port: 3300, strictPort: true },
  ssr: { external: ["mysql2", "mysql2/promise"] }
});
