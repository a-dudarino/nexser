const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "qwen2.5:3b";
const LLM_TIMEOUT_MS = Number(process.env.LLM_TIMEOUT_MS || 120000);

export async function generate({ system, messages = [], temperature = 0.4, maxTokens = 700, format = undefined } = {}) {
  const provider = (process.env.LLM_PROVIDER || "ollama").toLowerCase();

  if (provider === "ollama") {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), LLM_TIMEOUT_MS);

    try {
      const response = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
           model: OLLAMA_MODEL,
           stream: false,
           keep_alive: "10m",
           format,
          messages: [{ role: "system", content: system }, ...messages],
          options: { temperature, num_predict: maxTokens },
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`ollama_http_${response.status}`);
      }

      const data = await response.json();
      const reply = data?.message?.content;
      if (typeof reply !== "string" || reply.trim().length === 0) {
        throw new Error("ollama_malformed_response");
      }
      return reply.trim();
    } catch (error) {
      if (error?.name === "AbortError") {
        throw new Error("ollama_timeout");
      }
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }

  throw new Error(`unsupported_llm_provider_${provider}`);
}

export async function checkLlmHealth() {
  const provider = (process.env.LLM_PROVIDER || "ollama").toLowerCase();
  if (provider !== "ollama") return { ok: false, provider, reason: "not_implemented" };

  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/tags`);
    if (!response.ok) return { ok: false, provider, reason: `http_${response.status}` };
    const data = await response.json();
    const available = Array.isArray(data?.models)
      ? data.models.some((model) => model?.name === OLLAMA_MODEL)
      : false;
    return { ok: available, provider, model: OLLAMA_MODEL, available };
  } catch (error) {
    return { ok: false, provider, model: OLLAMA_MODEL, reason: error.message };
  }
}
