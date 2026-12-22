import { useEffect, useRef } from "react";
import { createDeckBackdrop } from "./deck-backdrop.js";
import { getSceneEngine } from "./scene-engine.js";
import "./styles/SceneLayer.css";

/** Mounts the two persistent canvases once inside the studio shell. The
    stage canvas follows every hologram placeholder; the backdrop only
    lights the call screen, so reading screens stay plain and cheap. */
export function SceneLayer({ mode }: { mode: string }) {
  const backdropRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const onAir = mode === "rtc";

  useEffect(() => {
    const backdropHost = backdropRef.current;
    const stageHost = stageRef.current;
    if (!backdropHost || !stageHost) return undefined;
    const engine = getSceneEngine();
    if (!engine.available) return undefined;
    return engine.attach(backdropHost, stageHost);
  }, []);

  useEffect(() => {
    const engine = getSceneEngine();
    if (!engine.available || !onAir) return undefined;
    engine.setBackdrop(createDeckBackdrop());
    return () => engine.setBackdrop(null);
  }, [onAir]);

  useEffect(() => {
    getSceneEngine().setDeckMode(mode);
  }, [mode]);

  return (
    <>
      <div
        aria-hidden="true"
        className={onAir ? "sceneBackdropLayer on" : "sceneBackdropLayer"}
        ref={backdropRef}
      />
      <div aria-hidden="true" className="sceneStageLayer" ref={stageRef} />
    </>
  );
}
