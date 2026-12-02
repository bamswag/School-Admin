import { useEffect, useMemo, useState } from "react";
import type { InstitutionScope } from "./session";

type Result<T> = { data: T; error?: never } | { data?: never; error: unknown };

export function useStudentRequest<T>(scope: InstitutionScope, path: string | null) {
  const [attempt, setAttempt] = useState(0);
  const request = useMemo(() => ({ scope, path, attempt }), [scope, path, attempt]);
  const [completion, setCompletion] = useState<{ request: typeof request; result: Result<T> }>();

  useEffect(() => {
    const { scope, path } = request;
    if (!path) return;
    const controller = new AbortController();
    void scope.request<T>(path, { signal: controller.signal }).then(
      (data) => {
        if (!controller.signal.aborted && !scope.signal.aborted) {
          setCompletion({ request, result: { data } });
        }
      },
      (error: unknown) => {
        if (!controller.signal.aborted && !scope.signal.aborted) {
          setCompletion({ request, result: { error } });
        }
      },
    );
    return () => controller.abort();
  }, [request]);

  const result = completion?.request === request && !scope.signal.aborted ? completion.result : undefined;
  return { result, retry: () => setAttempt((attempt) => attempt + 1) };
}
