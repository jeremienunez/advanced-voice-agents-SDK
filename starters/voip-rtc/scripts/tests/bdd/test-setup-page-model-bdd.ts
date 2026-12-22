import {
  missingTools,
  profileFor,
  profileValues,
} from "../../../src/features/onboarding/infra-profile.js";
import {
  initialValues,
  valuesToSave,
} from "../../../src/features/onboarding/setup-view-model.js";
import { demoSetup } from "../../../src/demo/demo-config.js";

const results = [
  scenarioStoredSecretsAreNeitherShownNorErased(),
  scenarioProfilesRoundTrip(),
  scenarioDriversNameTheToolsTheyMiss(),
];

console.log(JSON.stringify({ status: "ok", results }, null, 2));

function scenarioStoredSecretsAreNeitherShownNorErased(): string {
  const values = initialValues(demoSetup);
  assert(values.GEMINI_API_KEY === "", "a stored secret must never reach the form");
  assert(values.GEMINI_REALTIME_VOICE === "Puck", "a plain value must be editable");

  const untouched = valuesToSave(demoSetup, values);
  assert(!("GEMINI_API_KEY" in untouched), "saving must not erase a stored secret");
  assert(untouched.GEMINI_REALTIME_VOICE === "Puck", "plain values must be sent");

  const edited = valuesToSave(demoSetup, { ...values, VOYAGE_API_KEY: "typed" });
  assert(edited.VOYAGE_API_KEY === "typed", "a typed secret must be sent");
  return "stored-secrets-are-neither-shown-nor-erased";
}

function scenarioProfilesRoundTrip(): string {
  assert(profileFor({}) === "dev", "nothing set means this machine");
  assert(profileFor(profileValues("dev")) === "dev", "dev must round-trip");
  assert(profileFor(profileValues("user")) === "user", "the sandbox must round-trip");
  assert(
    profileFor({ BUILDER_INFRA_APPLY_DRIVER: "kubectl" }) === "custom",
    "any other driver is custom",
  );
  return "profiles-round-trip";
}

function scenarioDriversNameTheToolsTheyMiss(): string {
  const { dependencies } = demoSetup;
  assert(missingTools("dev-local", dependencies).length === 0, "local plans need nothing");
  assert(
    missingTools("k3s-docker", dependencies).map((item) => item.id).join() ===
      "docker-daemon,kubectl-cli",
    "the sandbox must name what is not running",
  );
  return "drivers-name-the-tools-they-miss";
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    console.error(JSON.stringify({ status: "error", error: message }, null, 2));
    process.exit(1);
  }
}
