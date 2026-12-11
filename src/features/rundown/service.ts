import { assert } from "@/lib/errors";
import type { User } from "@/types/domain";
import { broadcastCapabilities, type BroadcastAccess, type BroadcastModule } from "./access";
import { broadcastFeatures } from "./config";

export function getBroadcastAccess(user: User, module: BroadcastModule): BroadcastAccess {
  const capabilities = broadcastCapabilities(user);
  assert(
    capabilities[`${module}.view`],
    403,
    "CAPABILITY_REQUIRED",
    "Esta área é destinada aos integrantes da equipe jornalística. Entre com uma conta editorial.",
  );
  assert(
    broadcastFeatures()[module],
    404,
    "FEATURE_DISABLED",
    "Esta área está desativada neste ambiente.",
  );
  return {
    module,
    availability: module === "rundown" ? "edition_list" : "navigation_only",
    capabilities,
  };
}
