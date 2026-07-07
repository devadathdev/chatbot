import type { LanguageModelV1 } from "@ai-sdk/provider";

const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL ?? "http://localhost:11434";

export function createOllamaModel(modelName: string): LanguageModelV1 {
  return {
    specificationVersion: "v1",
    provider: "ollama",
    modelId: modelName,
    defaultObjectGenerationMode: "json",

    async doGenerate(options) {
      const res = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: modelName,
          prompt: options.prompt ?? promptFromMessages(options.input),
          stream: false,
          options: {
            temperature: options.temperature ?? 0.7,
            top_p: options.topP ?? 0.9,
            max_tokens: options.maxTokens ?? 4096,
          },
        }),
      });

      if (!res.ok) {
        throw new Error(`Ollama API error: ${res.status} ${res.statusText}`);
      }

      const data = await res.json();

      return {
        text: data.response ?? "",
        finishReason: data.done ? "stop" : "unknown",
        usage: {
          promptTokens: data.prompt_eval_count ?? 0,
          completionTokens: data.eval_count ?? 0,
        },
        rawCall: { rawSettings: {}, rawPrompt: options.prompt ?? "" },
      };
    },

    async doStream(options) {
      const res = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: modelName,
          prompt: options.prompt ?? promptFromMessages(options.input),
          stream: true,
          options: {
            temperature: options.temperature ?? 0.7,
            top_p: options.topP ?? 0.9,
            max_tokens: options.maxTokens ?? 4096,
          },
        }),
      });

      if (!res.ok) {
        throw new Error(`Ollama API error: ${res.status} ${res.statusText}`);
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error("No response body");

      let fullText = "";
      let finished = false;

      const stream: ReadableStream<{
        type: "text-delta";
        textDelta: string;
      }> = new ReadableStream({
        async pull(controller) {
          try {
            while (true) {
              const { done, value } = await reader.read();
              if (done) {
                finished = true;
                controller.close();
                return;
              }
              const lines = new TextDecoder().decode(value).split("\n");
              for (const line of lines) {
                if (!line.trim()) continue;
                try {
                  const parsed = JSON.parse(line);
                  if (parsed.response) {
                    fullText += parsed.response;
                    controller.enqueue({
                      type: "text-delta" as const,
                      textDelta: parsed.response,
                    });
                  }
                  if (parsed.done) {
                    finished = true;
                    controller.close();
                    return;
                  }
                } catch {
                }
              }
            }
          } catch (e) {
            controller.error(e);
          }
        },
        cancel() {
          reader.cancel();
        },
      });

      return {
        stream,
        rawCall: { rawSettings: {}, rawPrompt: "" },
      };
    },
  };
}

function promptFromMessages(
  messages: Array<{ role: string; content: Array<{ type: string; text?: string }> }>
): string {
  return messages
    .map((m) => {
      const text = m.content
        .filter((c) => c.type === "text")
        .map((c) => c.text)
        .join("\n");
      return `${m.role}: ${text}`;
    })
    .join("\n\n");
}
