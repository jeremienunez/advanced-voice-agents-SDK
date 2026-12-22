import {
  createInMemoryPendingActionPort,
  ToolExecutionPolicyEngine,
  type ToolArgumentValidator,
  type VoiceSessionTool,
} from "../../../src/server/index.js";
import { assert } from "./fake-realtime-provider.js";

type Schema = Record<string, unknown>;

/** [case, schema of the "value" argument, accepted values, refused values with the
    text the model gets back so it can correct itself] */
const CASES: Array<[string, Schema, unknown[], Array<[unknown, string]>]> = [
  ["type", { type: "string" }, ["a"], [[1, '"value" must be string']]],
  ["integer", { type: "integer" }, [2], [[2.5, "must be integer"]]],
  ["type union", { type: ["string", "null"] }, ["a", null], [[1, "must be string or null"]]],
  ["nullable", { type: "string", nullable: true }, [null], [[1, "must be string"]]],
  ["enum", { enum: ["red", "rosé"] }, ["red"], [["blue", "is not allowed"]]],
  ["const", { const: { a: [1] } }, [{ a: [1] }], [[{ a: [2] }, "is not allowed"]]],
  ["bounds", { type: "number", minimum: 1, maximum: 5 }, [1, 5], [
    [0, "is below minimum"], [6, "is above maximum"],
  ]],
  ["exclusive bounds", { exclusiveMinimum: 1, exclusiveMaximum: 5 }, [2], [
    [1, "is below minimum"], [5, "is above maximum"],
  ]],
  ["multipleOf", { multipleOf: 0.1 }, [0.3], [[0.35, "must be a multiple of 0.1"]]],
  ["multipleOf stays exact on large and small numbers", { multipleOf: 0.01 }, [
    0, -19.99, 1234567.89, 90071992547409.91, 1e21,
  ], [
    [1234567.895, "must be a multiple of 0.01"], [1e-7, "must be a multiple of 0.01"],
  ]],
  ["multipleOf refuses a fraction of a large number", { multipleOf: 1 }, [1000000000], [
    [1000000000.5, "must be a multiple of 1"], [1000000000000000.2, "must be a multiple of 1"],
    [JSON.parse("1e999"), "is above maximum"],
  ]],
  ["length", { type: "string", minLength: 2, maxLength: 3 }, ["ab", "🍷🍷🍷"], [
    ["a", "at least 2 characters"], ["abcd", "at most 3 characters"],
  ]],
  ["pattern", { type: "string", pattern: "^[A-Z]{2}\\d+$" }, ["FR75"], [
    ["75", "does not match the required pattern"],
  ]],
  ["broken pattern fails closed", { type: "string", pattern: "(" }, [], [
    ["anything", "does not match the required pattern"],
  ]],
  ["items", { type: "array", items: { type: "string" }, minItems: 1, maxItems: 2 }, [["a"]], [
    [[], "at least 1 items"], [["a", "b", "c"], "at most 2 items"],
    [["a", 2], '"value[1]" must be string'],
  ]],
  ["uniqueItems", { uniqueItems: true }, [[1, 2]], [[[{ a: 1 }, { a: 1 }], "duplicates"]]],
  ["nested object", {
    type: "object",
    properties: { region: { type: "string" } },
    required: ["region"],
    additionalProperties: false,
  }, [{ region: "Loire" }], [
    [{}, '"value.region" is required'],
    [{ region: 1 }, '"value.region" must be string'],
    [{ region: "Loire", admin: true }, '"value.admin" is not an accepted argument'],
  ]],
  ["patternProperties", {
    type: "object",
    patternProperties: { "^x-": { type: "number" } },
    additionalProperties: false,
  }, [{ "x-a": 1 }], [[{ "x-a": "1" }, "must be number"], [{ y: 1 }, "not an accepted argument"]]],
  ["additionalProperties schema", { type: "object", additionalProperties: { type: "number" } },
    [{ any: 1 }], [[{ any: "1" }, "must be number"]]],
  ["anyOf", { anyOf: [{ type: "string" }, { type: "number" }] }, ["a", 1], [
    [true, "does not match any accepted shape"],
  ]],
  ["oneOf", { oneOf: [{ minimum: 1 }, { maximum: 5 }] }, [0, 9], [[3, "exactly one"]]],
  ["allOf", { allOf: [{ type: "number" }, { minimum: 3 }] }, [3], [[2, "is below minimum"]]],
];

const results = [
  await scenarioSchemaKeywordsAreEnforced(),
  await scenarioPrototypeKeysAreNotTrusted(),
  await scenarioApplicationValidatorRunsAfterTheSchema(),
  await scenarioApplicationValidatorGuardsApprovedActions(),
];

