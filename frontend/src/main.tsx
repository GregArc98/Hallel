import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { SessaoProvider } from "./sessao/SessaoContexto";
import "@fontsource-variable/roboto-flex";
import "./estilos/tokens.css";
import "./estilos/base.css";
import "./estilos/componentes.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <SessaoProvider>
        <App />
      </SessaoProvider>
    </BrowserRouter>
  </StrictMode>,
);
