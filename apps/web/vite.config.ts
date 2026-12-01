import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// The web app's dev server and build (plan 4.1). Port 5180 is the WEB_ORIGIN the
// API allows (plan 6). Not Vite's usual 5173: the owner's other projects use that
// port, and a fixed, different one means the two can never be mixed up (question 22).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5180, strictPort: true },
});
