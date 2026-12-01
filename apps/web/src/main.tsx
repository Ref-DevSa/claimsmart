import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// Inter, served from our own files (plan question 22b): same look on every device,
// and no visitor address sent to a font website.
import "@fontsource-variable/inter";
import { App } from "./App";
import "./styles/index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
