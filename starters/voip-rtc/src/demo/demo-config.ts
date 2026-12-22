import type { BuilderConfig, BuilderProviderOption } from "../domain/builder/types.js";
import type { OnboardingEnvField, OnboardingState } from "../domain/onboarding/types.js";
import type { RuntimeConfig } from "../domain/runtime/config.js";

const provider = (
  id: string,
  label: string,
  defaultModel: string,
  configured = true,
): BuilderProviderOption => ({
  configured,
  defaultModel,
  id,
  label,
  models: [defaultModel],
});

export const demoBuilderConfig: BuilderConfig = {
  availability: {
    databaseProvisioner: true,
    deepseek: true,
    knowledgeStore: true,
    knowledgeVerifier: true,
    research: true,
    voyage: true,
  },
  defaults: {
    documentIngestionQuotaPerIp: 20,
    documentIngestionQuotaWindowMs: 60_000,
    documentParseTimeoutMs: 5000,
    knowledgeVerificationModel: "kimi-k2.6",
    knowledgeVerificationPasses: 3,
    knowledgeVerificationProvider: "kimi",
    promptModel: "gemini-3.5-flash",
    promptProvider: "gemini",
    researchBudget: {
      maxCycles: 5,
      maxEstimatedCostUsd: 0.25,
      maxEstimatedTokens: 12_000,
      maxQueriesPerCycle: 4,
      maxSources: 10,
    },
    researchModel: "deepseek-v4-pro",
    researchProvider: "deepseek",
    voyageEmbeddingDimensions: 1024,
    voyageEmbeddingModel: "voyage-4",
  },
  providers: {
    prompt: [
      provider("gemini", "Gemini", "gemini-3.5-flash"),
      provider("deepseek", "DeepSeek", "deepseek-v4-pro"),
      provider("qwen", "Qwen", "qwen-plus", false),
    ],
    research: [
      provider("deepseek", "DeepSeek", "deepseek-v4-pro"),
      provider("qwen", "Qwen", "qwen-plus", false),
    ],
    verification: [provider("kimi", "Kimi", "kimi-k2.6")],
  },
  strategies: ["vector", "lexical", "hybrid", "raptor", "kg", "hybrid_kg"],
  toolRegistry: [
    {
      category: "knowledge",
      description: "Look up the agent's documents before answering.",
      name: "search_knowledge",
      permissions: ["knowledge:read"],
      requiresKnowledge: true,
      selectedByDefault: true,
      title: "Search knowledge",
    },
    {
      category: "productivity",
      description: "Write a structured summary once the call is over.",
      name: "create_summary",
      permissions: ["summary:create"],
      selectedByDefault: true,
      title: "Create summary",
    },
    {
      category: "routing",
      description: "Pass the call to a person when the agent is unsure.",
      name: "handoff_to_human",
      permissions: ["handoff:create"],
      title: "Handoff to human",
    },
    {
      category: "workflow",
      description: "Create a follow-up task after the caller agrees.",
      name: "schedule_follow_up",
      permissions: ["task:create"],
      title: "Schedule follow-up",
    },
  ],
};

export const demoRuntimeConfig: RuntimeConfig = {
  browserAudio: { channels: 1, encoding: "pcm16", sampleRate: 24_000 },
  defaultProviderId: "gemini",
  providers: [
    {
      defaultModel: "gemini-3.1-flash-live-preview",
      defaultVoice: "Puck",
      enabled: true,
      id: "gemini",
      inputSampleRate: 16_000,
      kind: "gemini-live",
      label: "Gemini Live",
      missingEnv: [],
      models: ["gemini-3.1-flash-live-preview"],
      outputSampleRate: 24_000,
      voices: ["Puck", "Kore", "Charon", "Aoede"],
    },
    {
      defaultModel: "gpt-realtime-1.5",
      defaultVoice: "marin",
      enabled: false,
      id: "openai",
      inputSampleRate: 24_000,
      kind: "openai-realtime",
      label: "OpenAI Realtime",
      missingEnv: ["OPENAI_API_KEY"],
      models: ["gpt-realtime-1.5"],
      outputSampleRate: 24_000,
      voices: ["marin", "cedar"],
    },
  ],
  wsUrl: "ws://127.0.0.1:8787/voice/ws?tenantId=local&userId=demo",
};

