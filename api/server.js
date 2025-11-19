const express = require("express");
const app = express();
const port = 3000;

const calculoPenaRoutes = require("./routes/calculoPenaRoutes");

// Middleware para permitir JSON
app.use(express.json());

// Rota de teste simples
app.get("/ping", (req, res) => {
  res.json({ message: "API está ativa e funcionando!" });
});

// Rotas de cálculo de pena
app.use("/api", calculoPenaRoutes);

// Iniciar servidor
app.listen(port, () => {
  console.log(`Servidor rodando na porta ${port}`);
});
