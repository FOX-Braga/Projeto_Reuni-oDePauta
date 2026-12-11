import type { Role, User } from "@/types/domain";

/** Every currently supported newsroom role can read broadcast modules. */
export const newsroomRoles: Role[] = [
  "reporter",
  "producer",
  "editor",
  "chief",
  "freelancer",
  "media",
  "social",
  "legal",
];
export type BroadcastModule = "rundown" | "teleprompter";
export type BroadcastFeatures = Record<BroadcastModule, boolean>;
export interface BroadcastAccess {
  module: BroadcastModule;
  availability: "navigation_only" | "edition_list";
  capabilities: {
    "rundown.view": boolean;
    "rundown.create": boolean;
    "teleprompter.view": boolean;
  };
}
export function broadcastCapabilities(user: Pick<User, "role" | "active">) {
  const member = user.active === 1 && newsroomRoles.includes(user.role);
  return {
    "rundown.view": member,
    "rundown.create": member && ["chief", "editor", "producer"].includes(user.role),
    "teleprompter.view": member,
  };
}
