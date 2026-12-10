import "@excalidraw/excalidraw/index.css";
import "@fontsource-variable/dm-sans";
import "@fruit-labs/design/tokens.css";
import "@fruit-labs/design/styles.css";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./app.css";

// Fonts are loaded from the app bundle, not the default CDN.
window.EXCALIDRAW_ASSET_PATH = new URL("./", window.location.href).href;

createRoot(document.getElementById("root")!).render(<App />);
