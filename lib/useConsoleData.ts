"use client";

import { useCallback, useEffect, useState } from "react";
import { type ConsoleData, loadConsoleData, saveConsoleData } from "./storage";

/** Console state persisted to localStorage. `null` until loaded on the client. */
export function useConsoleData() {
  const [data, setData] = useState<ConsoleData | null>(null);

  useEffect(() => {
    setData(loadConsoleData());
  }, []);

  useEffect(() => {
    if (data) saveConsoleData(data);
  }, [data]);

  const update = useCallback((change: (current: ConsoleData) => ConsoleData) => {
    setData((current) => (current ? change(current) : current));
  }, []);

  return { data, setData, update };
}
