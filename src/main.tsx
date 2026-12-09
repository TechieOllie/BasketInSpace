import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./shared/bootstrap-lite.scss";
import "./shared/tokens.css";
import "./shared/base.css";
import "./bootstrap/bridge.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
