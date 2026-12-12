import React from "react";
import ReactDOM from "react-dom/client";
import "./styles/fonts.css";
import "./styles/tokens.css";
import "./styles/global.css";
import "./styles/reducedMotion.css";
import { initLiveRegions } from "./hooks/useLiveAnnounce";
import App from "./App";

// Mount aria-live regions before the app renders so they are ready for
// the first announcement (ARCHITECTURE.md §6.3, DESIGN.md §7.4).
initLiveRegions();

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
