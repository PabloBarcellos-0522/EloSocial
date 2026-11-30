import {
  AMOSTRA_MINIMA,
  percentual,
  type MetricasDTO,
  type MetricasRede,
  type Periodo,
  type RedeSocial,
} from "@elosocial/shared";
import { db, type CampanhaEntity } from "../store/db";
import { intervaloPeriodo } from "../lib/datas";
import { destaqueDeRedes } from "./apresentacao";

function dataSaoPaulo(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

function contarIntencoes(linkId: string, de: string | null, ate: string): number {
  return db.intencoes.filter(
    (i) =>
      i.linkId === linkId &&
      !i.repetida &&
      (de === null || dataSaoPaulo(i.criadaEm) >= de) &&
      dataSaoPaulo(i.criadaEm) <= ate,
  ).length;
}

function visitasDoLink(linkId: string, de: string | null, ate: string): number {
  return db.visitasDoLink(linkId, de ?? "0000-01-01", ate);
}

function variacao(atual: number, anterior: number | null): number | null {
  if (anterior === null || anterior === 0) return null;
  return ((atual - anterior) / anterior) * 100;
}

export function calcularMetricas(campanha: CampanhaEntity, periodo: Periodo): MetricasDTO {
  const intervalo = intervaloPeriodo(periodo);
  const links = db.links.filter((l) => l.campanhaId === campanha.id);

  let totalVisitas = 0;
  let totalCliques = 0;
  let anteriorVisitas = 0;
  let anteriorCliques = 0;

  const porRede: MetricasRede[] = links.map((link) => {
    const visitas = visitasDoLink(link.id, intervalo.de, intervalo.ate);
    const cliques = contarIntencoes(link.id, intervalo.de, intervalo.ate);
    totalVisitas += visitas;
    totalCliques += cliques;

    if (intervalo.anteriorDe && intervalo.anteriorAte) {
      anteriorVisitas += visitasDoLink(link.id, intervalo.anteriorDe, intervalo.anteriorAte);
      anteriorCliques += contarIntencoes(link.id, intervalo.anteriorDe, intervalo.anteriorAte);
    }

    return {
      redeSocial: link.redeSocial as RedeSocial,
      codigo: link.codigo,
      visitas,
      cliques,
      taxa: visitas > 0 ? (cliques / visitas) * 100 : null,
      amostraPequena: visitas < AMOSTRA_MINIMA,
    };
  });

  porRede.sort((a, b) => b.visitas - a.visitas);

  return {
    periodo,
    de: intervalo.de,
    ate: intervalo.ate,
    visitas: totalVisitas,
    cliques: totalCliques,
    taxa: totalVisitas > 0 ? (totalCliques / totalVisitas) * 100 : null,
    saldoInformado: campanha.saldoInformado,
    meta: campanha.meta,
    percentualMeta: percentual(campanha.saldoInformado, campanha.meta),
    variacaoVisitas: variacao(totalVisitas, intervalo.anteriorDe ? anteriorVisitas : null),
    variacaoCliques: variacao(totalCliques, intervalo.anteriorDe ? anteriorCliques : null),
    porRede,
    destaque: destaqueDeRedes(porRede),
  };
}
