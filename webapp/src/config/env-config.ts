/**
 * ============================================================================
 * Quantum Veda - Centralized Environment Configuration Manifest & Validator
 * ============================================================================
 * Architectural Intent:
 * Eliminates ad-hoc, untyped `process.env.*` reads scattered throughout the codebase.
 * Enforces strict boundary isolation between Client-side (`NEXT_PUBLIC_`) and
 * Server-only environment variables.
 *
 * Provides a structured runtime validation routine that flags missing required variables
 * and detects scope leakage early during bootstrap.
 */

export type EnvScope = "public" | "server";

export interface EnvDescriptor {
  readonly key: string;
  readonly scope: EnvScope;
  readonly required: boolean;
  readonly description: string;
  readonly defaultValue?: string;
  readonly validator?: (value: string | undefined) => boolean;
}

/**
 * Master manifest describing all recognized environment variables,
 * their required execution scopes, and validation criteria.
 */
export const ENV_MANIFEST: Record<string, EnvDescriptor> = Object.freeze({
  // --- Client Public Scope ---
  NEXT_PUBLIC_API_URL: {
    key: "NEXT_PUBLIC_API_URL",
    scope: "public",
    required: false,
    defaultValue: "https://api.quzar.in",
    description: "Backend REST/WebSocket API endpoint",
    validator: (v) => !v || v.startsWith("http://") || v.startsWith("https://"),
  },
  NEXT_PUBLIC_FIREBASE_API_KEY: {
    key: "NEXT_PUBLIC_FIREBASE_API_KEY",
    scope: "public",
    required: true,
    description: "Firebase Web Client API Key",
  },
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: {
    key: "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
    scope: "public",
    required: true,
    description: "Firebase Web Auth Domain",
  },
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: {
    key: "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
    scope: "public",
    required: true,
    description: "Firebase Project Identifier",
  },
  NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: {
    key: "NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET",
    scope: "public",
    required: false,
    description: "Firebase Cloud Storage bucket identifier",
  },
  NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: {
    key: "NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID",
    scope: "public",
    required: false,
    description: "Firebase Cloud Messaging sender ID",
  },
  NEXT_PUBLIC_FIREBASE_APP_ID: {
    key: "NEXT_PUBLIC_FIREBASE_APP_ID",
    scope: "public",
    required: true,
    description: "Firebase Web Client Application ID",
  },
  NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID: {
    key: "NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID",
    scope: "public",
    required: false,
    description: "Google Analytics 4 measurement ID associated with Firebase",
  },
  NEXT_PUBLIC_RAZORPAY_KEY_ID: {
    key: "NEXT_PUBLIC_RAZORPAY_KEY_ID",
    scope: "public",
    required: false,
    description: "Razorpay Public Key ID (optional; dormant strategy active)",
  },
  NEXT_PUBLIC_SITE_URL: {
    key: "NEXT_PUBLIC_SITE_URL",
    scope: "public",
    required: false,
    defaultValue: "https://thequantumveda.com",
    description: "Canonical site base URL for metadata and OpenGraph generation",
  },

  // --- Server Only Scope ---
  RAZORPAY_KEY_SECRET: {
    key: "RAZORPAY_KEY_SECRET",
    scope: "server",
    required: false,
    description: "Razorpay Secret Key for HMAC signature verification",
  },
  ADMIN_API_SECRET_KEY: {
    key: "ADMIN_API_SECRET_KEY",
    scope: "server",
    required: false,
    description: "Protected administrative access key for admin API proxying",
  },
  NODE_ENV: {
    key: "NODE_ENV",
    scope: "public",
    required: false,
    defaultValue: "development",
    description: "Node execution environment (development | production | test)",
  },
});

export interface EnvErrorItem {
  readonly key: string;
  readonly scope: EnvScope;
  readonly reason: string;
}

export interface EnvValidationReport {
  readonly isValid: boolean;
  readonly missingRequired: ReadonlyArray<EnvErrorItem>;
  readonly scopeViolations: ReadonlyArray<EnvErrorItem>;
  readonly formatErrors: ReadonlyArray<EnvErrorItem>;
  readonly timestamp: string;
}

/**
 * Validates environment runtime conformance according to the ENV_MANIFEST.
 */
