import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle } from "lucide-react";
import { senhaTrocaSchema, type SenhaTrocaInput } from "@elosocial/shared";
import { useAuth } from "../../context/AuthContext";
import { api, mensagemDeErro } from "../../lib/api";
import { useToast } from "../../components/ui/Toast";
import { useTitulo } from "../../hooks/useTitulo";
import { AuthLayout } from "../../components/layout/AuthLayout";
import { Button } from "../../components/ui/Button";
import { Campo, Input } from "../../components/ui/Form";

export function TrocarSenha() {
  useTitulo("Trocar senha");
  const { usuario, atualizar, sair } = useAuth();
  const { mostrar } = useToast();
  const navigate = useNavigate();
  const [erro, setErro] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<SenhaTrocaInput>({
    resolver: zodResolver(senhaTrocaSchema),
    defaultValues: { senhaAtual: "", novaSenha: "" },
  });

  if (!usuario) return <Navigate to="/entrar" replace />;
  if (!usuario.senhaTemporaria) return <Navigate to={usuario.perfil === "ADMIN" ? "/admin/denuncias" : "/painel"} replace />;

  const aoEnviar = handleSubmit(async (dados) => {
    setErro(null);
    try {
      await api.patch("/auth/senha", dados);
      await atualizar();
      mostrar("Senha atualizada com sucesso.", "sucesso");
      navigate(usuario.perfil === "ADMIN" ? "/admin/denuncias" : "/painel", { replace: true });
    } catch (e) {
      setErro(mensagemDeErro(e));
    }
  });

  return (
    <AuthLayout titulo="Defina uma nova senha" subtitulo="Sua conta está usando senha temporária. Troque-a antes de continuar.">
      <form onSubmit={aoEnviar} className="space-y-4" noValidate>
        {erro && <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-danger-soft px-3 py-2.5 text-[13px] font-medium text-danger" role="alert"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{erro}</div>}
        <Campo label="Senha atual/temporária" htmlFor="senhaAtual" erro={errors.senhaAtual?.message} obrigatorio>
          <Input id="senhaAtual" type="password" autoComplete="current-password" aria-invalid={Boolean(errors.senhaAtual)} {...register("senhaAtual")} />
        </Campo>
        <Campo label="Nova senha" htmlFor="novaSenha" erro={errors.novaSenha?.message} dica="Mínimo 8 caracteres, com maiúscula, minúscula e número." obrigatorio>
          <Input id="novaSenha" type="password" autoComplete="new-password" aria-invalid={Boolean(errors.novaSenha)} {...register("novaSenha")} />
        </Campo>
        <Button type="submit" tamanho="lg" className="w-full" carregando={isSubmitting}>Salvar nova senha</Button>
        <button type="button" onClick={() => void sair()} className="w-full text-center text-[12.5px] font-semibold text-muted hover:text-ink">Sair</button>
      </form>
    </AuthLayout>
  );
}
