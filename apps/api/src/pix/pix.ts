import QRCode from "qrcode";

export function crc16(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function tlv(id: string, valor: string): string {
  return `${id}${String(valor.length).padStart(2, "0")}${valor}`;
}

export function normalizarTextoPix(valor: string, limite: number): string {
  return valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, limite);
}

export interface DadosPix {
  chave: string;
  nomeRecebedor: string;
  cidade: string;
  valor: string;
  txid: string;
}

export function montarPayloadPix(dados: DadosPix): string {
  const contaRecebedor =
    tlv("00", "br.gov.bcb.pix") + tlv("01", dados.chave.slice(0, 77));
  const adicional = tlv("05", dados.txid.slice(0, 25));

  const semCrc =
    tlv("00", "01") +
    tlv("01", "11") +
    tlv("26", contaRecebedor) +
    tlv("52", "0000") +
    tlv("53", "986") +
    tlv("54", Number(dados.valor).toFixed(2)) +
    tlv("58", "BR") +
    tlv("59", normalizarTextoPix(dados.nomeRecebedor, 25)) +
    tlv("60", normalizarTextoPix(dados.cidade, 15)) +
    tlv("62", adicional) +
    "6304";

  return semCrc + crc16(semCrc);
}

export async function gerarQrCodeSvg(payload: string): Promise<string> {
  return QRCode.toString(payload, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 1,
    width: 320,
    color: { dark: "#0F6B5E", light: "#FFFFFF" },
  });
}

const ALFABETO = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

export function gerarTxid(existe: (txid: string) => boolean): string {
  for (let tentativa = 0; tentativa < 20; tentativa++) {
    let txid = "";
    for (let i = 0; i < 25; i++) txid += ALFABETO[Math.floor(Math.random() * ALFABETO.length)];
    if (!existe(txid)) return txid;
  }
  throw new Error("Não foi possível gerar um txid único.");
}
