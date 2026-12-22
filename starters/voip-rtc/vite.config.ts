import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    /* a dev server runs code for whoever can reach it: stay on this machine
       unless VITE_DEV_HOST says otherwise */
    host: process.env.VITE_DEV_HOST ?? "127.0.0.1",
    port: 5177,
  },
});
