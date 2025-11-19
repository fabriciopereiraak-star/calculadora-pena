const express = require("express");
const router = express.Router();
const { calcularPena } = require("../controllers/calculoPenaController");

// Rota principal de cálculo de pena
router.post("/calculo-pena", (req, res) => {
  try {
    const dados = req.body; // dados enviados pelo app / sistema web
    const resultado = calcularPena(dados);
    return res.json({ sucesso: true, resultado });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      sucesso: false,
      mensagem: "Erro interno ao calcular a pena.",
    });
  }
});

module.exports = router;
