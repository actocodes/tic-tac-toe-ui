import boundaries from "eslint-plugin-boundaries";
import tseslint from "typescript-eslint";

export default tseslint.config(
  ...tseslint.configs.recommended,
  {
    files: ["src/**/*.{ts,tsx}"],
    plugins: { boundaries },
    settings: {
      "boundaries/elements": [
        { type: "app", pattern: "src/app" },
        { type: "feature", pattern: "src/features/*", capture: ["feature"] },
        { type: "shared", pattern: "src/shared" },
      ],
      "boundaries/files": [
        { pattern: "src/features/*/index.ts", category: "feature-public" },
        { pattern: "src/features/*/components/**", category: "feature-components" },
        { pattern: "src/features/*/hooks/**", category: "feature-hooks" },
        { pattern: "src/features/*/services/**", category: "feature-services" },
        { pattern: "src/features/*/api/**", category: "feature-api" },
        { pattern: "src/features/*/schemas/**", category: "feature-schemas" },
        { pattern: "src/features/*/types/**", category: "feature-types" },
        { pattern: "src/features/*/constants/**", category: "feature-constants" },
        {
          pattern: "src/shared/lib/http-client.{js,jsx,ts,tsx}",
          category: "shared-http-client",
        },
        { pattern: "src/shared/lib/http-client/**", category: "shared-http-client" },
      ],
      "boundaries/elements-single-match": true,
      "import/resolver": {
        typescript: { project: "./tsconfig.json" },
      },
    },
    rules: {
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          checkInternals: true,
          policies: [
            {
              from: { element: { type: "app" } },
              allow: {
                to: [
                  { element: { type: "app" } },
                  { element: { type: "shared" } },
                  { element: { type: "feature" }, file: { categories: "feature-public" } },
                ],
              },
            },
            {
              from: { element: { type: "feature" }, file: { categories: "feature-components" } },
              allow: {
                to: [
                  { element: { type: "shared" } },
                  {
                    element: {
                      type: "feature",
                      captured: { feature: '{{ from.element.captured.feature }}' },
                    },
                    file: {
                      categories: [
                        "feature-components",
                        "feature-hooks",
                        "feature-schemas",
                        "feature-types",
                        "feature-constants",
                      ],
                    },
                  },
                  { element: { type: "feature" }, file: { categories: "feature-public" } },
                ],
              },
            },
            {
              from: { element: { type: "feature" }, file: { categories: "feature-hooks" } },
              allow: {
                to: [
                  { element: { type: "shared" } },
                  {
                    element: {
                      type: "feature",
                      captured: { feature: '{{ from.element.captured.feature }}' },
                    },
                    file: {
                      categories: [
                        "feature-hooks",
                        "feature-services",
                        "feature-schemas",
                        "feature-types",
                        "feature-constants",
                      ],
                    },
                  },
                  { element: { type: "feature" }, file: { categories: "feature-public" } },
                ],
              },
            },
            {
              from: { element: { type: "feature" }, file: { categories: "feature-services" } },
              allow: {
                to: [
                  { element: { type: "shared" } },
                  {
                    element: {
                      type: "feature",
                      captured: { feature: '{{ from.element.captured.feature }}' },
                    },
                    file: {
                      categories: [
                        "feature-services",
                        "feature-api",
                        "feature-schemas",
                        "feature-types",
                        "feature-constants",
                      ],
                    },
                  },
                  { element: { type: "feature" }, file: { categories: "feature-public" } },
                ],
              },
            },
            {
              from: { element: { type: "feature" }, file: { categories: "feature-api" } },
              allow: {
                to: [
                  { element: { type: "shared" } },
                  {
                    element: {
                      type: "feature",
                      captured: { feature: '{{ from.element.captured.feature }}' },
                    },
                    file: {
                      categories: [
                        "feature-api",
                        "feature-schemas",
                        "feature-types",
                        "feature-constants",
                      ],
                    },
                  },
                  { element: { type: "feature" }, file: { categories: "feature-public" } },
                ],
              },
            },
            {
              from: { element: { type: "feature" }, file: { categories: "feature-public" } },
              allow: {
                to: {
                  element: {
                    type: "feature",
                    captured: { feature: '{{ from.element.captured.feature }}' },
                  },
                  file: {
                    categories: [
                      "feature-components",
                      "feature-hooks",
                      "feature-services",
                      "feature-api",
                      "feature-schemas",
                      "feature-types",
                      "feature-constants",
                    ],
                  },
                },
              },
            },
            {
              from: { element: { type: "shared" } },
              allow: { to: { element: { type: "shared" } } },
            },
            {
              disallow: {
                to: {
                  element: { type: "shared" },
                  file: { categories: "shared-http-client" },
                },
              },
            },
            {
              from: { element: { type: "feature" }, file: { categories: "feature-api" } },
              allow: {
                to: {
                  element: { type: "shared" },
                  file: { categories: "shared-http-client" },
                },
              },
            },
          ],
        },
      ],
      "no-restricted-globals": [
        "error",
        { name: "fetch", message: "Put backend HTTP calls in a feature api/ module." },
      ],
      "no-restricted-properties": [
        "error",
        ...["globalThis", "window", "self"].map((object) => ({
          object,
          property: "fetch",
          message: "Put backend HTTP calls in a feature api/ module.",
        })),
      ],
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "axios", message: "Use the shared HTTP client from feature api/ modules." },
            { name: "retry-axios", message: "Configure retries in the shared HTTP client." },
          ],
          patterns: [
            {
              group: ["@/shared/lib/http-client", "@/shared/lib/http-client/**"],
              message: "Only feature api/ modules may use the shared HTTP client.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/features/*/api/**/*.ts"],
    rules: {
      "no-restricted-globals": "off",
      "no-restricted-properties": "off",
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "axios", message: "Use the shared HTTP client." },
            { name: "retry-axios", message: "Configure retries in the shared HTTP client." },
          ],
        },
      ],
    },
  },
  {
    files: ["src/shared/lib/http-client.ts"],
    rules: { "no-restricted-imports": "off" },
  },
);
