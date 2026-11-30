import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowRight, Building2, Eye, EyeOff, ShieldCheck, Sparkles, UserRound } from "lucide-react";
import { loginSchema, type LoginInput } from "@elosocial/shared";
import { useAuth } from "../../context/AuthContext";
import { ApiError, mensagemDeErro } from "../../lib/api";
import { useTitulo } from "../../hooks/useTitulo";
import { useToast } from "../../components/ui/Toast";
import { AuthLayout } from "../../components/layout/AuthLayout";
import { Button } from "../../components/ui/Button";
import { Campo, Input } from "../../components/ui/Form";

const CONTAS_DEMO = [
  { rotulo: "Organização verificada", email: "maosunidas@elosocial.com.br", icone: Building2 },
  { rotulo: "Administrador", email: "admin@elosocial.com.br", icone: ShieldCheck },
  { rotulo: "Doador", email: "doador@elosocial.com.br", icone: UserRound },
];

export function Entrar() {
  useTitulo("Entrar");
  const { usuario, entrar } = useAuth();
  const { mostrar } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const destinoEstado = (location.state as { de?: string } | null)?.de;

  const [erro, setErro] = useState<string | null>(null);
  const [mostrarSenha, setMostrarSenha] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", senha: "" },
  });

  if (usuario) {
    const destino = destinoEstado ?? (usuario.perfil === "ADMIN" ? "/admin/denuncias" : usuario.perfil === "ORGANIZACAO" ? "/painel" : "/");
    return <Navigate to={destino} replace />;
  }

  const aoEnviar = handleSubmit(async (dados) => {
    setErro(null);
    try {
      const sessao = await entrar(dados);
      mostrar(`Bem-vindo de volta, ${sessao.usuario.nome.split(" ")[0]}!`, "sucesso");
      const padrao =
        sessao.usuario.perfil === "ADMIN"
          ? "/admin/denuncias"
          : sessao.usuario.perfil === "ORGANIZACAO"
            ? "/painel"
            : "/";
      const destino = destinoEstado && destinoEstado !== "/entrar" ? destinoEstado : padrao;
      navigate(destino, { replace: true });
    } catch (e) {
      setErro(mensagemDeErro(e));
      if (e instanceof ApiError && e.status === 0) {
        mostrar("Servidor indisponível. Verifique se a API está rodando.", "erro");
      }
    }
  });

  function preencher(email: string) {
    setValue("email", email, { shouldValidate: true, shouldDirty: true });
    setValue("senha", "elosocial123", { shouldValidate: true, shouldDirty: true });
    setErro(null);
  }

  return (
    <AuthLayout
      titulo="Bem-vindo de volta"
      subtitulo="Entre para gerenciar suas campanhas, acompanhar métricas e receber doações."
    >
      <form onSubmit={aoEnviar} className="space-y-4" noValidate>
        {erro && (
          <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-danger-soft px-3 py-2.5 text-[13px] font-medium text-danger" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {erro}
          </div>
        )}

        <Campo label="E-mail" htmlFor="email" erro={errors.email?.message} obrigatorio>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="voce@instituicao.com.br"
            aria-invalid={Boolean(errors.email)}
            {...register("email")}
          />
        </Campo>

        <Campo label="Senha" htmlFor="senha" erro={errors.senha?.message} obrigatorio>
          <div className="relative">
            <Input
              id="senha"
              type={mostrarSenha ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Sua senha"
              className="pr-10"
              aria-invalid={Boolean(errors.senha)}
              {...register("senha")}
            />
            <button
              type="button"
              onClick={() => setMostrarSenha((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-muted transition hover:bg-canvas hover:text-ink"
              aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
            >
              {mostrarSenha ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Campo>

        <Button type="submit" tamanho="lg" className="w-full" carregando={isSubmitting}>
          Entrar
          {!isSubmitting && <ArrowRight className="h-4 w-4" />}
        </Button>

        <p className="text-center text-[12.5px] text-muted">
          Ainda não tem conta?{" "}
          <Link to="/cadastrar?perfil=ORGANIZACAO" className="font-bold text-brand-700 hover:text-brand-800">
            Cadastre sua organização
          </Link>
        </p>
        <p className="text-center text-[12px] text-muted">
          Quer apenas acompanhar?{" "}
          <Link to="/cadastrar?perfil=DOADOR" className="font-semibold text-brand-700 hover:text-brand-800">
            Criar conta de doador
          </Link>
        </p>
      </form>

      <div className="mt-5 rounded-xl border border-dashed border-line-strong bg-canvas/70 p-3.5">
        <p className="flex items-center gap-1.5 text-[11.5px] font-bold text-ink">
          <Sparkles className="h-3.5 w-3.5 text-accent-600" />
          Acessos de demonstração
        </p>
        <p className="mt-0.5 text-[11px] text-muted">Senha para todas as contas: <strong className="text-ink">elosocial123</strong></p>
        <div className="mt-2 grid gap-1.5">
          {CONTAS_DEMO.map((conta) => (
            <button
              key={conta.email}
              type="button"
              onClick={() => preencher(conta.email)}
              className="flex items-center gap-2 rounded-lg border border-line bg-white px-2.5 py-2 text-left transition hover:border-brand-300 hover:bg-brand-50"
            >
              <conta.icone className="h-3.5 w-3.5 shrink-0 text-brand-600" />
              <span className="text-[11.5px] font-semibold text-ink">{conta.rotulo}</span>
              <span className="ml-auto truncate text-[10.5px] text-muted">{conta.email}</span>
            </button>
          ))}
        </div>
      </div>
    </AuthLayout>
  );
}