export function validateEnvironment(options?: {
  manifest?: Record<string, EnvDescriptor>;
  throwOnError?: boolean;
}): EnvValidationReport {
  const manifest = options?.manifest || ENV_MANIFEST;
  const isClient = typeof window !== "undefined";

  const missingRequired: EnvErrorItem[] = [];
  const scopeViolations: EnvErrorItem[] = [];
  const formatErrors: EnvErrorItem[] = [];

  for (const descriptor of Object.values(manifest)) {
    const rawVal = process.env[descriptor.key];
    const effectiveVal = rawVal || descriptor.defaultValue;

    // Check scope boundary violation: Client bundle accessing server-only variable
    if (isClient && descriptor.scope === "server") {
      if (rawVal !== undefined && rawVal !== "") {
        scopeViolations.push({
          key: descriptor.key,
          scope: descriptor.scope,
          reason: `Security violation: Server-scoped key "${descriptor.key}" is exposed in client bundle runtime.`,
        });
      }
      continue;
    }

    // Check required presence
    if (descriptor.required && (!effectiveVal || effectiveVal.trim() === "")) {
      missingRequired.push({
        key: descriptor.key,
        scope: descriptor.scope,
        reason: `Missing required environment variable: "${descriptor.key}" (${descriptor.description}).`,
      });
    }

    // Check format validator if provided
    if (effectiveVal && descriptor.validator) {
      if (!descriptor.validator(effectiveVal)) {
        formatErrors.push({
          key: descriptor.key,
          scope: descriptor.scope,
          reason: `Value for "${descriptor.key}" failed validation constraints.`,
        });
      }
    }
  }

  const isValid =
    missingRequired.length === 0 &&
    scopeViolations.length === 0 &&
    formatErrors.length === 0;

  const report: EnvValidationReport = Object.freeze({
    isValid,
    missingRequired: Object.freeze(missingRequired),
    scopeViolations: Object.freeze(scopeViolations),
    formatErrors: Object.freeze(formatErrors),
    timestamp: new Date().toISOString(),
  });

  if (!isValid && options?.throwOnError) {
    const summary = [
      ...missingRequired.map((e) => `[MISSING] ${e.reason}`),
      ...scopeViolations.map((e) => `[SECURITY] ${e.reason}`),
      ...formatErrors.map((e) => `[FORMAT] ${e.reason}`),
    ].join("\n");
    throw new Error(`[EnvConfig] Environment validation failed:\n${summary}`);
  }

  return report;
}

export interface AppEnvConfig {
  readonly isServer: boolean;
  readonly isClient: boolean;
  readonly isProduction: boolean;
  readonly isDevelopment: boolean;
  readonly nodeEnv: string;
  readonly public: {
    readonly apiUrl: string;
    readonly siteUrl: string;
    readonly razorpayKeyId?: string;
    readonly firebase: {
      readonly apiKey?: string;
      readonly authDomain?: string;
      readonly projectId?: string;
      readonly storageBucket?: string;
      readonly messagingSenderId?: string;
      readonly appId?: string;
      readonly measurementId?: string;
    };
  };
  readonly server: {
    readonly razorpayKeySecret?: string;
    readonly adminSecretKey?: string;
  };
  readonly validate: (options?: { throwOnError?: boolean }) => EnvValidationReport;
  readonly get: (key: string) => string | undefined;
}

function resolveRawValue(key: string): string | undefined {
  const descriptor = ENV_MANIFEST[key];
  const envVal = process.env[key];
  if (envVal !== undefined && envVal !== "") {
    return envVal;
  }
  return descriptor?.defaultValue;
}

const isClient = typeof window !== "undefined";
const isServer = !isClient;
const nodeEnv = process.env.NODE_ENV || "development";

/**
 * Centralized typed singleton for environment configuration.
 */
export const envConfig: AppEnvConfig = Object.freeze({
  isServer,
  isClient,
  isProduction: nodeEnv === "production",
  isDevelopment: nodeEnv !== "production",
  nodeEnv,

  public: Object.freeze({
    apiUrl: resolveRawValue("NEXT_PUBLIC_API_URL") || "https://api.quzar.in",
    siteUrl: resolveRawValue("NEXT_PUBLIC_SITE_URL") || "https://thequantumveda.com",
    razorpayKeyId: resolveRawValue("NEXT_PUBLIC_RAZORPAY_KEY_ID"),
    firebase: Object.freeze({
      apiKey: resolveRawValue("NEXT_PUBLIC_FIREBASE_API_KEY"),
      authDomain: resolveRawValue("NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN"),
      projectId: resolveRawValue("NEXT_PUBLIC_FIREBASE_PROJECT_ID"),
      storageBucket: resolveRawValue("NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET"),
      messagingSenderId: resolveRawValue("NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID"),
      appId: resolveRawValue("NEXT_PUBLIC_FIREBASE_APP_ID"),
      measurementId: resolveRawValue("NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID"),
    }),
  }),

  server: Object.freeze({
    get razorpayKeySecret(): string | undefined {
      if (typeof window !== "undefined") {
        console.warn(
          "[EnvConfig] Security violation: Attempted to access server secret `razorpayKeySecret` in browser context."
        );
        return undefined;
      }
      return resolveRawValue("RAZORPAY_KEY_SECRET");
    },
    get adminSecretKey(): string | undefined {
      if (typeof window !== "undefined") {
        console.warn(
          "[EnvConfig] Security violation: Attempted to access server secret `adminSecretKey` in browser context."
        );
        return undefined;
      }
      return resolveRawValue("ADMIN_API_SECRET_KEY");
    },
  }),

  validate(options?: { manifest?: Record<string, EnvDescriptor>; throwOnError?: boolean }) {
    return validateEnvironment(options);
  },

  get(key: string): string | undefined {
    return resolveRawValue(key);
  },
});
