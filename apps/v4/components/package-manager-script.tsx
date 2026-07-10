import { CONFIG_DEFAULTS } from "@/hooks/use-config"

// Docs pages are `dynamic = "force-static"`, so their HTML is prerendered at
// build time with the default package manager baked into every install block.
// The browser paints that markup before any React code runs, which is why a
// client-side fix (jotai's getOnInit, a mount gate, useLayoutEffect) cannot
// prevent the flash — by the time React can read localStorage, the wrong tab
// has already been on screen for a frame.
//
// So we correct the DOM before it is painted. This runs as a blocking script in
// <head>, and installs a MutationObserver that fixes each install block the
// moment it is parsed, ahead of paint. React then hydrates against markup that
// already matches localStorage, so there is nothing to swap.
//
// Kept in sync with CodeBlockCommand's markup:
//   [data-package-manager-block]        the Tabs root
//   [data-package-manager="<pm>"]       triggers and content panels
// and with Radix's tab semantics: data-state, hidden, tabindex.
const script = (defaultManager: string, managers: string[]) => `
(function () {
  try {
    var VALID = ${JSON.stringify(managers)}
    var stored
    try {
      stored = JSON.parse(localStorage.getItem("config") || "{}").packageManager
    } catch (_) {}
    if (!stored || VALID.indexOf(stored) === -1) return
    if (stored === ${JSON.stringify(defaultManager)}) return

    function apply(block) {
      if (block.__pmApplied) return
      block.__pmApplied = true
      var nodes = block.querySelectorAll("[data-package-manager]")
      for (var i = 0; i < nodes.length; i++) {
        var node = nodes[i]
        var isTarget = node.getAttribute("data-package-manager") === stored
        var isPanel = node.getAttribute("role") === "tabpanel"
        node.setAttribute("data-state", isTarget ? "active" : "inactive")
        if (isPanel) {
          if (isTarget) node.removeAttribute("hidden")
          else node.setAttribute("hidden", "")
        } else {
          // Radix uses a roving tabindex: only the active trigger is tabbable.
          node.setAttribute("tabindex", isTarget ? "0" : "-1")
          node.setAttribute("aria-selected", isTarget ? "true" : "false")
        }
      }
    }

    // Blocks stream in as the document parses; fix each one as it appears so it
    // is corrected before it can be painted.
    new MutationObserver(function () {
      var blocks = document.querySelectorAll("[data-package-manager-block]")
      for (var i = 0; i < blocks.length; i++) apply(blocks[i])
    }).observe(document.documentElement, { childList: true, subtree: true })

    document.addEventListener("DOMContentLoaded", function () {
      var blocks = document.querySelectorAll("[data-package-manager-block]")
      for (var i = 0; i < blocks.length; i++) apply(blocks[i])
    })
  } catch (_) {}
})()
`

export function PackageManagerScript() {
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: script(CONFIG_DEFAULTS.packageManager, [
          "pnpm",
          "npm",
          "yarn",
          "bun",
        ]),
      }}
    />
  )
}
