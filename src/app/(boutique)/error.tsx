"use client";

import { useEffect } from "react";
import { ErrorMessage } from "@/components/mise-en-page/error-message";
import { Panel } from "@/components/ui/panel";

type ErrorPageProps = { error: unknown; retry: () => void };

export default function ErrorPage({ error, retry }: ErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Panel role="alert">
      <ErrorMessage onRetry={retry} />
    </Panel>
  );
}
