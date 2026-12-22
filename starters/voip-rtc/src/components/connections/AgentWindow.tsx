import { useEffect, useRef, useState, type ReactNode } from "react";
import "./styles/AgentWindow.css";

/** The agent, alone in the largest round window its place allows. Sized here
    and not with a size container, which would be a stacking context and put
    the window under the shared hologram canvas. */
export function AgentWindow({ children }: { children: ReactNode }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(0);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    const observer = new ResizeObserver(() => {
      setSize(Math.floor(Math.min(host.clientWidth, host.clientHeight)));
    });
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="agentWindow" ref={hostRef}>
      <div className="agentWindowPane" style={{ height: size, width: size }}>
        {children}
        {/* the shared hologram canvas is square: hide what leaves the round window */}
        <svg aria-hidden="true" className="agentWindowMat" viewBox="0 0 200 200">
          <path d="M-2 -2h204v204h-204zM2 100a98 98 0 1 0 196 0a98 98 0 1 0 -196 0z" fillRule="evenodd" />
          <circle cx="100" cy="100" r="98" />
        </svg>
      </div>
    </div>
  );
}
