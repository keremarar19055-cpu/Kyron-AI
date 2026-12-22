const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "30kb" }));
app.use(rateLimit({ windowMs: 60000, limit: 30 }));
app.use(express.static("public"));

app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    name: "KYRON AI",
    provider: "xAI",
    aiConfigured: Boolean(process.env.XAI_API_KEY)
  });
});

app.post("/api/chat", async (req, res) => {
  try {
    const key = process.env.XAI_API_KEY;

    if (!key) {
      return res.status(503).json({
        error: "XAI_API_KEY ayarlanmamış."
      });
    }

    const messages = Array.isArray(req.body.messages)
      ? req.body.messages.slice(-12)
      : [];

    const input = [
      {
        role: "system",
        content: "Sen KYRON AI'sin. Kerem Studios tarafından geliştirildin. Türkçe konuş, açık ve doğru cevap ver."
      },
      ...messages
        .filter(m =>
          m &&
          ["user", "assistant"].includes(m.role) &&
          typeof m.content === "string"
        )
        .map(m => ({
          role: m.role,
          content: m.content.slice(0, 4000)
        }))
    ];

    const response = await fetch(
      "https://api.x.ai/v1/responses",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${key}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: process.env.XAI_MODEL || "grok-4.1-fast",
          input,
          max_output_tokens: 1200
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(502).json({
        error: data.error?.message || "Grok API hatası."
      });
    }

    const answer = (data.output || [])
      .flatMap(item => item.content || [])
      .filter(item => item.type === "output_text")
      .map(item => item.text)
      .join("\n");

    res.json({
      reply: answer || "Grok boş yanıt döndürdü."
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Sunucu hatası."
    });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`KYRON AI running on ${PORT}`);
});
