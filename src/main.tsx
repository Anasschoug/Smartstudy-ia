import React from "react";
import ReactDOM from "react-dom/client";
import "./styles.css";

const required = [
  "VITE_API_KEY",
  "VITE_AUTH_DOMAIN",
  "VITE_PROJECT_ID",
  "VITE_APP_ID",
] as const;

const missing = required.filter((k) => !(import.meta.env as Record<string, string>)[k]);
const root = ReactDOM.createRoot(document.getElementById("root")!);

if (missing.length > 0) {
  root.render(
    <main style={{ padding: 32, fontFamily: "sans-serif" }}>
      <h1>⚠️ Configuration Firebase manquante</h1>
      <p>Variables absentes dans <code>.env.local</code> :</p>
      <ul>{missing.map((k) => <li key={k}><code>{k}</code></li>)}</ul>
      <p>Place le fichier à la racine du projet, puis redémarre <code>npm run dev</code>.</p>
    </main>
  );
} else {
  import("./App").then(({ default: App }) => {
    root.render(
      <React.StrictMode>
        <App />
      </React.StrictMode>
    );
  });
}