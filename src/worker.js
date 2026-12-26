const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders }
  });
}

async function askOpenAI(prompt, key, model = "gpt-4o-mini") {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Authorization": `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: "You are ASTRA, one half of a collaborative AI team. Answer accurately and concisely. The user may write in English or Filipino; reply in the same language." },
        { role: "user", content: prompt }
      ]
    })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || "OpenAI request failed");
  return data.choices?.[0]?.message?.content || "";
}

async function askClaude(prompt, key, model = "claude-3-5-haiku-latest") {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
      "anthropic-dangerous-direct-browser-access": "false"
    },
    body: JSON.stringify({
      model,
      max_tokens: 1200,
      system: "You are ASTRA, one half of a collaborative AI team. Answer accurately and concisely. The user may write in English or Filipino; reply in the same language.",
      messages: [{ role: "user", content: prompt }]
    })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || "Claude request failed");
  return (data.content || []).filter(x => x.type === "text").map(x => x.text).join("\n");
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
    const url = new URL(request.url);

    if (url.pathname === "/api/health") return json({ ok: true, name: "ASTRA DUAL AI", version: "1.0.0" });

    if (url.pathname === "/api/chat" && request.method === "POST") {
      try {
        const body = await request.json();
        const prompt = String(body.prompt || "").trim();
        if (!prompt) return json({ error: "Message is required." }, 400);
        if (prompt.length > 12000) return json({ error: "Message is too long (12,000 character limit)." }, 413);

        const openaiKey = String(body.openaiKey || "");
        const claudeKey = String(body.claudeKey || "");
        if (!openaiKey && !claudeKey) return json({ error: "Add at least one provider API key in Settings." }, 400);

        const tasks = [];
        if (openaiKey) tasks.push(askOpenAI(prompt, openaiKey, body.openaiModel).then(answer => ({ provider: "GPT", answer })).catch(error => ({ provider: "GPT", error: error.message })));
        if (claudeKey) tasks.push(askClaude(prompt, claudeKey, body.claudeModel).then(answer => ({ provider: "Claude", answer })).catch(error => ({ provider: "Claude", error: error.message })));

        const results = await Promise.all(tasks);
        const successful = results.filter(x => x.answer);
        if (!successful.length) return json({ error: results.map(x => x.provider + ": " + x.error).join(" | "), results }, 502);

        return json({
          mode: successful.length > 1 ? "collaborative" : "single-provider",
          results,
          response: successful.map(x => "**" + x.provider + "**\n\n" + x.answer).join("\n\n---\n\n")
        });
      } catch (error) {
        return json({ error: error.message || "Unexpected server error." }, 500);
      }
    }

    if (env.ASSETS) return env.ASSETS.fetch(request);
    return json({ error: "Not found" }, 404);
  }
};
