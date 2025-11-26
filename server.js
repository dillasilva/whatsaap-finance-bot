import express from "express";
import pkg from "whatsapp-web.js";
import qrcode from "qrcode-terminal";
import pkg_pg from "pg";
import dotenv from "dotenv";

dotenv.config();
const { Client, LocalAuth } = pkg;
const { Pool } = pkg_pg;

// Conexão com SUPABASE
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Criar servidor
const app = express();
app.use(express.json());

// Inicializa WhatsApp
const client = new Client({
  authStrategy: new LocalAuth(),
  puppeteer: {
    args: ["--no-sandbox"],
  },
});

client.on("qr", (qr) => {
  console.log("👉 QR Code gerado! Escaneie:");
  qrcode.generate(qr, { small: true });
});

client.on("ready", () => {
  console.log("✅ BOT CONECTADO NO WHATSAPP!");
});

// Quando receber mensagem
client.on("message", async (msg) => {
  const chat = msg.body.trim().toLowerCase();

  // Adicionar gasto (ex: gastei 20 mercado)
  if (chat.startsWith("gastei")) {
    const partes = msg.body.split(" ");
    const valor = parseFloat(partes[1]);
    const descricao = partes.slice(2).join(" ");

    if (!valor) {
      msg.reply("❌ Envie assim: gastei 20 mercado");
      return;
    }

    await pool.query(
      "INSERT INTO gastos (valor, descricao) VALUES ($1,$2)",
      [valor, descricao]
    );

    msg.reply(`✔ Gasto de R$${valor.toFixed(2)} registrado (${descricao})`);
  }

  // Consultar total do mês
  if (chat === "total") {
    const result = await pool.query(
      "SELECT SUM(valor) FROM gastos WHERE created_at > NOW() - INTERVAL '30 days'"
    );

    const total = result.rows[0].sum || 0;

    msg.reply(`📊 Total dos últimos 30 dias: R$${total}`);
  }
});

// Iniciar WhatsApp
client.initialize();

// Rota para o Render testar
app.get("/", (req, res) => res.send("Bot rodando!"));

app.listen(10000, () => console.log("Servidor online na porta 10000"));
