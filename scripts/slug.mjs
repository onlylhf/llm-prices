// URL slugs for aimodels.apphelp.net.
// The zone WAF ("封禁敏感路径扫描") blocks any path containing the fragments below,
// or a path segment starting with the prefixes below. Every public path must pass
// isWafSafePath() before it is prerendered.

export const WAF_BLOCKED_FRAGMENTS = [
  "openai",
  "config",
  "secret",
  "readme",
  "constant",
  "deploy",
  "credential",
  "environment",
  "graphql",
  "api-key",
  "actuator",
  "ignition",
  "livewire",
  "elmah",
  "serverless",
  "langflow",
  "phpinfo",
  "phpunit",
  "netrc",
  "wgetrc",
  "appsettings",
  "telescope",
  "node_modules",
  "dockerfile",
  "helm-values",
  "jenkinsfile",
  "backup",
  "wordpress",
  "_history",
  "log-txt",
];

export const WAF_BLOCKED_SEGMENT_PREFIXES = [
  "bc",
  "bk",
  "wp",
  "id_",
  "debug",
  "admin",
  "settings",
  "vendor",
  "storage",
  "session",
  "old",
];

export function isWafSafeSlug(slug) {
  return (
    !WAF_BLOCKED_FRAGMENTS.some((f) => slug.includes(f)) &&
    !WAF_BLOCKED_SEGMENT_PREFIXES.some((p) => slug.startsWith(p))
  );
}

/** Whole pathname, including locale. Also rejects a ".json" extension anywhere. */
export function isWafSafePath(pathname) {
  const path = String(pathname).toLowerCase();
  if (path.includes(".json")) return false;
  if (WAF_BLOCKED_FRAGMENTS.some((f) => path.includes(f))) return false;
  const segments = path.split("/").filter(Boolean);
  return segments.every((segment) => isWafSafeSlug(segment));
}

export function toSlug(id) {
  // OpenAI models are known by their model name alone (gpt-4o, o3); "openai" itself is blocked.
  let slug = id
    .toLowerCase()
    .replace(/^openai\//, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  for (const f of WAF_BLOCKED_FRAGMENTS) {
    if (slug.includes(f)) slug = slug.split(f).join(`${f.slice(0, 2)}-${f.slice(2)}`);
  }
  if (WAF_BLOCKED_SEGMENT_PREFIXES.some((p) => slug.startsWith(p))) slug = `m-${slug}`;
  return slug;
}

/**
 * Public provider path segment. OpenAI cannot be "openai" (WAF). "gpt" matches
 * how toSlug() already publishes that provider's models (/models/gpt-4o).
 */
export function providerSlug(provider) {
  if (provider === "openai") return "gpt";
  const slug = toSlug(String(provider));
  return isWafSafeSlug(slug) ? slug : `p-${slug}`;
}
