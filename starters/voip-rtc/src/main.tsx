import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.js";
import "./styles.css";

if (import.meta.env.VITE_STUDIO_DEMO === "1") {
  const { installDemo } = await import("./demo/install-demo.js");
  installDemo();
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
