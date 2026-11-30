import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { LoginInput, RegistroInput, SessaoDTO } from "@elosocial/shared";
import { api, ApiError } from "../lib/api";

interface AuthContexto {
  sessao: SessaoDTO | null;
  usuario: SessaoDTO["usuario"] | null;
  organizacao: SessaoDTO["organizacao"] | null;
  carregando: boolean;
  entrar: (dados: LoginInput) => Promise<SessaoDTO>;
  registrar: (dados: RegistroInput) => Promise<SessaoDTO>;
  sair: () => Promise<void>;
  atualizar: () => Promise<void>;
}

const Contexto = createContext<AuthContexto | null>(null);

const CHAVE = ["sessao"];

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<SessaoDTO | null>({
    queryKey: CHAVE,
    queryFn: async () => {
      try {
        return await api.get<SessaoDTO>("/auth/me");
      } catch (erro) {
        if (erro instanceof ApiError && erro.status === 401) return null;
        throw erro;
      }
    },
    retry: false,
    staleTime: 60_000,
  });

  const entrar = useCallback(
    async (dados: LoginInput) => {
      const sessao = await api.post<SessaoDTO>("/auth/login", dados);
      queryClient.setQueryData(CHAVE, sessao);
      return sessao;
    },
    [queryClient],
  );

  const registrar = useCallback(
    async (dados: RegistroInput) => {
      const sessao = await api.post<SessaoDTO>("/auth/registro", dados);
      queryClient.setQueryData(CHAVE, sessao);
      return sessao;
    },
    [queryClient],
  );

  const sair = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== "sessao" });
      queryClient.setQueryData(CHAVE, null);
    }
  }, [queryClient]);

  const atualizar = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: CHAVE });
  }, [queryClient]);

  const valor = useMemo<AuthContexto>(
    () => ({
      sessao: data ?? null,
      usuario: data?.usuario ?? null,
      organizacao: data?.organizacao ?? null,
      carregando: isLoading,
      entrar,
      registrar,
      sair,
      atualizar,
    }),
    [data, isLoading, entrar, registrar, sair, atualizar],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useAuth(): AuthContexto {
  const contexto = useContext(Contexto);
  if (!contexto) throw new Error("useAuth deve ser usado dentro de AuthProvider");
  return contexto;
}
