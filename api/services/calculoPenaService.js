// Service responsável pela lógica de cálculo de pena.
// Estrutura pensada para produto profissional: 3 fases, regime, progressão e datas.

// ---------- Funções auxiliares ----------

function anosMesesDiasParaDias({ anos = 0, meses = 0, dias = 0 } = {}) {
  return anos * 365 + meses * 30 + dias;
}

function somarDiasData(dataISO, dias) {
  if (!dataISO) return null;
  const d = new Date(dataISO);
  if (isNaN(d.getTime())) return null;
  d.setDate(d.getDate() + dias);
  // Retorna no formato YYYY-MM-DD
  return d.toISOString().slice(0, 10);
}

// Definição simplificada de regime inicial (para evoluir depois)
function definirRegimeInicial(penaTotalDias, { hediondo = false, reincidente = false } = {}) {
  const anos = penaTotalDias / 365;

  if (hediondo || anos > 8) return "fechado";
  if (anos > 4 || reincidente) return "semiaberto";
  return "aberto";
}

// Frações simplificadas de progressão (serão refinadas juridicamente depois)
function obterFracoesProgressao({ hediondo = false, reincidente = false } = {}) {
  // Modelo inicial, depois ajustamos com base fina na LEP (redações)
  let fracaoLeiAntiga = 1 / 6; // não hediondo, primário
  let fracaoLeiNova = 1 / 6;

  if (!hediondo && reincidente) {
    fracaoLeiAntiga = 1 / 5;
    fracaoLeiNova = 1 / 5;
  }

  if (hediondo && !reincidente) {
    fracaoLeiAntiga = 2 / 5;
    fracaoLeiNova = 2 / 5;
  }

  if (hediondo && reincidente) {
    fracaoLeiAntiga = 3 / 5;
    fracaoLeiNova = 3 / 5;
  }

  // Aqui depois podemos diferenciar melhor lei antiga x lei nova
  return { fracaoLeiAntiga, fracaoLeiNova };
}

// ---------- Função principal de cálculo ----------

function calcularPenaBase(dados) {
  // Fallback para compatibilidade com o modelo antigo (penaBaseAnos etc.)
  const penaBaseEntrada =
    dados.penaBase ||
    {
      anos: dados.penaBaseAnos || 0,
      meses: dados.penaBaseMeses || 0,
      dias: dados.penaBaseDias || 0,
    };

  const penaAbstrata = dados.penaAbstrata || dados.penaAbstrata || {
    minAnos: dados.penaMinima || 0,
    minMeses: 0,
    minDias: 0,
    maxAnos: dados.penaMaxima || 0,
    maxMeses: 0,
    maxDias: 0,
  };

  const circunstanciasJudiciais = dados.circunstanciasJudiciais || {};
  const agravantes = dados.agravantes || [];
  const atenuantes = dados.atenuantes || [];
  const causasAumento = dados.causasAumento || [];
  const causasDiminuicao = dados.causasDiminuição || dados.causasDiminuição || dados.causasDiminicao || [];
  const hediondo = !!dados.hediondo || !!dados.equiparadoHediondo;
  const reincidente = !!dados.reincidente;
  const dataInicioPena = dados.dataInicioPena || null;

  // ---------- FASE 1: Pena-base (art. 59 CP) ----------
  const penaBaseDias = anosMesesDiasParaDias(penaBaseEntrada);

  // (Aqui futuramente podemos aplicar ponderação sobre circunstanciasJudiciais)
  const fase1 = {
    dias: penaBaseDias,
    detalhamento: "Pena-base definida conforme parâmetros informados (art. 59 CP).",
    circunstanciasJudiciais,
  };

  // ---------- FASE 2: Agravantes e Atenuantes ----------
  let diasAposFase2 = penaBaseDias;

  // Modelo inicial: cada agravante +5%, cada atenuante -5%
  const fatorAgravantes = 1 + 0.05 * agravantes.length;
  const fatorAtenuantes = 1 - 0.05 * atenuantes.length;

  diasAposFase2 = Math.round(penaBaseDias * fatorAgravantes * fatorAtenuantes);

  const fase2 = {
    diasAntes: penaBaseDias,
    diasDepois: diasAposFase2,
    agravantesAplicadas: agravantes,
    atenuantesAplicadas: atenuantes,
    logica: "Modelo inicial: +5% por agravante, -5% por atenuante (ajustável).",
  };

  // ---------- FASE 3: Causas de aumento e diminuição ----------
  let diasAposFase3 = diasAposFase2;

  let multiplicadorAumento = 1;
  causasAumento.forEach((c) => {
    if (typeof c.fracao === "number" && c.fracao > 0) {
      multiplicadorAumento *= 1 + c.fracao;
    }
  });

  let multiplicadorDiminuicao = 1;
  causasDiminuicao.forEach((c) => {
    if (typeof c.fracao === "number" && c.fracao > 0 && c.fracao < 1) {
      multiplicadorDiminuicao *= 1 - c.fracao;
    }
  });

  diasAposFase3 = Math.round(diasAposFase2 * multiplicadorAumento * multiplicadorDiminuicao);

  const fase3 = {
    diasAntes: diasAposFase2,
    diasDepois: diasAposFase3,
    aumentos: causasAumento,
    diminuicoes: causasDiminuicao,
    logica: "Modelo multiplicativo acumulado (1 + fração) para aumentos e (1 - fração) para diminuições.",
  };

  // ---------- Resultado consolidado da pena ----------
  const penaTotalDias = diasAposFase3;

  const regimeInicial = definirRegimeInicial(penaTotalDias, { hediondo, reincidente });

  // ---------- Progressão (lei antiga x lei nova – modelo inicial) ----------
  const { fracaoLeiAntiga, fracaoLeiNova } = obterFracoesProgressao({ hediondo, reincidente });

  const diasProgressaoLeiAntiga = Math.round(penaTotalDias * fracaoLeiAntiga);
  const diasProgressaoLeiNova = Math.round(penaTotalDias * fracaoLeiNova);

  const dataProgressaoLeiAntiga = somarDiasData(dataInicioPena, diasProgressaoLeiAntiga);
  const dataProgressaoLeiNova = somarDiasData(dataInicioPena, diasProgressaoLeiNova);
  const dataTermino = somarDiasData(dataInicioPena, penaTotalDias);

  let maisBenefica = null;
  if (diasProgressaoLeiAntiga && diasProgressaoLeiNova) {
    maisBenefica = diasProgressaoLeiAntiga <= diasProgressaoLeiNova ? "leiAntiga" : "leiNova";
  }

  const datas = {
    dataInicio: dataInicioPena,
    dataTermino,
    progressoes: {
      leiAntiga: {
        fracao: fracaoLeiAntiga,
        diasParaProgressao: diasProgressaoLeiAntiga,
        dataPrevista: dataProgressaoLeiAntiga,
      },
      leiNova: {
        fracao: fracaoLeiNova,
        diasParaProgressao: diasProgressaoLeiNova,
        dataPrevista: dataProgressaoLeiNova,
      },
      maisBenefica,
    },
  };

  // ---------- Montagem final no formato "profissional" ----------

  return {
    tabelaCalculo: {
      fase1_penaBase: fase1,
      fase2_agravantesAtenuantes: fase2,
      fase3_causasAumentosDiminuições: fase3,
    },
    penaTotalDias,
    regimeInicial,
    datas,
    observacoes:
      "Cálculo gerado em modo inicial. A lógica penal (frações, parâmetros e fundamentos) será refinada conforme as leis, precedentes e políticas do produto.",
  };
}

module.exports = {
  calcularPenaBase,
};
