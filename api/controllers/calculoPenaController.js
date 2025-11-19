const { calcularPenaBase } = require("../services/calculoPenaService");

// Controller: recebe os dados da rota e delega para o service
function calcularPena(dados) {
  // Aqui futuramente podemos validar os dados, aplicar regras específicas etc.
  const resultado = calcularPenaBase(dados);
  return resultado;
}

module.exports = {
  calcularPena,
};
