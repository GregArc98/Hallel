import { Route, Routes } from "react-router-dom";
import { RotaProtegida } from "./sessao/RotaProtegida";

// Páginas provisórias: as Tarefas 9 e 10 substituem estes placeholders.
function Inicio() {
  return (
    <main>
      <h1>Início</h1>
    </main>
  );
}

function Entrar() {
  return (
    <main>
      <h1>Entrar</h1>
    </main>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RotaProtegida><Inicio /></RotaProtegida>} />
      <Route path="/entrar" element={<Entrar />} />
    </Routes>
  );
}
