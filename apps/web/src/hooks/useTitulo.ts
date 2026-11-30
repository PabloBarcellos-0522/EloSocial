import { useEffect } from "react";

export function useTitulo(titulo: string, descricao?: string) {
  useEffect(() => {
    document.title = titulo ? `${titulo} · EloSocial` : "EloSocial · Doação direta para quem precisa";
    if (descricao) {
      let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
      if (!meta) {
        meta = document.createElement("meta");
        meta.name = "description";
        document.head.appendChild(meta);
      }
      meta.content = descricao;
    }
  }, [titulo, descricao]);
}
