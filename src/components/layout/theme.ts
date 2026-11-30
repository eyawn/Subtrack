export const THEME_STORAGE_KEY = "subtrack-theme";

/**
 * Runs in <head> before the page paints, so a dark-mode user never sees a
 * white flash. Uses the saved choice if there is one, otherwise the OS setting.
 * Wrapped in try/catch because localStorage can throw (e.g. blocked storage).
 */
export const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});var d=s?s==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d);}catch(e){}})();`;
