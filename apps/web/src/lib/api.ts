const BASE = import.meta.env.VITE_API_BASE ?? "/api/v1";

export class ApiError extends Error {
  codigo: string;
  status: number;
  detalhes?: Array<{ campo: string; mensagem: string }>;

  constructor(status: number, codigo: string, mensagem: string, detalhes?: unknown) {
    super(mensagem);
    this.status = status;
    this.codigo = codigo;
    this.detalhes = Array.isArray(detalhes) ? detalhes : undefined;
  }

  campo(nome: string): string | undefined {
    return this.detalhes?.find((d) => d.campo === nome || d.campo.endsWith(`.${nome}`))?.mensagem;
  }
}

export function mensagemDeErro(erro: unknown): string {
  if (erro instanceof ApiError) return erro.message;
  if (erro instanceof Error) return erro.message;
  return "Ocorreu um erro inesperado.";
}

async function requisitar<T>(caminho: string, opcoes: RequestInit = {}): Promise<T> {
  const headers = new Headers(opcoes.headers);
  if (opcoes.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");

  let resposta: Response;
  try {
    resposta = await fetch(`${BASE}${caminho}`, {
      credentials: "include",
      ...opcoes,
      headers,
    });
  } catch {
    throw new ApiError(
      0,
      "REDE",
      "Não foi possível conectar. Verifique sua internet e tente novamente.",
    );
  }

  if (resposta.status === 204) return undefined as T;

  const texto = await resposta.text();
  const corpo = texto ? JSON.parse(texto) : null;

  if (!resposta.ok) {
    const erro = corpo?.erro ?? {};
    throw new ApiError(
      resposta.status,
      erro.codigo ?? "INTERNO",
      erro.mensagem ?? "Não foi possível concluir a operação.",
      erro.detalhes,
    );
  }

  return corpo as T;
}

export const api = {
  get: <T>(caminho: string) => requisitar<T>(caminho),
  post: <T>(caminho: string, corpo?: unknown) =>
    requisitar<T>(caminho, { method: "POST", body: corpo === undefined ? undefined : JSON.stringify(corpo) }),
  patch: <T>(caminho: string, corpo?: unknown) =>
    requisitar<T>(caminho, { method: "PATCH", body: corpo === undefined ? undefined : JSON.stringify(corpo) }),
  delete: <T>(caminho: string, corpo?: unknown) =>
    requisitar<T>(caminho, { method: "DELETE", body: corpo === undefined ? undefined : JSON.stringify(corpo) }),
};

export function montarQuery(params: Record<string, string | number | boolean | undefined | null | string[]>): string {
  const busca = new URLSearchParams();
  for (const [chave, valor] of Object.entries(params)) {
    if (valor === undefined || valor === null || valor === "") continue;
    if (Array.isArray(valor)) valor.forEach((v) => busca.append(chave, v));
    else busca.set(chave, String(valor));
  }
  const texto = busca.toString();
  return texto ? `?${texto}` : "";
}


export async function uploadImagemCloudinary(file: File, tipo: "campanha"|"atualizacao"|"avatar"="campanha") {
  const assinatura = await api.post<any>("/uploads/assinatura", { tipo });
  if (assinatura.modo === "local") {
    const form = new FormData();
    form.append("file", file);
    form.append("tipo", tipo);
    const resp = await fetch((import.meta.env.VITE_API_BASE ?? "/api/v1") + "/uploads/local", { method: "POST", body: form, credentials: "include" });
    if (!resp.ok) throw new Error("Falha no upload da imagem.");
    const json = await resp.json();
    return String(json.secure_url || json.url);
  }
  const form = new FormData();
  form.append("file", file);
  form.append("api_key", assinatura.apiKey);
  form.append("timestamp", String(assinatura.timestamp));
  form.append("folder", assinatura.folder);
  form.append("signature", assinatura.signature);
  if (assinatura.uploadPreset) form.append("upload_preset", assinatura.uploadPreset);
  const resp = await fetch(`https://api.cloudinary.com/v1_1/${assinatura.cloudName}/image/upload`, { method: "POST", body: form });
  if (!resp.ok) throw new Error("Falha no upload da imagem.");
  const json = await resp.json();
  return String(json.secure_url || json.url);
}
