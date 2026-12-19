import { useState, useEffect } from "react";
import type { initial } from "../model";
export function useWorkspace() {
  const [data, set] = useState<ReturnType<typeof initial>>();
  const [error, fail] = useState(false);
  const [busy, wait] = useState(false);
  async function send(action?: unknown) {
    wait(true);
    fail(false);
    try {
      const res = await fetch(
        "/api/state",
        action
          ? {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(action),
            }
          : {},
      );
      if (!res.ok) throw Error();
      set(await res.json());
      return true;
    } catch {
      fail(true);
      return false;
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    void send();
  }, []);
  return { data, busy, error, send };
}
