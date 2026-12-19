import { Route, Routes } from "react-router-dom";
import { Cadastro } from "./paginas/Cadastro";
import { Entrar } from "./paginas/Entrar";
import { EsqueciSenha } from "./paginas/EsqueciSenha";
import { RedefinirSenha } from "./paginas/RedefinirSenha";
import { RotaProtegida } from "./sessao/RotaProtegida";

// Páginas provisórias: as Tarefas 9 e 10 substituem estes placeholders.
function Inicio() {
  return (
    <main>
      <h1>Início</h1>
    </main>
  );
}

// Provisório: a Tarefa 10 substitui por EntrarMinisterio.
function Convite() {
  return (
    <main>
      <h1>Convite</h1>
    </main>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RotaProtegida><Inicio /></RotaProtegida>} />
      <Route path="/entrar" element={<Entrar />} />
      <Route path="/cadastro" element={<Cadastro />} />
      <Route path="/esqueci-senha" element={<EsqueciSenha />} />
      <Route path="/redefinir-senha" element={<RedefinirSenha />} />
      <Route path="/convite/:codigo" element={<RotaProtegida exigeMinisterio={false}><Convite /></RotaProtegida>} />
    </Routes>
  );
}
