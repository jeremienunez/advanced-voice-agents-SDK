import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchOnboardingState,
  runInfraAction,
  saveOnboardingEnv,
} from "../api/onboardingApi.js";
import type {
  InfraAction,
  InfraActionResult,
  OnboardingState,
} from "../domain/onboarding/types.js";

export function useSetup(
  apiBase: string,
  initialValues: (state: OnboardingState) => Record<string, string>,
) {
  const [state, setState] = useState<OnboardingState | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<InfraAction | "save" | "refresh" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [infraResult, setInfraResult] = useState<InfraActionResult | null>(null);
  const runningRef = useRef(false);

  const hydrate = useCallback((next: OnboardingState) => {
    setState(next);
    setValues(initialValues(next));
  }, [initialValues]);

  const refresh = useCallback(async (signal?: AbortSignal) => {
    setBusy((current) => current ?? "refresh");
    setError(null);
    try {
      hydrate(await fetchOnboardingState(apiBase, signal));
    } catch (reason) {
      if (!signal?.aborted) setError(messageFrom(reason));
    } finally {
      if (!signal?.aborted) {
        setBusy((current) => current === "refresh" ? null : current);
      }
    }
  }, [apiBase, hydrate]);

  useEffect(() => {
    const controller = new AbortController();
    void refresh(controller.signal);
    return () => controller.abort();
  }, [refresh]);

  async function save(payload: Record<string, string>) {
    setBusy("save");
    setError(null);
    setNotice(null);
    try {
      hydrate(await saveOnboardingEnv(apiBase, payload));
      setNotice("Saved in .env.local. Restart the studio to use the new values.");
    } catch (reason) {
      setError(messageFrom(reason));
    } finally {
      setBusy(null);
    }
  }

  async function runInfra(action: InfraAction) {
    if (runningRef.current || busy) return;
    runningRef.current = true;
    setBusy(action);
    setError(null);
    setNotice(null);
    try {
      const { infra } = await runInfraAction(apiBase, action, {
        driver: values.BUILDER_INFRA_APPLY_DRIVER ?? "dev-local",
        target: values.BUILDER_INFRA_COMPUTE_TARGET ?? "local",
        draftId: "onboarding",
      });
      setInfraResult(infra);
      if (action === "apply" || action === "destroy") await refresh();
    } catch (reason) {
      setError(messageFrom(reason));
    } finally {
      runningRef.current = false;
      setBusy(null);
    }
  }

  return {
    busy,
    error,
    infraResult,
    notice,
    refresh,
    runInfra,
    save,
    setValues,
    state,
    values,
  };
}

export type SetupState = ReturnType<typeof useSetup>;

function messageFrom(reason: unknown): string {
  return reason instanceof Error ? reason.message : "The setup request failed.";
}
