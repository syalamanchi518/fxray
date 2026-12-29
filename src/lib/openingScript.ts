/**
 * Runs before the page is drawn, so there is no flash of the wrong theme and
 * the opening scan can start on the very first frame.
 *
 * What it remembers, only in this browser and never sent anywhere:
 *  - "fxray-theme": light or dark, if the visitor picked one (kept)
 *  - "fxray-opened": that the opening already played (forgotten when the tab closes)
 *
 * The opening plays on the home page only. Shared links go straight to the
 * comparison, and nobody should wait to see prices.
 */
export const THEME_KEY = "fxray-theme";
const OPENING_MS = 1500;

export const OPENING_SCRIPT = `(function(){var h=document.documentElement;
try{if(localStorage.getItem("${THEME_KEY}")==="light")h.dataset.theme="light"}catch(e){}
try{if(location.pathname==="/"&&!sessionStorage.getItem("fxray-opened")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
sessionStorage.setItem("fxray-opened","1");h.dataset.opening="";setTimeout(function(){delete h.dataset.opening},${OPENING_MS})}}catch(e){}})()`;
