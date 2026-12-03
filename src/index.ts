import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const DEFAULT_BASE_URL = (process.env.RUNBARE_BASE_URL || "http://127.0.0.1:8080/v1").replace(/\/+$/, "");
const BARE_BIN = process.env.RUNBARE_BIN || "bare";

const COMPAT = {
  supportsDeveloperRole: false,
  supportsStore: false,
  supportsReasoningEffort: true,
  supportsUsageInStreaming: true,
  maxTokensField: "max_tokens" as const,
};

const ALIASED_REFS = new Set([
  "hf://tlpinney/runbare-inkling-2-mini",
  "hf://tlpinney/runbare-qwen3-4b",
]);

const BUILTIN_MODELS = [
  {
    id: "inkling-2-mini",
    name: "Inkling-2-Mini (26.4B / 3.4B MoE · Q2M3)",
    reasoning: true,
    input: ["text"] as ("text" | "image")[],
    cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    contextWindow: 32768,
    maxTokens: 2048,
    compat: COMPAT,
  },
  {
    id: "qwen3-4b",
    name: "Qwen3-4B-Instruct-2507 (Q4M3 + EAGLE-3)",
    reasoning: false,
    input: ["text"] as ("text" | "image")[],
    cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    contextWindow: 32768,
    maxTokens: 8192,
    compat: COMPAT,
  },
];

async function runBare(args: string[]): Promise<string> {
  const { stdout, stderr } = await execFileAsync(BARE_BIN, args, {
    timeout: 60_000,
    maxBuffer: 4 * 1024 * 1024,
  });
  return [stdout.trim(), stderr.trim()].filter(Boolean).join("\n");
}

export default function (pi: ExtensionAPI) {
  pi.registerProvider("runbare", {
    baseUrl: DEFAULT_BASE_URL,
    apiKey: process.env.RUNBARE_API_KEY || "runbare",
    api: "openai-completions",
    models: BUILTIN_MODELS,
    refreshModels: async ({ signal }) => {
      const merged = new Map(BUILTIN_MODELS.map((m) => [m.id, m]));
      try {
        const res = await fetch(`${DEFAULT_BASE_URL}/models`, { signal });
        if (res.ok) {
          const json = (await res.json()) as { data?: Array<{ id?: string }> };
          for (const item of json.data ?? []) {
            if (!item.id || merged.has(item.id) || ALIASED_REFS.has(item.id)) continue;
            merged.set(item.id, {
              id: item.id,
              name: `${item.id} (runbare)`,
              reasoning: item.id.includes("inkling"),
              input: ["text"],
              cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
              contextWindow: 32768,
              maxTokens: item.id.includes("inkling") ? 2048 : 8192,
              compat: COMPAT,
            });
          }
        }
      } catch {
        // bared may be stopped (scale-to-zero) — fall back to built-in catalog
      }
      return Array.from(merged.values());
    },
  });

  pi.registerCommand("runbare", {
    description: "Manage local runbare bare-metal micro-VMs (ps | images | pull <model> | run <model> | stop <model>)",
    handler: async (args, ctx) => {
      const parts = args.trim().split(/\s+/).filter(Boolean);
      const sub = parts[0] || "ps";
      try {
        const out = await runBare(parts.length > 0 ? parts : ["ps"]);
        ctx.ui.notify(out || `bare ${sub}: ok`, "info");
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        ctx.ui.notify(`bare ${sub} failed: ${msg}`, "error");
      }
    },
  });
}
