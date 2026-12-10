/* Règles de contrôle pour outils/avant-mise-en-ligne.py.
   Les 27 scripts de l'appli sont des scripts classiques : ils partagent une seule portée globale.
   Le script les met bout à bout dans l'ordre de index.html et vérifie ici deux choses :
   no-redeclare (le bug du 10/12) et no-undef (fonction appelée sans être définie). */
export default [{
  files: ["**/*.js"],
  languageOptions: {
    ecmaVersion: 2023, sourceType: "script",
    globals: { window:"readonly", document:"readonly", navigator:"readonly", location:"writable",
      localStorage:"readonly", sessionStorage:"readonly", console:"readonly", fetch:"readonly",
      setTimeout:"readonly", setInterval:"readonly", clearTimeout:"readonly", clearInterval:"readonly",
      requestAnimationFrame:"readonly", cancelAnimationFrame:"readonly", queueMicrotask:"readonly",
      matchMedia:"readonly", alert:"readonly", confirm:"readonly", prompt:"readonly", atob:"readonly", btoa:"readonly",
      crypto:"readonly", URL:"readonly", URLSearchParams:"readonly", FormData:"readonly", Blob:"readonly",
      File:"readonly", FileReader:"readonly", Image:"readonly", Audio:"readonly", Notification:"readonly",
      AbortController:"readonly", CustomEvent:"readonly", Event:"readonly", IntersectionObserver:"readonly",
      MutationObserver:"readonly", ResizeObserver:"readonly", TextEncoder:"readonly", TextDecoder:"readonly",
      structuredClone:"readonly", createImageBitmap:"readonly", getComputedStyle:"readonly",
      supabase:"readonly", Stripe:"readonly", history:"readonly", screen:"readonly", performance:"readonly",
      HTMLElement:"readonly", Node:"readonly", DOMParser:"readonly", XMLHttpRequest:"readonly", WebSocket:"readonly",
      addEventListener:"readonly", removeEventListener:"readonly", scrollTo:"readonly", open:"readonly", close:"readonly",
      innerWidth:"readonly", innerHeight:"readonly", scrollY:"readonly", scrollX:"readonly", top:"readonly",
      NodeFilter:"readonly", indexedDB:"readonly", devicePixelRatio:"readonly" }
  },
  linterOptions: { reportUnusedDisableDirectives: false },
  rules: { "no-undef": "error", "no-redeclare": "error" }
}];
