import { useAtom } from "jotai"
import { atomWithStorage } from "jotai/utils"

type Config = {
  style: "new-york-v4"
  packageManager: "npm" | "yarn" | "pnpm" | "bun"
  installationType: "cli" | "manual"
}

export const CONFIG_DEFAULTS: Config = {
  style: "new-york-v4",
  packageManager: "pnpm",
  installationType: "cli",
}

// getOnInit reads localStorage synchronously on first render instead of
// rehydrating in an effect. Without it the atom yields CONFIG_DEFAULTS on the
// first paint and swaps to the stored value a frame later, which flashes the
// wrong package manager tab.
const configAtom = atomWithStorage<Config>(
  "config",
  CONFIG_DEFAULTS,
  undefined,
  {
    getOnInit: true,
  }
)

export function useConfig() {
  return useAtom(configAtom)
}
