import { Button } from "../../../components/ui/Button.js";
import { TextareaField } from "../../../components/ui/TextareaField.js";
import { TextField } from "../../../components/ui/TextField.js";
import type { BuilderState } from "../../../hooks/useBuilderLab.js";
import { BuilderModels } from "./BuilderModels.js";

export function IdentityIntentPanel({ builder }: { builder: BuilderState }) {
  const { busy, canAnalyze, form, updateField } = builder;
  return (
    <form
      className="builderForm"
      onSubmit={(event) => {
        event.preventDefault();
        void builder.analyzeIntent();
      }}
    >
      <TextField
        label="Agent name"
        name="publicAgentName"
        onValueChange={(value) => updateField("publicAgentName", value)}
        placeholder="Wine Route Concierge"
        required
        value={form.publicAgentName}
      />
      <TextareaField
        hint="Say it as you would brief a new colleague."
        label="What should it do?"
        name="intent"
        onValueChange={(value) => updateField("intent", value)}
        placeholder="Help callers plan a day on the wine routes: ask what they like, suggest two or three estates, and check opening hours."
        required
        rows={4}
        value={form.intent}
      />
      <div className="fieldGrid wide">
        <TextareaField
          hint="One rule per line."
          label="Always"
          name="mustDo"
          onValueChange={(value) => updateField("mustDo", value)}
          placeholder={"Answer in short sentences\nSay which source an answer comes from"}
          value={form.mustDo}
        />
        <TextareaField
          hint="One rule per line."
          label="Never"
          name="mustNotDo"
          onValueChange={(value) => updateField("mustNotDo", value)}
          placeholder={"Invent a price or an estate\nBook without the caller's yes"}
          value={form.mustNotDo}
        />
      </div>
      <div className="fieldGrid wide">
        <TextField
          autoComplete="given-name"
          label="Your first name"
          name="builderFirstName"
          onValueChange={(value) => updateField("builderFirstName", value)}
          required
          value={form.builderFirstName}
        />
        <TextField
          autoComplete="family-name"
          label="Your last name"
          name="builderLastName"
          onValueChange={(value) => updateField("builderLastName", value)}
          required
          value={form.builderLastName}
        />
      </div>
      <BuilderModels
        config={builder.config}
        onSelectionChange={builder.updateBuilderSystemSelection}
        value={builder.builderSystem}
      />
      <div className="panelActions">
        <Button
          disabled={!canAnalyze || Boolean(busy)}
          type="submit"
          variant={builder.draft ? "default" : "primary"}
        >
          {busy === "prompt"
            ? "Drafting…"
            : builder.draft ? "Draft the behavior again" : "Draft the behavior"}
        </Button>
      </div>
    </form>
  );
}
