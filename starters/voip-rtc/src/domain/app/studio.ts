import type { AppMode } from "./mode.js";

export interface StudioNavItem {
  mode: AppMode;
  label: string;
  description: string;
}

export const studioNavItems: StudioNavItem[] = [
  {
    mode: "agents",
    label: "Agents",
    description: "Every agent and draft, ready to call or resume",
  },
  {
    mode: "builder",
    label: "Builder",
    description: "Create an agent step by step",
  },
  {
    mode: "rtc",
    label: "Call",
    description: "Talk to the loaded agent",
  },
  {
    mode: "environment",
    label: "Setup",
    description: "Keys, local tools and infrastructure",
  },
];
