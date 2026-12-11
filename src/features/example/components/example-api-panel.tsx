"use client";

import {
  AsyncBoundary,
  Button,
  Text,
} from "@actocodes/next-components";
import { useExample } from "@/features/example/hooks/use-example";
import { useExampleUiStore } from "@/features/example/hooks/use-example-ui-store";

/** Presents an example backend response and client-only display preference. */
export function ExampleApiPanel() {
  const { data: example, isPending, isError, isFetching, refetch } = useExample();
  const isIdVisible = useExampleUiStore((state) => state.isIdVisible);
  const toggleIdVisibility = useExampleUiStore((state) => state.toggleIdVisibility);

  return (
    <section
      className="mb-10 rounded-xl border border-border-subtle bg-surface-elevated p-5"
      aria-labelledby="example-api-title"
    >
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Text as="h2" variant="h2" id="example-api-title">
            Example backend connection
          </Text>
          <Text variant="body" tone="secondary" className="mt-1">
            Load sample data from the public JSONPlaceholder API.
          </Text>
        </div>
        <Button
          className="rounded-full"
          type="button"
          disabled={isFetching}
          onClick={() => void refetch()}
        >
          {isFetching ? "Loading..." : "Reload example data"}
        </Button>
      </div>
      <div className="mt-4">
        <AsyncBoundary
          isLoading={isPending}
          isError={isError}
          isEmpty={false}
          error="Could not load example data. Check your connection and try again."
          onRetry={() => void refetch()}
          skeleton={<Text as="p" variant="body" role="status">Loading example data...</Text>}
        >
          {example && (
            <div>
              <Text variant="body">{example.title}</Text>
              <Text variant="body" tone="secondary" className="mt-1">
                Status: {example.isComplete ? "complete" : "incomplete"}
              </Text>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="mt-2 underline"
                aria-expanded={isIdVisible}
                onClick={toggleIdVisibility}
              >
                {isIdVisible ? "Hide item ID" : "Show item ID"}
              </Button>
              {isIdVisible && (
                <Text variant="body" className="mt-1">Item ID: {example.id}</Text>
              )}
            </div>
          )}
        </AsyncBoundary>
      </div>
    </section>
  );
}
