import type { TypedDocumentString } from "@/lib/graphql/generated/graphql";

// Inlined at build time by Next.js; must be referenced literally.
const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL;

const REQUEST_TIMEOUT_MS = 15_000;

/** The error codes the API sends (apps/backend/src/lib/errors.js), plus the client's own. */
export type GraphQLErrorCode =
  | "BAD_USER_INPUT"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "TOO_MANY_REQUESTS"
  | "INTERNAL_SERVER_ERROR"
  | "NETWORK_ERROR"
  | "NOT_CONFIGURED"
  | (string & {});

export type FieldError = { path: string; message: string };

/** A failed request: the first GraphQL error, or a network or configuration failure. */
export class GraphQLRequestError extends Error {
  readonly code: GraphQLErrorCode;
  /** Validation errors for BAD_USER_INPUT, keyed by dot-joined input path ("input.email"). */
  readonly fieldErrors: readonly FieldError[];
  /** Seconds until the rate limit allows another request, for TOO_MANY_REQUESTS. */
  readonly retryAfterSeconds: number | null;

  constructor(
    message: string,
    code: GraphQLErrorCode,
    { fieldErrors = [], retryAfterSeconds = null }: { fieldErrors?: readonly FieldError[]; retryAfterSeconds?: number | null } = {},
  ) {
    super(message);
    this.name = "GraphQLRequestError";
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

type GraphQLResponseError = {
  message?: unknown;
  extensions?: { code?: unknown; fieldErrors?: unknown; retryAfterSeconds?: unknown };
};

type GraphQLResponse<TResult> = {
  data?: TResult | null;
  errors?: GraphQLResponseError[];
};

type VariablesArgs<TVariables> = TVariables extends Record<string, never> ? [] : [variables: TVariables];

/**
 * Sends one typed operation to the API and returns its data, or throws GraphQLRequestError.
 * Operations come from the generated `graphql()` function, so results and variables are typed.
 * No cookies are sent: the API authenticates with bearer tokens only.
 */
export async function execute<TResult, TVariables>(
  document: TypedDocumentString<TResult, TVariables>,
  ...[variables]: VariablesArgs<TVariables>
): Promise<TResult> {
  if (!GRAPHQL_URL) {
    throw new GraphQLRequestError("The API address is not configured.", "NOT_CONFIGURED");
  }

  let response: Response;
  try {
    response = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/graphql-response+json, application/json" },
      body: JSON.stringify({ query: document.toString(), variables }),
      credentials: "omit",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw new GraphQLRequestError("The request could not reach the server.", "NETWORK_ERROR");
  }

  let body: GraphQLResponse<TResult>;
  try {
    body = (await response.json()) as GraphQLResponse<TResult>;
  } catch {
    throw new GraphQLRequestError("The server sent an unreadable response.", "INTERNAL_SERVER_ERROR");
  }

  const [first] = body.errors ?? [];
  if (first) {
    throw toRequestError(first, response);
  }

  if (!response.ok || body.data == null) {
    throw new GraphQLRequestError("The request failed.", "INTERNAL_SERVER_ERROR");
  }

  return body.data;
}

function toRequestError(error: GraphQLResponseError, response: Response): GraphQLRequestError {
  const extensions = error.extensions ?? {};
  const code = typeof extensions.code === "string" ? extensions.code : "INTERNAL_SERVER_ERROR";
  const message = typeof error.message === "string" ? error.message : "The request failed.";

  return new GraphQLRequestError(message, code, {
    fieldErrors: parseFieldErrors(extensions.fieldErrors),
    retryAfterSeconds: parseRetryAfter(extensions.retryAfterSeconds, response),
  });
}

function parseFieldErrors(value: unknown): FieldError[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry: unknown) => {
    if (typeof entry !== "object" || entry === null) return [];
    const { path, message } = entry as { path?: unknown; message?: unknown };
    return typeof path === "string" && typeof message === "string" ? [{ path, message }] : [];
  });
}

function parseRetryAfter(value: unknown, response: Response): number | null {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return Math.ceil(value);
  }
  const header = Number(response.headers.get("Retry-After"));
  return Number.isFinite(header) && header > 0 ? Math.ceil(header) : null;
}
