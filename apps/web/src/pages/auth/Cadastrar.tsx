import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  HeartHandshake,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { registroSchema, type RegistroInput } from "@elosocial/shared";
import { useAuth } from "../../context/AuthContext";
import { mensagemDeErro } from "../../lib/api";
import { useTitulo } from "../../hooks/useTitulo";
import { useToast } from "../../components/ui/Toast";
import { AuthLayout } from "../../components/layout/AuthLayout";
import { Button } from "../../components/ui/Button";
import { Campo, Input } from "../../components/ui/Form";
import { cn } from "../../lib/utils";

export function Cadastrar() {
  useTitulo("Criar conta");
  const { usuario, registrar } = useAuth();
  const { mostrar } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const perfilInicial = searchParams.get("perfil") === "DOADOR" ? "DOADOR" : "ORGANIZACAO";
  const [erro, setErro] = useState<string | null>(null);
  const [mostrarSenha, setMostrarSenha] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegistroInput>({
    resolver: zodResolver(registroSchema),
    defaultValues: { nome: "", email: "", senha: "", perfil: perfilInicial },
  });

  const perfil = watch("perfil");

  if (usuario) {
    return <Navigate to={usuario.perfil === "ADMIN" ? "/admin/denuncias" : usuario.perfil === "ORGANIZACAO" ? "/painel" : "/"} replace />;
  }

  const aoEnviar = handleSubmit(async (dados) => {
    setErro(null);
    try {
      await registrar(dados);
      if (dados.perfil === "ORGANIZACAO") {
        mostrar("Conta criada! Agora preencha os dados da instituição.", "sucesso");
        navigate("/painel/organizacao", { replace: true });
      } else {
        mostrar("Conta criada. Bem-vindo ao EloSocial!", "sucesso");
        navigate("/", { replace: true });
      }
    } catch (e) {
      setErro(mensagemDeErro(e));
    }
  });

  function escolherPerfil(valor: "ORGANIZACAO" | "DOADOR") {
    setValue("perfil", valor, { shouldValidate: true, shouldDirty: true });
  }

  return (
    <AuthLayout
      titulo="Crie sua conta"
      subtitulo="É rápido e gratuito. Escolha como você quer participar do Elo."
    >
      <form onSubmit={aoEnviar} className="space-y-4" noValidate>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tipo de conta">
          <button
            type="button"
            role="radio"
            aria-checked={perfil === "ORGANIZACAO"}
            onClick={() => escolherPerfil("ORGANIZACAO")}
            className={cn(
              "rounded-xl border p-3 text-left transition",
              perfil === "ORGANIZACAO"
                ? "border-brand-600 bg-brand-50 ring-1 ring-brand-600"
                : "border-line bg-white hover:border-brand-300",
            )}
          >
            <Building2 className={cn("h-5 w-5", perfil === "ORGANIZACAO" ? "text-brand-700" : "text-muted")} />
            <p className="mt-1.5 text-[12.5px] font-bold text-ink">Sou instituição</p>
            <p className="text-[10.5px] leading-tight text-muted">Quero publicar campanhas</p>
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={perfil === "DOADOR"}
            onClick={() => escolherPerfil("DOADOR")}
            className={cn(
              "rounded-xl border p-3 text-left transition",
              perfil === "DOADOR"
                ? "border-brand-600 bg-brand-50 ring-1 ring-brand-600"
                : "border-line bg-white hover:border-brand-300",
            )}
          >
            <UserRound className={cn("h-5 w-5", perfil === "DOADOR" ? "text-brand-700" : "text-muted")} />
            <p className="mt-1.5 text-[12.5px] font-bold text-ink">Quero doar</p>
            <p className="text-[10.5px] leading-tight text-muted">Acompanhar e denunciar</p>
          </button>
        </div>

        {erro && (
          <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-danger-soft px-3 py-2.5 text-[13px] font-medium text-danger" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {erro}
          </div>
        )}

        <Campo
          label={perfil === "ORGANIZACAO" ? "Nome do responsável" : "Seu nome"}
          htmlFor="nome"
          erro={errors.nome?.message}
          obrigatorio
        >
          <Input
            id="nome"
            autoComplete="name"
            placeholder={perfil === "ORGANIZACAO" ? "Quem representa a instituição" : "Como podemos te chamar"}
            aria-invalid={Boolean(errors.nome)}
            {...register("nome")}
          />
        </Campo>

        <Campo label="E-mail" htmlFor="email" erro={errors.email?.message} obrigatorio>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="voce@email.com"
            aria-invalid={Boolean(errors.email)}
            {...register("email")}
          />
        </Campo>

        <Campo
          label="Senha"
          htmlFor="senha"
          erro={errors.senha?.message}
          dica="Mínimo de 8 caracteres."
          obrigatorio
        >
          <div className="relative">
            <Input
              id="senha"
              type={mostrarSenha ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Crie uma senha segura"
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

        {perfil === "ORGANIZACAO" && (
          <div className="rounded-xl bg-brand-50 p-3">
            <p className="flex items-center gap-1.5 text-[11.5px] font-bold text-brand-900">
              <HeartHandshake className="h-3.5 w-3.5" /> Próximo passo
            </p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-brand-900/80">
              Depois de criar a conta, você informará documento, cidade e chave Pix da instituição.
              A publicação de campanhas é liberada após a verificação.
            </p>
          </div>
        )}

        <Button type="submit" tamanho="lg" className="w-full" carregando={isSubmitting}>
          {perfil === "ORGANIZACAO" ? "Criar conta e continuar" : "Criar conta"}
          {!isSubmitting && <ArrowRight className="h-4 w-4" />}
        </Button>

        <p className="text-center text-[11.5px] leading-relaxed text-muted">
          Ao criar a conta, você concorda com os{" "}
          <Link to="/termos" className="font-semibold text-brand-700 hover:text-brand-800">Termos de uso</Link>{" "}
          e a{" "}
          <Link to="/privacidade" className="font-semibold text-brand-700 hover:text-brand-800">Política de privacidade</Link>.
        </p>

        <p className="border-t border-line pt-3 text-center text-[12.5px] text-muted">
          Já tem conta?{" "}
          <Link to="/entrar" className="font-bold text-brand-700 hover:text-brand-800">
            Entrar
          </Link>
        </p>
      </form>

      <div className="mt-4 flex items-start gap-2 rounded-xl border border-line bg-canvas/70 p-3 text-[11px] leading-relaxed text-muted">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
        <p>
          <strong className="text-ink">Gratuito e sem comissão.</strong> O EloSocial não cobra para
          cadastrar, publicar ou receber doações.
        </p>
      </div>
    </AuthLayout>
  );
}