console.log(JSON.stringify({ status: "ok", results }, null, 2));

async function scenarioSchemaKeywordsAreEnforced() {
  for (const [name, schema, accepted, refused] of CASES) {
    const tool = toolWith({ type: "object", properties: { value: schema }, required: ["value"] });
    for (const value of accepted) {
      const message = await refusal(tool, { value });
      assert(message === null, `${name}: ${JSON.stringify(value)} must pass, got "${message}"`);
    }
    for (const [value, expected] of refused) {
      const message = await refusal(tool, { value });
      assert(
        message?.includes(expected),
        `${name}: ${JSON.stringify(value)} must fail with "${expected}", got "${message}"`,
      );
    }
  }
  return "schema-keywords-are-enforced";
}

async function scenarioPrototypeKeysAreNotTrusted() {
  const tool = toolWith({ type: "object", properties: {}, required: ["toString"] });
  assert(
    (await refusal(tool, {}))?.includes("is required"),
    "inherited members must not satisfy a required argument",
  );
  const closed = toolWith({ type: "object", properties: {}, additionalProperties: false });
  assert(
    (await refusal(closed, { constructor: "x" }))?.includes("not an accepted argument"),
    "inherited members must not count as declared arguments",
  );
  return "prototype-keys-are-not-trusted";
}

async function scenarioApplicationValidatorRunsAfterTheSchema() {
  const seen: unknown[] = [];
  const validateArguments: ToolArgumentValidator = ({ tool, args }) => {
    seen.push(args);
    if (args.email === "nobody") throw new Error(`Tool "${tool.name}" needs a real email`);
    return { ...args, email: String(args.email).toLowerCase() };
  };
  const executed: unknown[] = [];
  const tool = toolWith(
    { type: "object", properties: { email: { type: "string" } }, required: ["email"] },
    async (args) => { executed.push(args); return { ok: true }; },
  );
  assert(
    (await refusal(tool, { email: 1 }, validateArguments))?.includes("must be string"),
    "the declared schema must be checked first",
  );
  assert(seen.length === 0, "the application validator must only see schema-valid arguments");
  assert(
    await refusal(tool, { email: "nobody" }, validateArguments) ===
      'Tool "probe" needs a real email',
    "the application validator must be able to refuse a call",
  );
  await refusal(tool, { email: "A@B.FR" }, validateArguments);
  assert(
    JSON.stringify(executed) === JSON.stringify([{ email: "a@b.fr" }]),
    `the tool must receive the normalized arguments, got ${JSON.stringify(executed)}`,
  );
  return "application-validator-runs-after-the-schema";
}

async function scenarioApplicationValidatorGuardsApprovedActions() {
  const pendingActions = createInMemoryPendingActionPort({ idFactory: () => "pending-1" });
  let isOpen = true;
  let executions = 0;
  const engine = new ToolExecutionPolicyEngine({
    pendingActions,
    validateArguments: () => {
      if (!isOpen) throw new Error("slot is gone");
    },
  });
  const tool = toolWith({ type: "object" }, async () => { executions += 1; });
  tool.policy = { sideEffect: "write", executionMode: "confirmation" };
  const context = { sessionId: "session-1" };
  await engine.execute({ tool, args: {}, context });
  await pendingActions.resolve?.({ id: "pending-1", status: "approved" });
  isOpen = false;
  const message = await errorOf(() => {
    return engine.executeApprovedPendingAction({ pendingActionId: "pending-1", tool, context });
  });
  assert(message === "slot is gone", `arguments must be checked again on approval, got "${message}"`);
  assert(executions === 0, "a refused action must not run");
  return "application-validator-guards-approved-actions";
}

function toolWith(
  parameters: Schema,
  execute: VoiceSessionTool["execute"] = async () => ({ ok: true }),
): VoiceSessionTool {
  return {
    type: "function",
    name: "probe",
    description: "Probe.",
    parameters,
    policy: { sideEffect: "read", executionMode: "automatic" },
    execute,
  };
}

function refusal(
  tool: VoiceSessionTool,
  args: Record<string, unknown>,
  validateArguments?: ToolArgumentValidator,
): Promise<string | null> {
  const engine = new ToolExecutionPolicyEngine({ validateArguments });
  return errorOf(() => engine.execute({ tool, args, context: { sessionId: "session-1" } }));
}

async function errorOf(run: () => Promise<unknown>): Promise<string | null> {
  try {
    await run();
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}
