import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { setDefaultFetchOptions } from "@workspace/api-client-react";

setDefaultFetchOptions({ credentials: "include" });

createRoot(document.getElementById("root")!).render(<App />);
