import { AMOSTRA_MINIMA, percentual, type MetricasDTO, type MetricasRede, type Periodo, type RedeSocial } from "@elosocial/shared";
import { intervaloPeriodo } from "../lib/datas";
import { destaqueDeRedes } from "./apresentacao";
import { metricasAgregadas } from "../repos/index";

function variacao(atual: number, anterior: number | null): number | null {
  if (anterior === null || anterior === 0) return null;
  return ((atual - anterior) / anterior) * 100;
}

export async function calcularMetricas(campanha: any, periodo: Periodo): Promise<MetricasDTO> {
  const intervalo = intervaloPeriodo(periodo);
  const atual = await metricasAgregadas(campanha.id, intervalo.de, intervalo.ate);
  const anterior = intervalo.anteriorDe && intervalo.anteriorAte ? await metricasAgregadas(campanha.id, intervalo.anteriorDe, intervalo.anteriorAte) : null;

  let totalVisitas = 0, totalCliques = 0, anteriorVisitas = 0, anteriorCliques = 0;
  const anteriorMap = new Map((anterior ?? []).map((r: any) => [r.codigo, r]));
  const porRede: MetricasRede[] = atual.map((r: any) => {
    const visitas = Number(r.visitas ?? 0);
    const cliques = Number(r.cliques ?? 0);
    totalVisitas += visitas; totalCliques += cliques;
    const a = anteriorMap.get(r.codigo);
    if (a) { anteriorVisitas += Number(a.visitas ?? 0); anteriorCliques += Number(a.cliques ?? 0); }
    return { redeSocial: r.redeSocial as RedeSocial, codigo: r.codigo, visitas, cliques, taxa: visitas > 0 ? (cliques / visitas) * 100 : null, amostraPequena: visitas < AMOSTRA_MINIMA };
  }).sort((a,b)=>b.visitas-a.visitas);

  return {
    periodo, de: intervalo.de, ate: intervalo.ate,
    visitas: totalVisitas, cliques: totalCliques,
    taxa: totalVisitas > 0 ? (totalCliques / totalVisitas) * 100 : null,
    saldoInformado: String(campanha.saldoInformado ?? "0.00"),
    meta: String(campanha.meta ?? "0.00"),
    percentualMeta: percentual(String(campanha.saldoInformado ?? "0.00"), String(campanha.meta ?? "0.00")),
    variacaoVisitas: variacao(totalVisitas, intervalo.anteriorDe ? anteriorVisitas : null),
    variacaoCliques: variacao(totalCliques, intervalo.anteriorDe ? anteriorCliques : null),
    porRede, destaque: destaqueDeRedes(porRede),
  };
}
