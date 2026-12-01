import type { CodegenConfig } from "@graphql-codegen/cli";

// The backend's SDL strings, with no resolvers or side effects. Introspection is off outside
// development, so the schema is read from source instead of a running server. The output in
// src/lib/graphql/generated is committed: the frontend build never needs the backend source.
// Run `yarn codegen` after any backend schema change.
import { typeDefs } from "../backend/src/graphql/typeDefs.js";

const config: CodegenConfig = {
  // Passed as SDL text: a GraphQLSchema object would come from a second copy of `graphql` loaded
  // by the config loader, which codegen does not recognise as a schema.
  schema: typeDefs.join("\n"),
  documents: ["src/**/*.{ts,tsx}", "!src/lib/graphql/generated/**"],
  generates: {
    "src/lib/graphql/generated/": {
      preset: "client",
      presetConfig: {
        fragmentMasking: false,
      },
      config: {
        // Operations are sent as plain strings by our fetch client, so no graphql runtime ships.
        documentMode: "string",
        enumType: "string-literal",
        useTypeImports: true,
        strictScalars: true,
        scalars: {
          // ISO 8601 UTC timestamp, such as 2026-11-01T09:30:00.000Z.
          DateTime: "string",
          // Calendar date as YYYY-MM-DD.
          Date: "string",
          JSON: "unknown",
        },
      },
    },
  },
};

export default config;
