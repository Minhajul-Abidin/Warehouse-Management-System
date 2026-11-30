"use client";

import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};
const getClient = () => true;
const getServer = () => false;

export function useHydrated(): boolean {
  return useSyncExternalStore(emptySubscribe, getClient, getServer);
}
