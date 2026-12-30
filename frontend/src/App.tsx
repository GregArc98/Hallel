import { Route, Routes } from "react-router-dom";
import { AguardandoAprovacao } from "./paginas/AguardandoAprovacao";
import { Cadastro } from "./paginas/Cadastro";
import { Convite } from "./paginas/Convite";
import { Entrar } from "./paginas/Entrar";
import { EntrarMinisterio } from "./paginas/EntrarMinisterio";
import { EsqueciSenha } from "./paginas/EsqueciSenha";
import { Inicio } from "./paginas/Inicio";
import { Membros } from "./paginas/lider/Membros";
import { RedefinirSenha } from "./paginas/RedefinirSenha";
import { EditarMusica } from "./paginas/repertorio/EditarMusica";
import { Musica } from "./paginas/repertorio/Musica";
import { Repertorio } from "./paginas/repertorio/Repertorio";
import { ResultadoEnvio } from "./paginas/repertorio/ResultadoEnvio";
import { RotaProtegida } from "./sessao/RotaProtegida";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RotaProtegida><Inicio /></RotaProtegida>} />
      <Route path="/entrar" element={<Entrar />} />
      <Route path="/cadastro" element={<Cadastro />} />
      <Route path="/esqueci-senha" element={<EsqueciSenha />} />
      <Route path="/redefinir-senha" element={<RedefinirSenha />} />
      {/* Convite trata a falta de sessão sozinho: manda para /cadastro?convite=, não para /entrar. */}
      <Route path="/convite/:codigo" element={<Convite />} />
      <Route path="/ministerio/entrar" element={<RotaProtegida exigeMinisterio={false}><EntrarMinisterio /></RotaProtegida>} />
      <Route path="/ministerio/aguardando" element={<RotaProtegida exigeMinisterio={false}><AguardandoAprovacao /></RotaProtegida>} />
      <Route path="/lider/membros" element={<RotaProtegida><Membros /></RotaProtegida>} />
      <Route path="/repertorio" element={<RotaProtegida><Repertorio /></RotaProtegida>} />
      <Route path="/repertorio/nova" element={<RotaProtegida><EditarMusica /></RotaProtegida>} />
      <Route path="/repertorio/envio" element={<RotaProtegida><ResultadoEnvio /></RotaProtegida>} />
      <Route path="/repertorio/:id/editar" element={<RotaProtegida><EditarMusica /></RotaProtegida>} />
      <Route path="/repertorio/:id" element={<RotaProtegida><Musica /></RotaProtegida>} />
    </Routes>
  );
}