const field = (
  name: string,
  group: OnboardingEnvField["group"],
  label: string,
  description: string,
  extra: Partial<OnboardingEnvField> = {},
): OnboardingEnvField => ({
  configured: false,
  description,
  group,
  label,
  name,
  source: extra.configured ? "local" : "missing",
  ...extra,
});

export const demoSetup: OnboardingState = {
  dependencies: [
    ["docker-cli", "Docker CLI", "ok"],
    ["docker-daemon", "Docker daemon", "optional"],
    ["kubectl-cli", "kubectl CLI", "optional"],
    ["opentofu-cli", "OpenTofu CLI", "optional"],
    ["temporal-cli", "Temporal CLI", "optional"],
  ].map(([id, label, status]) => ({
    command: "",
    detail: "",
    docsUrl: "https://docs.docker.com/get-started/get-docker/",
    id,
    label,
    required: false,
    status: status as "ok" | "optional",
  })),
  env: {
    fields: [
      field("GEMINI_API_KEY", "voice", "Gemini API key", "Enables Gemini Live voice and the Gemini planner.", { configured: true, maskedValue: "••••••••", secret: true }),
      field("GEMINI_REALTIME_VOICE", "voice", "Gemini voice", "Voice name used by Gemini Live.", { configured: true, value: "Puck" }),
      field("OPENAI_API_KEY", "voice", "OpenAI API key", "Enables OpenAI Realtime voice.", { secret: true }),
      field("DEFAULT_REALTIME_PROVIDER", "voice", "Voice provider", "Used when an agent does not choose one.", { configured: true, options: ["gemini", "openai"], value: "gemini" }),
      field("DEEPSEEK_API_KEY", "builder", "DeepSeek API key", "Enables research and planning.", { configured: true, maskedValue: "••••••••", secret: true }),
      field("KIMI_API_KEY", "builder", "Kimi API key", "Enables the verifier.", { secret: true }),
      field("DATABASE_URL", "knowledge", "Postgres URL", "Where documents and vectors are stored.", { configured: true, maskedValue: "••••••••", secret: true }),
      field("VOYAGE_API_KEY", "knowledge", "Voyage API key", "Turns documents into searchable vectors.", { secret: true }),
      field("REDIS_URL", "infra", "Redis URL", "Keeps what agents learn between calls.", { secret: true }),
      field("BUILDER_INFRA_APPLY_DRIVER", "infra", "Apply driver", "How infrastructure plans are applied.", { configured: true, options: ["dev-local", "external", "k3s-docker", "kubectl"], value: "dev-local" }),
      field("BUILDER_INFRA_COMPUTE_TARGET", "infra", "Compute target", "Where plans are written for.", { configured: true, options: ["local", "k3s", "kubernetes"], value: "local" }),
      field("VOICE_DEV_AUTH_TOKEN", "auth", "Server token", "Protects the builder and voice routes.", { secret: true }),
    ],
    requirements: [
      {
        candidateKeys: ["GEMINI_API_KEY"], group: "voice", id: "voice-provider-key",
        label: "A voice provider", message: "One Gemini or OpenAI key, to run a call.",
        mode: "any", satisfied: true, severity: "required",
      },
      {
        candidateKeys: ["DEEPSEEK_API_KEY"], group: "builder", id: "builder-research-key",
        label: "A builder model", message: "One DeepSeek or Qwen key, to plan and research.",
        mode: "any", satisfied: true, severity: "required",
      },
      {
        candidateKeys: ["VOYAGE_API_KEY"], group: "knowledge", id: "knowledge-store",
        label: "Document search", message: "Postgres and a Voyage key, so agents can use documents.",
        mode: "all", satisfied: false, severity: "recommended",
      },
      {
        candidateKeys: ["REDIS_URL"], group: "infra", id: "learning-runtime",
        label: "Learning after calls", message: "Redis, to remember what callers taught the agent.",
        mode: "all", satisfied: false, severity: "recommended",
      },
    ],
    store: { format: "dotenv", path: ".env.local", restartRequired: true },
  },
};
