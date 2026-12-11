import type { BroadcastFeatures } from "./access";

/** Evaluated on the server and passed to the existing authenticated shell. */
export function broadcastFeatures(): BroadcastFeatures {
  return {
    rundown: process.env.FEATURE_RUNDOWN_ENABLED?.trim().toLowerCase() !== "false",
    teleprompter: process.env.FEATURE_TELEPROMPTER_ENABLED?.trim().toLowerCase() !== "false",
  };
}
