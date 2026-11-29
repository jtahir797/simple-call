"use client";

import { useEffect } from "react";

/** Registers the minimal service worker that makes the app installable. Rendered only in production builds. */
export default function RegisterSW() {
  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
