// Public rollout is separate from credentials and a customer's saved connection.
// Remove a provider only after its public access and reporting path are verified.
export const PREVIEW_INTEGRATION_IDS: readonly string[] = [
  "clover",
  "deel",
  "google",
  "lightspeed",
  "meta",
  "moneris",
  "quickbooks",
  "shopify",
  "shopify-pos",
  "stripe",
];

type Provider = {
  id?: string;
  availability: string;
  providerReadiness: null | { credentialsConfigured: boolean; mode: string; environment?: string; liveDataEligible?: boolean; ledgerImportEnabled?: boolean };
};

export type CustomerIntegrationAvailability = {
  comingSoon: boolean;
  canStartConnection: boolean;
  previewAccess: boolean;
};

export function hasConnectionAttention(provider: { status: string; lastErrorCode?: string | null; connections?: readonly { status: string; lastErrorCode?: string | null }[] }) {
  return provider.status === "error" || Boolean(provider.lastErrorCode)
    || Boolean(provider.connections?.some(connection => connection.status === "error" || connection.lastErrorCode));
}

/** Square uses a separate host for test credentials; its mode describes sync, not the host. */
export function squareSourceEnvironment(namespace: string | null | undefined): "production" | "sandbox" | null {
  if (namespace?.startsWith("production:")) return "production";
  if (namespace?.startsWith("sandbox:")) return "sandbox";
  return null;
}

/** New accounts are environment-bound. Legacy namespaces are left intact pending a provenance audit. */
export function squareEnvironmentMatches(namespace: string | null | undefined, environment: string | undefined) {
  const bound = squareSourceEnvironment(namespace);
  return environment === "production" ? bound !== "sandbox" : environment === "sandbox" && bound === "sandbox";
}

/** A sandbox must never publish business metrics, regardless of saved approval flags. */
export function squarePublicationAllowed(namespace: string | null | undefined, environment: string | undefined) {
  return environment === "production" && squareEnvironmentMatches(namespace, environment);
}

/** Presentation only. Existing authorization, consent and reporting guards remain mandatory. */
export function customerIntegrationAvailability(provider: Provider, authorizedPreview = false): CustomerIntegrationAvailability {
  const ready = provider.providerReadiness;
  const configured = ready?.credentialsConfigured === true;
  const built = !["coming_soon", "provider_build_required", "provider_selection_required", "provider_access_required"].includes(provider.availability);
  const publicReady = built && configured && !PREVIEW_INTEGRATION_IDS.includes(provider.id ?? "")
    && ready?.ledgerImportEnabled !== false
    && (provider.id !== "square" || ready?.environment === "production")
    && (provider.id !== "plaid" || (ready?.mode === "production" && ready.liveDataEligible === true));
  return { comingSoon: !publicReady, canStartConnection: built && configured && (publicReady || authorizedPreview), previewAccess: built && !publicReady && authorizedPreview };
}
