import { createRoot } from "react-dom/client";
import { PreferencesProvider } from "./access/Preferences";
import App from "./App";
import { legacyRedirect } from "./config/paths";

// Normalize old links before the router reads the URL. Keep OAuth data intact.
const redirect = legacyRedirect(location);
if (redirect) history.replaceState(history.state, "", redirect);

createRoot(document.getElementById("root")).render(
  <PreferencesProvider>
    <App />
  </PreferencesProvider>,
);
