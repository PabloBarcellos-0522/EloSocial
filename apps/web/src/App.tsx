import { Navigate, Route, Routes } from "react-router-dom";
import { PublicLayout } from "./components/layout/PublicLayout";
import { DashboardLayout } from "./components/layout/DashboardLayout";
import { AdminLayout } from "./components/layout/AdminLayout";
import { RequireAuth } from "./components/layout/RequireAuth";
import { Home } from "./pages/public/Home";
import { Campanha } from "./pages/public/Campanha";
import { Mapa } from "./pages/public/Mapa";
import { ComoFunciona } from "./pages/public/ComoFunciona";
import { Organizacoes, OrganizacaoPerfil } from "./pages/public/Organizacoes";
import { Termos, Privacidade } from "./pages/public/Legal";
import { NaoEncontrado } from "./pages/public/NaoEncontrado";
import { Entrar } from "./pages/auth/Entrar";
import { Cadastrar } from "./pages/auth/Cadastrar";
import { TrocarSenha } from "./pages/auth/TrocarSenha";
import { Painel } from "./pages/painel/Painel";
import { Campanhas } from "./pages/painel/Campanhas";
import { CampanhaNova } from "./pages/painel/CampanhaNova";
import { CampanhaEditar } from "./pages/painel/CampanhaEditar";
import { CampanhaPainelPage } from "./pages/painel/CampanhaPainelPage";
import { RedirecionarCampanha } from "./pages/painel/RedirecionarCampanha";
import { Pontos } from "./pages/painel/Pontos";
import { OrganizacaoDados } from "./pages/painel/OrganizacaoDados";
import { AdminDenuncias } from "./pages/admin/AdminDenuncias";
import { AdminOrganizacoes } from "./pages/admin/AdminOrganizacoes";

export function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="c/:slug" element={<Campanha />} />
        <Route path="mapa" element={<Mapa />} />
        <Route path="como-funciona" element={<ComoFunciona />} />
        <Route path="organizacoes" element={<Organizacoes />} />
        <Route path="organizacoes/:id" element={<OrganizacaoPerfil />} />
        <Route path="termos" element={<Termos />} />
        <Route path="privacidade" element={<Privacidade />} />
        <Route path="*" element={<NaoEncontrado />} />
      </Route>

      <Route path="entrar" element={<Entrar />} />
      <Route path="cadastrar" element={<Cadastrar />} />
      <Route path="trocar-senha" element={<TrocarSenha />} />

      <Route
        path="painel"
        element={
          <RequireAuth perfis={["ORGANIZACAO"]}>
            <DashboardLayout />
          </RequireAuth>
        }
      >
        <Route index element={<Painel />} />
        <Route path="campanhas" element={<Campanhas />} />
        <Route path="campanhas/nova" element={<CampanhaNova />} />
        <Route path="campanhas/:id" element={<CampanhaPainelPage />} />
        <Route path="campanhas/:id/editar" element={<CampanhaEditar />} />
        <Route path="links" element={<RedirecionarCampanha ancora="links" />} />
        <Route path="atualizacoes" element={<RedirecionarCampanha ancora="atualizacoes" />} />
        <Route path="pontos" element={<Pontos />} />
        <Route path="organizacao" element={<OrganizacaoDados />} />
      </Route>

      <Route
        path="admin"
        element={
          <RequireAuth perfis={["ADMIN"]}>
            <AdminLayout />
          </RequireAuth>
        }
      >
        <Route index element={<Navigate to="/admin/denuncias" replace />} />
        <Route path="denuncias" element={<AdminDenuncias />} />
        <Route path="organizacoes" element={<AdminOrganizacoes />} />
      </Route>
    </Routes>
  );
}
