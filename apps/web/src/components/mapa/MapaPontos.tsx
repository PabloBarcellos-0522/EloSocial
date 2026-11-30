import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { PontoDoacaoDTO } from "@elosocial/shared";
import { ITEM_DOACAO_LABEL } from "@elosocial/shared";

const ICONE = L.divIcon({
  className: "elosocial-pin",
  html: `
    <span style="position:relative;display:grid;place-items:center;width:34px;height:34px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#0f6b5e;border:2.5px solid #fff;box-shadow:0 6px 14px rgba(6,38,34,.35);">
      <span style="transform:rotate(45deg);display:grid;place-items:center;width:14px;height:14px;border-radius:50%;background:#e07a2f;"></span>
    </span>`,
  iconSize: [34, 34],
  iconAnchor: [17, 34],
  popupAnchor: [0, -32],
});

function conteudoPopup(ponto: PontoDoacaoDTO): HTMLElement {
  const raiz = document.createElement("div");
  raiz.className = "p-4";

  const titulo = document.createElement("p");
  titulo.className = "text-[14px] font-bold text-ink leading-snug";
  titulo.textContent = ponto.nome;
  raiz.appendChild(titulo);

  const org = document.createElement("p");
  org.className = "mt-1 text-[11.5px] font-medium text-brand-700";
  org.textContent = `${ponto.organizacao?.nome ?? "Organização"} · ${ponto.organizacao?.verificada ? "verificada" : "em verificação"}`;
  raiz.appendChild(org);

  const endereco = document.createElement("p");
  endereco.className = "mt-2 text-[12px] leading-relaxed text-muted";
  endereco.textContent = `${ponto.endereco} — ${ponto.cidade}/${ponto.uf}`;
  raiz.appendChild(endereco);

  const horario = document.createElement("p");
  horario.className = "mt-1 text-[11.5px] text-muted";
  horario.textContent = ponto.horario;
  raiz.appendChild(horario);

  const itens = document.createElement("div");
  itens.className = "mt-2.5 flex flex-wrap gap-1";
  ponto.itensAceitos.slice(0, 5).forEach((item) => {
    const chip = document.createElement("span");
    chip.className =
      "rounded-full bg-brand-100 px-2 py-0.5 text-[10px] font-semibold text-brand-700";
    chip.textContent = ITEM_DOACAO_LABEL[item] ?? item;
    itens.appendChild(chip);
  });
  raiz.appendChild(itens);

  const acoes = document.createElement("div");
  acoes.className = "mt-3 flex gap-2";

  const rota = document.createElement("a");
  rota.href = `https://www.google.com/maps/dir/?api=1&destination=${ponto.latitude},${ponto.longitude}`;
  rota.target = "_blank";
  rota.rel = "noopener noreferrer";
  rota.className =
    "inline-flex h-8 flex-1 items-center justify-center rounded-lg bg-brand-600 px-2 text-[11.5px] font-semibold text-white";
  rota.textContent = "Traçar rota";
  acoes.appendChild(rota);

  if (ponto.campanhaSlug) {
    const campanha = document.createElement("a");
    campanha.href = `/c/${ponto.campanhaSlug}`;
    campanha.className =
      "inline-flex h-8 flex-1 items-center justify-center rounded-lg border border-line px-2 text-[11.5px] font-semibold text-ink";
    campanha.textContent = "Ver campanha";
    acoes.appendChild(campanha);
  }

  raiz.appendChild(acoes);
  return raiz;
}

export function MapaPontos({
  pontos,
  selecionadoId,
  aoSelecionar,
}: {
  pontos: PontoDoacaoDTO[];
  selecionadoId?: string | null;
  aoSelecionar?: (id: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapaRef = useRef<L.Map | null>(null);
  const camadaRef = useRef<L.LayerGroup | null>(null);
  const marcadoresRef = useRef<Map<string, L.Marker>>(new Map());
  const callbackRef = useRef(aoSelecionar);
  const [pronto, setPronto] = useState(false);

  callbackRef.current = aoSelecionar;

  useEffect(() => {
    if (!containerRef.current || mapaRef.current) return;
    const mapa = L.map(containerRef.current, {
      center: [-20.32, -40.34],
      zoom: 9,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: "abcd",
      maxZoom: 19,
    }).addTo(mapa);

    camadaRef.current = L.layerGroup().addTo(mapa);
    mapaRef.current = mapa;
    setPronto(true);

    return () => {
      mapa.remove();
      mapaRef.current = null;
      camadaRef.current = null;
      marcadoresRef.current.clear();
    };
  }, []);

  useEffect(() => {
    if (!pronto) return;
    const camada = camadaRef.current;
    const mapa = mapaRef.current;
    if (!camada || !mapa) return;

    camada.clearLayers();
    marcadoresRef.current.clear();

    pontos.forEach((ponto) => {
      const marcador = L.marker([ponto.latitude, ponto.longitude], { icon: ICONE, title: ponto.nome }).addTo(camada);
      marcador.bindPopup(() => conteudoPopup(ponto), { maxWidth: 280, closeButton: true });
      marcador.on("click", () => callbackRef.current?.(ponto.id));
      marcadoresRef.current.set(ponto.id, marcador);
    });

    if (pontos.length > 0) {
      const limites = L.latLngBounds(pontos.map((p) => [p.latitude, p.longitude] as [number, number]));
      mapa.fitBounds(limites.pad(0.18), { maxZoom: 12 });
    }
  }, [pontos, pronto]);

  useEffect(() => {
    if (!selecionadoId) return;
    const mapa = mapaRef.current;
    const marcador = marcadoresRef.current.get(selecionadoId);
    if (!mapa || !marcador) return;
    mapa.flyTo(marcador.getLatLng(), 14, { duration: 0.8 });
    marcador.openPopup();
  }, [selecionadoId]);

  return <div ref={containerRef} className="h-full w-full" aria-label="Mapa interativo de pontos de doação" />;
}
