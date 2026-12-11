/** Local dev URLs use both browser hostnames. Production keeps an exact origin check. */
export function isAllowedOrigin(
  actual: string | null,
  expected: string,
  development = process.env.NODE_ENV === "development",
) {
  if (actual === expected) return true;
  if (!actual || !development) return false;
  try {
    const source = new URL(actual),
      configured = new URL(expected);
    const loopback = new Set(["localhost", "127.0.0.1", "[::1]"]);
    return (
      source.origin === actual &&
      configured.origin === expected &&
      loopback.has(source.hostname) &&
      loopback.has(configured.hostname) &&
      source.protocol === configured.protocol &&
      source.port === configured.port
    );
  } catch {
    return false;
  }
}
