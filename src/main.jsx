import React from "react";
import { createRoot } from "react-dom/client";
import LoginLanding from "./LoginLanding.jsx";
import "./styles.css";
import "./theme.css";
import "./marketing.css";

createRoot(document.getElementById("root")).render(<React.StrictMode><LoginLanding /></React.StrictMode>);
