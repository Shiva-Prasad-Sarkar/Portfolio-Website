/*!
 * snap.js - the snap intro of the portfolio.
 *
 * The main page (index.html) sends the first visit in a tab to batman.html?snap. Loaded at the very top of <body>,
 * this script then puts an intro in front of the page before anything else paints: name, title and a gold gauntlet.
 * A click, tap, Enter or Space "snaps": the gauntlet squeezes, its raised finger slips off the thumb and folds into
 * the palm (with a snap sound and a spark), then the intro turns to dust that drifts off to the right (with a whoosh)
 * and the portfolio appears underneath. Its hero animation starts as the dust clears, because
 * polish.js waits for the "snap:reveal" event instead of showing its loading screen (see window.SPSSnap).
 *
 * Without ?snap it does nothing. Escape skips the intro; prefers-reduced-motion gets a short fade instead of dust.
 * The dust: each intro element is drawn on a canvas and its pixels are dealt out over LAYERS canvases - the further
 * right a pixel is on screen, the later its layer - and the layers drift away one after another.
 */
(function () {
  'use strict';

  var d = document, root = d.documentElement;
  var params = location.search.slice(1).split('&').filter(Boolean);
  var rest = params.filter(function (p) { return p.split('=')[0] !== 'snap'; });
  var SNAP = window.SPSSnap = { active: rest.length !== params.length && !!d.body, revealed: false };
  if (!SNAP.active) return;
  // a refresh shows the portfolio, not the intro again
  try { history.replaceState(history.state, '', location.pathname + (rest.length ? '?' + rest.join('&') : '') + location.hash); } catch (e) { /* some browsers refuse on file:// */ }

  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var LAYERS = window.innerWidth < 700 ? 14 : 18;
  // The gauntlet, seen from the back of the hand: four knuckle stones, the big stone in its setting, one finger raised and
  // the thumb curled onto it. The raised finger's plates (<g id="gt-f-0|1|2">, base to tip) are squashed by the cosine of
  // their angle, so the finger folds away from us into the palm; the thumb is a chain of <g id="gt-thumb-0|1"> joints that
  // rotate about their data-pivot. #gt-contact marks the thumb tip, where the spark goes. Drawn for this site (no photo).
  var GAUNTLET =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 480" width="300" height="480" aria-hidden="true" focusable="false"><defs>' +
    '<linearGradient id="gt-cyl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#140b04"/><stop offset="0.1" stop-color="#3a240f"/>' +
    '<stop offset="0.25" stop-color="#7a5427"/><stop offset="0.37" stop-color="#c49a58"/><stop offset="0.44" stop-color="#f4dba0"/>' +
    '<stop offset="0.52" stop-color="#ad8446"/><stop offset="0.7" stop-color="#5f401c"/><stop offset="0.88" stop-color="#2c1b0a"/>' +
    '<stop offset="1" stop-color="#120a03"/></linearGradient><linearGradient id="gt-wide" x1="0" y1="0" x2="1" y2="0">' +
    '<stop offset="0" stop-color="#0f0803"/><stop offset="0.1" stop-color="#2c1b0b"/><stop offset="0.26" stop-color="#5e4020"/>' +
    '<stop offset="0.38" stop-color="#9c763f"/><stop offset="0.45" stop-color="#c9a565"/><stop offset="0.54" stop-color="#87622f"/>' +
    '<stop offset="0.72" stop-color="#432c13"/><stop offset="0.9" stop-color="#1f1308"/><stop offset="1" stop-color="#0c0703"/></linearGradient>' +
    '<linearGradient id="gt-band" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c8" stop-opacity="0.6"/>' +
    '<stop offset="0.32" stop-color="#fff3c8" stop-opacity="0"/><stop offset="0.68" stop-color="#120b03" stop-opacity="0.1"/>' +
    '<stop offset="1" stop-color="#120b03" stop-opacity="0.65"/></linearGradient><linearGradient id="gt-plate" x1=".1" y1="0" x2=".85" y2="1">' +
    '<stop offset="0" stop-color="#efd294"/><stop offset="0.2" stop-color="#b5894a"/><stop offset="0.48" stop-color="#754f26"/>' +
    '<stop offset="0.78" stop-color="#3d2812"/><stop offset="1" stop-color="#190f06"/></linearGradient>' +
    '<radialGradient id="gt-dome" cx=".34" cy=".28" r=".82"><stop offset="0" stop-color="#f7e2aa"/><stop offset="0.22" stop-color="#c89c5c"/>' +
    '<stop offset="0.58" stop-color="#6e4b23"/><stop offset="1" stop-color="#1b1006"/></radialGradient>' +
    '<radialGradient id="gt-back" cx=".46" cy=".26" r=".92"><stop offset="0" stop-color="#d9b16c"/><stop offset="0.28" stop-color="#9a6f3a"/>' +
    '<stop offset="0.6" stop-color="#56391a"/><stop offset="1" stop-color="#190f06"/></radialGradient><radialGradient id="gt-ao" cx=".5" cy=".5" r=".5">' +
    '<stop offset="0" stop-color="#0b0602" stop-opacity="0.8"/><stop offset="1" stop-color="#0b0602" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="gt-glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.5"/>' +
    '<stop offset="0.4" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
    '<radialGradient id="gt-purple" cx=".42" cy=".42" r=".72"><stop offset="0" stop-color="#f6e2ff"/><stop offset="0.3" stop-color="#a947ff"/>' +
    '<stop offset="0.78" stop-color="#a947ff"/><stop offset="1" stop-color="#2e0459"/></radialGradient>' +
    '<radialGradient id="gt-blue" cx=".42" cy=".42" r=".72"><stop offset="0" stop-color="#e0f4ff"/><stop offset="0.3" stop-color="#2f8cff"/>' +
    '<stop offset="0.78" stop-color="#2f8cff"/><stop offset="1" stop-color="#04195a"/></radialGradient>' +
    '<radialGradient id="gt-red" cx=".42" cy=".42" r=".72"><stop offset="0" stop-color="#ffe0d8"/><stop offset="0.3" stop-color="#ff3424"/>' +
    '<stop offset="0.78" stop-color="#ff3424"/><stop offset="1" stop-color="#5a0402"/></radialGradient>' +
    '<radialGradient id="gt-orange" cx=".42" cy=".42" r=".72"><stop offset="0" stop-color="#ffecc9"/><stop offset="0.3" stop-color="#ff9418"/>' +
    '<stop offset="0.78" stop-color="#ff9418"/><stop offset="1" stop-color="#6a2800"/></radialGradient>' +
    '<radialGradient id="gt-green" cx=".42" cy=".42" r=".72"><stop offset="0" stop-color="#dcffe6"/><stop offset="0.3" stop-color="#22d966"/>' +
    '<stop offset="0.78" stop-color="#22d966"/><stop offset="1" stop-color="#033d1a"/></radialGradient>' +
    '<radialGradient id="gt-yellow" cx=".42" cy=".42" r=".72"><stop offset="0" stop-color="#fffce0"/><stop offset="0.3" stop-color="#ffdc18"/>' +
    '<stop offset="0.78" stop-color="#ffdc18"/><stop offset="1" stop-color="#6e4800"/></radialGradient>' +
    '<filter id="gt-bevel" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">' +
    '<feGaussianBlur in="SourceAlpha" stdDeviation="1.8" result="b"/>' +
    '<feSpecularLighting in="b" surfaceScale="3" specularConstant="1" specularExponent="24" lighting-color="#fff0c4" result="s">' +
    '<feDistantLight azimuth="230" elevation="42"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="i"/>' +
    '<feComposite in="SourceGraphic" in2="i" operator="arithmetic" k2="1" k3=".85"/></filter>' +
    '<filter id="gt-grain" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">' +
    '<feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="3" seed="4" result="t"/>' +
    '<feColorMatrix in="t" type="matrix" values="0 0 0 0 .1 0 0 0 0 .09 0 0 0 0 .03 1.4 0 0 0 -.62" result="tb"/>' +
    '<feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="1" seed="9" result="g"/>' +
    '<feColorMatrix in="g" type="matrix" values="0 0 0 0 .08 0 0 0 0 .05 0 0 0 0 .01 .8 0 0 0 -.36" result="gb"/><feMerge result="m"><feMergeNode in="tb"/>' +
    '<feMergeNode in="gb"/></feMerge><feComposite in="m" in2="SourceAlpha" operator="in" result="mi"/><feMerge><feMergeNode in="SourceGraphic"/>' +
    '<feMergeNode in="mi"/></feMerge></filter><linearGradient id="gt-fadeg" x1="0" y1="0" x2="0" y2="1"><stop offset=".8" stop-color="#fff"/>' +
    '<stop offset="1" stop-color="#000"/></linearGradient><mask id="gt-fade" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="480">' +
    '<rect width="300" height="480" fill="url(#gt-fadeg)"/></mask><filter id="gt-soft" x="-40%" y="-40%" width="180%" height="180%">' +
    '<feGaussianBlur stdDeviation="3"/></filter><filter id="gt-glow" x="-90%" y="-90%" width="280%" height="280%"><feGaussianBlur stdDeviation="6"/>' +
    '</filter><pattern id="gt-mail" width="7" height="6" patternUnits="userSpaceOnUse"><rect width="7" height="6" fill="#1c1309"/>' +
    '<path d="M0 3.4a3.5 3.1 0 0 1 7 0M-3.5 6.4a3.5 3.1 0 0 1 7 0M3.5 6.4a3.5 3.1 0 0 1 7 0" fill="none" stroke="#9c7f49" stroke-width="1.2"/>' +
    '<path d="M1 2.2a2.6 2 0 0 1 3 -1" fill="none" stroke="#f0dca0" stroke-opacity=".6" stroke-width=".6"/></pattern></defs><g mask="url(#gt-fade)">' +
    '<g filter="url(#gt-grain)">' +
    '<path d="M182 180C188 162 204 152 222 154L234 246L206 272L188 254Z" fill="url(#gt-mail)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round"/>' +
    '<path d="M182 180C188 162 204 152 222 154L234 246L206 272L188 254Z" fill="url(#gt-ao)" opacity=".6"/>' +
    '<g id="gt-thumb-0" data-pivot="248 228" transform="rotate(-8 248 228)">' +
    '<path d="M213 228L217 122Q217 116 223 116L273 116Q279 116 279 122L283 228Z" fill="url(#gt-cyl)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round" filter="url(#gt-bevel)"/>' +
    '<path d="M218 226L222 126Q222 120 228 120L268 120Q274 120 274 126L278 226Z" fill="none" stroke="#f8e9ba" stroke-opacity=".18" stroke-width=".9"/>' +
    '<path d="M251.5 225L251.1 121" stroke="#140c04" stroke-opacity=".3" stroke-width="1.5"/>' +
    '<path d="M243.8 225L244.3 121" stroke="#fff4c9" stroke-opacity=".55" stroke-width="1.3"/><g transform="rotate(-4 248 181.2)">' +
    '<path d="M212 175.2Q248 169.2 284 175.2L283 189.2Q248 183.2 213 189.2Z" fill="url(#gt-cyl)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round" filter="url(#gt-bevel)"/>' +
    '<path d="M212 175.2Q248 169.2 284 175.2L283 189.2Q248 183.2 213 189.2Z" fill="url(#gt-band)"/></g>' +
    '<g id="gt-thumb-1" data-pivot="248 124" transform="rotate(-90 248 124)">' +
    '<path d="M220 124L228 72.8C228 54.9 236 48 248 48C260 48 268 54.9 268 72.8Q300 98.4 276 124Z" fill="url(#gt-cyl)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round" filter="url(#gt-bevel)"/>' +
    '<path d="M225 122L233 70.6C233 57.2 239 52 248 52C257 52 263 57.2 263 70.6L271 122Z" fill="none" stroke="#f8e9ba" stroke-opacity=".18" stroke-width=".9"/>' +
    '<path d="M250.8 121L250 66" stroke="#140c04" stroke-opacity=".3" stroke-width="1.5"/>' +
    '<path d="M244.6 121L245.6 64" stroke="#fff4c9" stroke-opacity=".55" stroke-width="1.3"/><g>' +
    '<path d="M220.6 88.6Q248 82.6 275.4 88.6L274.4 97.6Q248 91.6 221.6 97.6Z" fill="url(#gt-cyl)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round" filter="url(#gt-bevel)"/>' +
    '<path d="M220.6 88.6Q248 82.6 275.4 88.6L274.4 97.6Q248 91.6 221.6 97.6Z" fill="url(#gt-band)"/></g>' +
    '<circle id="gt-contact" cx="248" cy="64" r="1" fill="none"/>' +
    '<ellipse cx="248" cy="120" rx="31.4" ry="28" fill="url(#gt-dome)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round" filter="url(#gt-bevel)"/>' +
    '<path d="M227.8 116Q248 96 268.2 116" fill="none" stroke="#fff3c6" stroke-opacity=".4" stroke-width="1.2"/></g></g>' +
    '<g id="gt-f" transform="rotate(-2 134 206)"><g id="gt-f-0" transform="matrix(1 0 0 0.9986 0 0.28)">' +
    '<path d="M105 206L107 122Q107 116 113 116L155 116Q161 116 161 122L163 206Z" fill="url(#gt-cyl)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round" filter="url(#gt-bevel)"/>' +
    '<path d="M110 204L112 126Q112 120 118 120L150 120Q156 120 156 126L158 204Z" fill="none" stroke="#f8e9ba" stroke-opacity=".18" stroke-width=".9"/>' +
    '<path d="M136.9 203L136.7 121" stroke="#140c04" stroke-opacity=".3" stroke-width="1.5"/>' +
    '<path d="M130.5 203L130.8 121" stroke="#fff4c9" stroke-opacity=".55" stroke-width="1.3"/></g><g id="gt-f-1" transform="matrix(1 0 0 0.9903 0 1.32)">' +
    '<path d="M108 124L110.5 72Q110.5 66 116.5 66L151.5 66Q157.5 66 157.5 72L160 124Z" fill="url(#gt-cyl)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round" filter="url(#gt-bevel)"/>' +
    '<path d="M113 122L115.5 76Q115.5 70 121.5 70L146.5 70Q152.5 70 152.5 76L155 122Z" fill="none" stroke="#f8e9ba" stroke-opacity=".18" stroke-width=".9"/>' +
    '<path d="M136.6 121L136.4 71" stroke="#140c04" stroke-opacity=".3" stroke-width="1.5"/>' +
    '<path d="M130.9 121L131.2 71" stroke="#fff4c9" stroke-opacity=".55" stroke-width="1.3"/><g transform="rotate(-9 134 118.5)">' +
    '<path d="M104 113Q134 107 164 113L163 126Q134 120 105 126Z" fill="url(#gt-cyl)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round" filter="url(#gt-bevel)"/>' +
    '<path d="M104 113Q134 107 164 113L163 126Q134 120 105 126Z" fill="url(#gt-band)"/></g></g><g id="gt-f-2" transform="matrix(1 0 0 0.9781 0 2.22)">' +
    '<path d="M110.5 74L113.5 56.9C113.5 31.8 121.7 22 134 22C146.3 22 154.5 31.8 154.5 56.9L157.5 74Z" fill="url(#gt-cyl)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round" filter="url(#gt-bevel)"/>' +
    '<path d="M115.5 72L118.5 52.4C118.5 33.4 124.7 26 134 26C143.3 26 149.5 33.4 149.5 52.4L152.5 72Z" fill="none" stroke="#f8e9ba" stroke-opacity=".18" stroke-width=".9"/>' +
    '<path d="M136.4 71L136.1 40.5" stroke="#140c04" stroke-opacity=".3" stroke-width="1.5"/>' +
    '<path d="M131.2 71L131.5 38.4" stroke="#fff4c9" stroke-opacity=".55" stroke-width="1.3"/><g>' +
    '<path d="M108.5 68Q134 62 159.5 68L158.5 76Q134 70 109.5 76Z" fill="url(#gt-cyl)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round" filter="url(#gt-bevel)"/>' +
    '<path d="M108.5 68Q134 62 159.5 68L158.5 76Q134 70 109.5 76Z" fill="url(#gt-band)"/></g></g></g><g transform="rotate(-16 26 246)">' +
    '<path d="M14 246L15.2 227.4C15.2 217.7 19.5 214 26 214C32.5 214 36.8 217.7 36.8 227.4L38 246Z" fill="url(#gt-cyl)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round" filter="url(#gt-bevel)"/>' +
    '<path d="M14 246L15.2 227.4C15.2 217.7 19.5 214 26 214C32.5 214 36.8 217.7 36.8 227.4L38 246Z" fill="#100a03" opacity=".3"/><g>' +
    '<path d="M13.8 226.4Q26 220.4 38.2 226.4L37.2 233.4Q26 227.4 14.8 233.4Z" fill="url(#gt-cyl)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round" filter="url(#gt-bevel)"/>' +
    '<path d="M13.8 226.4Q26 220.4 38.2 226.4L37.2 233.4Q26 227.4 14.8 233.4Z" fill="url(#gt-band)"/></g></g><g transform="rotate(-11 53 232)">' +
    '<path d="M35 232L36.8 210.1C36.8 195.6 43.3 190 53 190C62.7 190 69.2 195.6 69.2 210.1L71 232Z" fill="url(#gt-cyl)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round" filter="url(#gt-bevel)"/>' +
    '<path d="M35 232L36.8 210.1C36.8 195.6 43.3 190 53 190C62.7 190 69.2 195.6 69.2 210.1L71 232Z" fill="#100a03" opacity=".3"/><g>' +
    '<path d="M34.6 209.8Q53 203.8 71.4 209.8L70.4 216.8Q53 210.8 35.6 216.8Z" fill="url(#gt-cyl)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round" filter="url(#gt-bevel)"/>' +
    '<path d="M34.6 209.8Q53 203.8 71.4 209.8L70.4 216.8Q53 210.8 35.6 216.8Z" fill="url(#gt-band)"/></g></g><g transform="rotate(-7 95 212)">' +
    '<path d="M72 212L74.3 189.7C74.3 171.2 82.6 164 95 164C107.4 164 115.7 171.2 115.7 189.7L118 212Z" fill="url(#gt-cyl)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round" filter="url(#gt-bevel)"/>' +
    '<path d="M72 212L74.3 189.7C74.3 171.2 82.6 164 95 164C107.4 164 115.7 171.2 115.7 189.7L118 212Z" fill="#100a03" opacity=".3"/><g>' +
    '<path d="M71.5 190Q95 184 118.5 190L117.5 197Q95 191 72.5 197Z" fill="url(#gt-cyl)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round" filter="url(#gt-bevel)"/>' +
    '<path d="M71.5 190Q95 184 118.5 190L117.5 197Q95 191 72.5 197Z" fill="url(#gt-band)"/></g></g>' +
    '<ellipse cx="110" cy="290" rx="96" ry="80" fill="#0a0602" opacity="0.5" filter="url(#gt-soft)"/>' +
    '<path d="M8 262C4 240 18 226 38 220L148 170C176 160 198 174 202 200C206 240 206 300 202 352L70 358C44 336 14 300 8 262Z" fill="url(#gt-back)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round" filter="url(#gt-bevel)"/>' +
    '<path d="M158 214C174 208 192 214 194 232C198 268 198 310 194 350L156 352C162 308 164 262 158 214Z" fill="#100903" opacity=".3"/>' +
    '<path d="M160 236C166 272 166 314 160 350" fill="none" stroke="#130c04" stroke-opacity=".65" stroke-width="1.3" stroke-linecap="round"/>' +
    '<path d="M160 236C166 272 166 314 160 350" transform="translate(.8 .9)" fill="none" stroke="#f6e5ae" stroke-opacity=".3" stroke-width="0.7" stroke-linecap="round"/>' +
    '<path d="M20 296C28 318 42 336 60 348" fill="none" stroke="#130c04" stroke-opacity=".65" stroke-width="1.2" stroke-linecap="round"/>' +
    '<path d="M20 296C28 318 42 336 60 348" transform="translate(.8 .9)" fill="none" stroke="#f6e5ae" stroke-opacity=".3" stroke-width="0.7" stroke-linecap="round"/>' +
    '<path d="M136 252C146 276 148 310 142 344" fill="none" stroke="#130c04" stroke-opacity=".65" stroke-width="1.1" stroke-linecap="round"/>' +
    '<path d="M136 252C146 276 148 310 142 344" transform="translate(.8 .9)" fill="none" stroke="#f6e5ae" stroke-opacity=".3" stroke-width="0.6" stroke-linecap="round"/>' +
    '<path d="M30 282C36 300 42 314 50 324" fill="none" stroke="#130c04" stroke-opacity=".65" stroke-width="1" stroke-linecap="round"/>' +
    '<path d="M30 282C36 300 42 314 50 324" transform="translate(.8 .9)" fill="none" stroke="#f6e5ae" stroke-opacity=".3" stroke-width="0.6" stroke-linecap="round"/>' +
    '<ellipse cx="93" cy="302" rx="50" ry="58" fill="#0a0602" opacity="0.75" filter="url(#gt-soft)"/>' +
    '<path d="M136.6 296L130.6 303.4L134.6 312.6L127.1 317.6L128.9 327.8L120.5 330.1L119.8 340.4L111.2 339.7L108.2 349.4L100.1 345.9L94.9 354.2L88 348L81.1 354.2L75.9 345.9L67.8 349.4L64.8 339.7L56.2 340.4L55.5 330.1L47.1 327.8L48.9 317.6L41.4 312.6L45.4 303.4L39.4 296L45.4 288.6L41.4 279.4L48.9 274.4L47.1 264.2L55.5 261.9L56.2 251.6L64.8 252.3L67.8 242.6L75.9 246.1L81.1 237.8L88 244L94.9 237.8L100.1 246.1L108.2 242.6L111.2 252.3L119.8 251.6L120.5 261.9L128.9 264.2L127.1 274.4L134.6 279.4L130.6 288.6Z" fill="url(#gt-plate)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round" filter="url(#gt-bevel)"/>' +
    '<ellipse cx="88" cy="296" rx="41" ry="50" fill="url(#gt-dome)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round" filter="url(#gt-bevel)"/>' +
    '<ellipse cx="88" cy="296" rx="37" ry="46" fill="none" stroke="#130c04" stroke-opacity=".55" stroke-width="3" stroke-dasharray="3 5"/>' +
    '<rect x="59" y="259" width="58" height="74" rx="25" fill="url(#gt-plate)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round" filter="url(#gt-bevel)"/>' +
    '<ellipse cx="92" cy="262" rx="84" ry="26" fill="#0a0602" opacity="0.7" filter="url(#gt-soft)"/>' +
    '<path d="M4 252C6 236 18 228 30 224L58 208C72 200 82 194 96 188L134 170C150 164 166 168 170 182L172 222C160 230 148 234 138 236L98 256L56 274C40 284 26 292 14 290C6 284 3 268 4 252Z" fill="url(#gt-plate)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round" filter="url(#gt-bevel)"/>' +
    '<path d="M4 252C6 236 18 228 30 224L58 208C72 200 82 194 96 188L134 170C150 164 166 168 170 182L172 222C160 230 148 234 138 236L98 256L56 274C40 284 26 292 14 290C6 284 3 268 4 252Z" fill="#140b04" opacity=".25"/>' +
    '<g transform="rotate(-14 26 252)"><ellipse cx="28" cy="275.5" rx="13" ry="5" fill="#0a0602" opacity="0.7" filter="url(#gt-soft)"/>' +
    '<rect x="13" y="228.5" width="26" height="47" rx="10.4" fill="url(#gt-plate)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round" filter="url(#gt-bevel)"/>' +
    '</g><g transform="rotate(-10 51 236)"><ellipse cx="53" cy="260.5" rx="18" ry="5" fill="#0a0602" opacity="0.7" filter="url(#gt-soft)"/>' +
    '<rect x="33" y="211.5" width="36" height="49" rx="14.4" fill="url(#gt-plate)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round" filter="url(#gt-bevel)"/>' +
    '</g><g transform="rotate(-7 93 216)"><ellipse cx="95" cy="242.5" rx="21.5" ry="5" fill="#0a0602" opacity="0.7" filter="url(#gt-soft)"/>' +
    '<rect x="71.5" y="189.5" width="43" height="53" rx="17.2" fill="url(#gt-plate)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round" filter="url(#gt-bevel)"/>' +
    '</g><g transform="rotate(-5 137 195)"><ellipse cx="139" cy="220.5" rx="23.5" ry="5" fill="#0a0602" opacity="0.7" filter="url(#gt-soft)"/>' +
    '<rect x="113.5" y="169.5" width="47" height="51" rx="18.8" fill="url(#gt-plate)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round" filter="url(#gt-bevel)"/>' +
    '</g>' +
    '<path d="M38 262L42 272M72 246L76 258M114 226L118 240M156 206L160 222" fill="none" stroke="#130c04" stroke-opacity=".65" stroke-width="1.4" stroke-linecap="round"/>' +
    '<path d="M38 262L42 272M72 246L76 258M114 226L118 240M156 206L160 222" transform="translate(.8 .9)" fill="none" stroke="#f6e5ae" stroke-opacity=".3" stroke-width="0.8" stroke-linecap="round"/>' +
    '<circle cx="12" cy="266" r="2.6" fill="url(#gt-dome)" stroke="#140c04" stroke-opacity=".7" stroke-width=".7"/>' +
    '<circle cx="160" cy="178" r="2.6" fill="url(#gt-dome)" stroke="#140c04" stroke-opacity=".7" stroke-width=".7"/>' +
    '<circle cx="166" cy="214" r="2.6" fill="url(#gt-dome)" stroke="#140c04" stroke-opacity=".7" stroke-width=".7"/>' +
    '<ellipse cx="246" cy="296" rx="46" ry="66" fill="#0a0602" opacity="0.7" filter="url(#gt-soft)"/>' +
    '<path d="M198 236C202 210 226 198 252 202C276 206 288 232 286 272C284 314 272 348 244 358C214 364 196 338 194 304C193 280 194 256 198 236Z" fill="url(#gt-dome)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round" filter="url(#gt-bevel)"/>' +
    '<path d="M204 250C214 226 240 216 266 224" fill="none" stroke="#130c04" stroke-opacity=".65" stroke-width="1.2" stroke-linecap="round"/>' +
    '<path d="M204 250C214 226 240 216 266 224" transform="translate(.8 .9)" fill="none" stroke="#f6e5ae" stroke-opacity=".3" stroke-width="0.7" stroke-linecap="round"/>' +
    '<path d="M206 330C214 344 230 352 248 350" fill="none" stroke="#130c04" stroke-opacity=".65" stroke-width="1.2" stroke-linecap="round"/>' +
    '<path d="M206 330C214 344 230 352 248 350" transform="translate(.8 .9)" fill="none" stroke="#f6e5ae" stroke-opacity=".3" stroke-width="0.7" stroke-linecap="round"/>' +
    '<path d="M243 228C262 246 274 262 274 282C274 304 262 322 243 338C224 322 212 304 212 282C212 262 224 246 243 228Z" fill="url(#gt-plate)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round" filter="url(#gt-bevel)" transform="rotate(-6 243 282)"/>' +
    '<circle cx="224" cy="214" r="2.6" fill="url(#gt-dome)" stroke="#140c04" stroke-opacity=".7" stroke-width=".7"/>' +
    '<circle cx="272" cy="222" r="2.6" fill="url(#gt-dome)" stroke="#140c04" stroke-opacity=".7" stroke-width=".7"/>' +
    '<circle cx="282" cy="300" r="2.6" fill="url(#gt-dome)" stroke="#140c04" stroke-opacity=".7" stroke-width=".7"/>' +
    '<circle cx="262" cy="346" r="2.6" fill="url(#gt-dome)" stroke="#140c04" stroke-opacity=".7" stroke-width=".7"/>' +
    '<circle cx="214" cy="344" r="2.6" fill="url(#gt-dome)" stroke="#140c04" stroke-opacity=".7" stroke-width=".7"/>' +
    '<circle cx="200" cy="290" r="2.6" fill="url(#gt-dome)" stroke="#140c04" stroke-opacity=".7" stroke-width=".7"/>' +
    '<ellipse cx="170" cy="360" rx="112" ry="14" fill="#0a0602" opacity="0.85" filter="url(#gt-soft)"/>' +
    '<path d="M62 354Q168 340 282 348L284 378Q168 368 64 384Z" fill="url(#gt-wide)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round" filter="url(#gt-bevel)"/>' +
    '<path d="M62 354Q168 340 282 348L284 378Q168 368 64 384Z" fill="url(#gt-band)"/>' +
    '<path d="M70 353v20" stroke="#130c04" stroke-opacity=".45" stroke-width="1.6"/>' +
    '<path d="M79.4 352v20" stroke="#130c04" stroke-opacity=".45" stroke-width="1.6"/>' +
    '<path d="M88.8 351v20" stroke="#130c04" stroke-opacity=".45" stroke-width="1.6"/>' +
    '<path d="M98.2 350.1v20" stroke="#130c04" stroke-opacity=".45" stroke-width="1.6"/>' +
    '<path d="M107.6 349.2v20" stroke="#130c04" stroke-opacity=".45" stroke-width="1.6"/>' +
    '<path d="M117 348.4v20" stroke="#130c04" stroke-opacity=".45" stroke-width="1.6"/>' +
    '<path d="M126.4 347.7v20" stroke="#130c04" stroke-opacity=".45" stroke-width="1.6"/>' +
    '<path d="M135.8 347.1v20" stroke="#130c04" stroke-opacity=".45" stroke-width="1.6"/>' +
    '<path d="M145.2 346.6v20" stroke="#130c04" stroke-opacity=".45" stroke-width="1.6"/>' +
    '<path d="M154.6 346.3v20" stroke="#130c04" stroke-opacity=".45" stroke-width="1.6"/>' +
    '<path d="M164 346.1v20" stroke="#130c04" stroke-opacity=".45" stroke-width="1.6"/>' +
    '<path d="M173.4 346v20" stroke="#130c04" stroke-opacity=".45" stroke-width="1.6"/>' +
    '<path d="M182.8 346.1v20" stroke="#130c04" stroke-opacity=".45" stroke-width="1.6"/>' +
    '<path d="M192.2 346.3v20" stroke="#130c04" stroke-opacity=".45" stroke-width="1.6"/>' +
    '<path d="M201.6 346.6v20" stroke="#130c04" stroke-opacity=".45" stroke-width="1.6"/>' +
    '<path d="M211 347.1v20" stroke="#130c04" stroke-opacity=".45" stroke-width="1.6"/>' +
    '<path d="M220.4 347.7v20" stroke="#130c04" stroke-opacity=".45" stroke-width="1.6"/>' +
    '<path d="M229.8 348.4v20" stroke="#130c04" stroke-opacity=".45" stroke-width="1.6"/>' +
    '<path d="M239.2 349.2v20" stroke="#130c04" stroke-opacity=".45" stroke-width="1.6"/>' +
    '<path d="M248.6 350.1v20" stroke="#130c04" stroke-opacity=".45" stroke-width="1.6"/>' +
    '<path d="M258 351v20" stroke="#130c04" stroke-opacity=".45" stroke-width="1.6"/>' +
    '<path d="M267.4 352v20" stroke="#130c04" stroke-opacity=".45" stroke-width="1.6"/>' +
    '<path d="M276.8 353v20" stroke="#130c04" stroke-opacity=".45" stroke-width="1.6"/>' +
    '<path d="M64 382Q168 368 284 376L292 480H56Z" fill="url(#gt-wide)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round" filter="url(#gt-bevel)"/>' +
    '<path d="M68 392L102 388L100 480H62Z" fill="url(#gt-cyl)" opacity=".5"/><path d="M244 380L280 384L288 480H246Z" fill="url(#gt-cyl)" opacity=".45"/>' +
    '<path d="M102 388L100 480" fill="none" stroke="#130c04" stroke-opacity=".65" stroke-width="1.5" stroke-linecap="round"/>' +
    '<path d="M102 388L100 480" transform="translate(.8 .9)" fill="none" stroke="#f6e5ae" stroke-opacity=".3" stroke-width="0.8" stroke-linecap="round"/>' +
    '<path d="M244 380L246 480" fill="none" stroke="#130c04" stroke-opacity=".65" stroke-width="1.5" stroke-linecap="round"/>' +
    '<path d="M244 380L246 480" transform="translate(.8 .9)" fill="none" stroke="#f6e5ae" stroke-opacity=".3" stroke-width="0.8" stroke-linecap="round"/>' +
    '<circle cx="74" cy="368" r="2.6" fill="url(#gt-dome)" stroke="#140c04" stroke-opacity=".7" stroke-width=".7"/>' +
    '<circle cx="120" cy="362" r="2.6" fill="url(#gt-dome)" stroke="#140c04" stroke-opacity=".7" stroke-width=".7"/>' +
    '<circle cx="222" cy="360" r="2.6" fill="url(#gt-dome)" stroke="#140c04" stroke-opacity=".7" stroke-width=".7"/>' +
    '<circle cx="270" cy="364" r="2.6" fill="url(#gt-dome)" stroke="#140c04" stroke-opacity=".7" stroke-width=".7"/>' +
    '<path d="M108 394L156 414" fill="none" stroke="#130c04" stroke-opacity=".65" stroke-width="1.3" stroke-linecap="round"/>' +
    '<path d="M108 394L156 414" transform="translate(.8 .9)" fill="none" stroke="#f6e5ae" stroke-opacity=".3" stroke-width="0.7" stroke-linecap="round"/>' +
    '<path d="M238 392L192 412" fill="none" stroke="#130c04" stroke-opacity=".65" stroke-width="1.3" stroke-linecap="round"/>' +
    '<path d="M238 392L192 412" transform="translate(.8 .9)" fill="none" stroke="#f6e5ae" stroke-opacity=".3" stroke-width="0.7" stroke-linecap="round"/>' +
    '<path d="M72 402L96 396" fill="none" stroke="#130c04" stroke-opacity=".65" stroke-width="1" stroke-linecap="round"/>' +
    '<path d="M72 402L96 396" transform="translate(.8 .9)" fill="none" stroke="#f6e5ae" stroke-opacity=".3" stroke-width="0.6" stroke-linecap="round"/>' +
    '<path d="M250 396L278 402" fill="none" stroke="#130c04" stroke-opacity=".65" stroke-width="1" stroke-linecap="round"/>' +
    '<path d="M250 396L278 402" transform="translate(.8 .9)" fill="none" stroke="#f6e5ae" stroke-opacity=".3" stroke-width="0.6" stroke-linecap="round"/>' +
    '<path d="M108 416L156 436" fill="none" stroke="#130c04" stroke-opacity=".65" stroke-width="1.3" stroke-linecap="round"/>' +
    '<path d="M108 416L156 436" transform="translate(.8 .9)" fill="none" stroke="#f6e5ae" stroke-opacity=".3" stroke-width="0.7" stroke-linecap="round"/>' +
    '<path d="M238 414L192 434" fill="none" stroke="#130c04" stroke-opacity=".65" stroke-width="1.3" stroke-linecap="round"/>' +
    '<path d="M238 414L192 434" transform="translate(.8 .9)" fill="none" stroke="#f6e5ae" stroke-opacity=".3" stroke-width="0.7" stroke-linecap="round"/>' +
    '<path d="M72 424L96 418" fill="none" stroke="#130c04" stroke-opacity=".65" stroke-width="1" stroke-linecap="round"/>' +
    '<path d="M72 424L96 418" transform="translate(.8 .9)" fill="none" stroke="#f6e5ae" stroke-opacity=".3" stroke-width="0.6" stroke-linecap="round"/>' +
    '<path d="M250 418L278 424" fill="none" stroke="#130c04" stroke-opacity=".65" stroke-width="1" stroke-linecap="round"/>' +
    '<path d="M250 418L278 424" transform="translate(.8 .9)" fill="none" stroke="#f6e5ae" stroke-opacity=".3" stroke-width="0.6" stroke-linecap="round"/>' +
    '<path d="M108 438L156 458" fill="none" stroke="#130c04" stroke-opacity=".65" stroke-width="1.3" stroke-linecap="round"/>' +
    '<path d="M108 438L156 458" transform="translate(.8 .9)" fill="none" stroke="#f6e5ae" stroke-opacity=".3" stroke-width="0.7" stroke-linecap="round"/>' +
    '<path d="M238 436L192 456" fill="none" stroke="#130c04" stroke-opacity=".65" stroke-width="1.3" stroke-linecap="round"/>' +
    '<path d="M238 436L192 456" transform="translate(.8 .9)" fill="none" stroke="#f6e5ae" stroke-opacity=".3" stroke-width="0.7" stroke-linecap="round"/>' +
    '<path d="M72 446L96 440" fill="none" stroke="#130c04" stroke-opacity=".65" stroke-width="1" stroke-linecap="round"/>' +
    '<path d="M72 446L96 440" transform="translate(.8 .9)" fill="none" stroke="#f6e5ae" stroke-opacity=".3" stroke-width="0.6" stroke-linecap="round"/>' +
    '<path d="M250 440L278 446" fill="none" stroke="#130c04" stroke-opacity=".65" stroke-width="1" stroke-linecap="round"/>' +
    '<path d="M250 440L278 446" transform="translate(.8 .9)" fill="none" stroke="#f6e5ae" stroke-opacity=".3" stroke-width="0.6" stroke-linecap="round"/>' +
    '<path d="M108 460L156 480" fill="none" stroke="#130c04" stroke-opacity=".65" stroke-width="1.3" stroke-linecap="round"/>' +
    '<path d="M108 460L156 480" transform="translate(.8 .9)" fill="none" stroke="#f6e5ae" stroke-opacity=".3" stroke-width="0.7" stroke-linecap="round"/>' +
    '<path d="M238 458L192 478" fill="none" stroke="#130c04" stroke-opacity=".65" stroke-width="1.3" stroke-linecap="round"/>' +
    '<path d="M238 458L192 478" transform="translate(.8 .9)" fill="none" stroke="#f6e5ae" stroke-opacity=".3" stroke-width="0.7" stroke-linecap="round"/>' +
    '<path d="M72 468L96 462" fill="none" stroke="#130c04" stroke-opacity=".65" stroke-width="1" stroke-linecap="round"/>' +
    '<path d="M72 468L96 462" transform="translate(.8 .9)" fill="none" stroke="#f6e5ae" stroke-opacity=".3" stroke-width="0.6" stroke-linecap="round"/>' +
    '<path d="M250 462L278 468" fill="none" stroke="#130c04" stroke-opacity=".65" stroke-width="1" stroke-linecap="round"/>' +
    '<path d="M250 462L278 468" transform="translate(.8 .9)" fill="none" stroke="#f6e5ae" stroke-opacity=".3" stroke-width="0.6" stroke-linecap="round"/>' +
    '<path d="M162 398L186 398L184 480H164Z" fill="url(#gt-cyl)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round" filter="url(#gt-bevel)"/>' +
    '<path d="M166 410L174 417L182 410" fill="none" stroke="#130c04" stroke-opacity=".65" stroke-width="1.1" stroke-linecap="round"/>' +
    '<path d="M166 410L174 417L182 410" transform="translate(.8 .9)" fill="none" stroke="#f6e5ae" stroke-opacity=".3" stroke-width="0.6" stroke-linecap="round"/>' +
    '<path d="M166 428L174 435L182 428" fill="none" stroke="#130c04" stroke-opacity=".65" stroke-width="1.1" stroke-linecap="round"/>' +
    '<path d="M166 428L174 435L182 428" transform="translate(.8 .9)" fill="none" stroke="#f6e5ae" stroke-opacity=".3" stroke-width="0.6" stroke-linecap="round"/>' +
    '<path d="M166 446L174 453L182 446" fill="none" stroke="#130c04" stroke-opacity=".65" stroke-width="1.1" stroke-linecap="round"/>' +
    '<path d="M166 446L174 453L182 446" transform="translate(.8 .9)" fill="none" stroke="#f6e5ae" stroke-opacity=".3" stroke-width="0.6" stroke-linecap="round"/>' +
    '<path d="M166 464L174 471L182 464" fill="none" stroke="#130c04" stroke-opacity=".65" stroke-width="1.1" stroke-linecap="round"/>' +
    '<path d="M166 464L174 471L182 464" transform="translate(.8 .9)" fill="none" stroke="#f6e5ae" stroke-opacity=".3" stroke-width="0.6" stroke-linecap="round"/>' +
    '<path d="M114 346L218 344L170 408Z" fill="url(#gt-plate)" stroke="#140c04" stroke-opacity=".85" stroke-width="1" stroke-linejoin="round" filter="url(#gt-bevel)"/>' +
    '<path d="M136 354L170 394L200 352" fill="none" stroke="#130c04" stroke-opacity=".65" stroke-width="1.2" stroke-linecap="round"/>' +
    '<path d="M136 354L170 394L200 352" transform="translate(.8 .9)" fill="none" stroke="#f6e5ae" stroke-opacity=".3" stroke-width="0.7" stroke-linecap="round"/>' +
    '<path d="M152 356L170 378L186 354" fill="none" stroke="#130c04" stroke-opacity=".65" stroke-width="1" stroke-linecap="round"/>' +
    '<path d="M152 356L170 378L186 354" transform="translate(.8 .9)" fill="none" stroke="#f6e5ae" stroke-opacity=".3" stroke-width="0.6" stroke-linecap="round"/>' +
    '</g></g><g class="snap-stone" transform="rotate(-14 26 252)">' +
    '<ellipse cx="26" cy="252" rx="13.6" ry="27.4" fill="#ff9418" opacity=".42" filter="url(#gt-glow)"/>' +
    '<rect x="17" y="231.9" width="18" height="40.3" rx="7.6" fill="#6a2800" opacity=".9"/>' +
    '<rect x="17.5" y="233" width="17" height="38" rx="7.1" fill="url(#gt-orange)"/>' +
    '<ellipse cx="26.5" cy="255" rx="4.8" ry="11.4" fill="#ffecc9" opacity=".5" filter="url(#gt-soft)"/>' +
    '<rect x="18" y="234.1" width="16" height="35.7" rx="6.7" fill="url(#gt-glass)"/>' +
    '<rect x="20.4" y="239.5" width="11.2" height="25.1" rx="4.7" fill="none" stroke="#ffecc9" stroke-opacity=".28" stroke-width=".8"/>' +
    '<path d="M19.9 247.4Q20.2 236.8 25 236" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.2" stroke-linecap="round"/>' +
    '<circle cx="29.7" cy="262.6" r="1" fill="#fff" opacity=".5"/>' +
    '<path d="M24 237.3Q24.7 243.7 31.1 244.4Q24.7 245.1 24 251.5Q23.2 245.1 16.8 244.4Q23.2 243.7 24 237.3Z" fill="#fff" opacity=".8"/></g>' +
    '<g class="snap-stone" transform="rotate(-10 51 236)">' +
    '<ellipse cx="51" cy="236" rx="21.6" ry="28.8" fill="#ff3424" opacity=".42" filter="url(#gt-glow)"/>' +
    '<rect x="36.7" y="214.8" width="28.6" height="42.4" rx="12" fill="#5a0402" opacity=".9"/>' +
    '<rect x="37.5" y="216" width="27" height="40" rx="11.3" fill="url(#gt-red)"/>' +
    '<ellipse cx="51.8" cy="239.2" rx="7.6" ry="12" fill="#ffe0d8" opacity=".5" filter="url(#gt-soft)"/>' +
    '<rect x="38.3" y="217.2" width="25.4" height="37.6" rx="10.7" fill="url(#gt-glass)"/>' +
    '<rect x="42.1" y="222.8" width="17.8" height="26.4" rx="7.5" fill="none" stroke="#ffe0d8" stroke-opacity=".28" stroke-width=".8"/>' +
    '<path d="M41.3 231.2Q41.8 220 49.4 219.2" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.4" stroke-linecap="round"/>' +
    '<circle cx="56.9" cy="247.2" r="1.2" fill="#fff" opacity=".5"/>' +
    '<path d="M47.8 216.7Q48.9 226.9 59.1 228Q48.9 229.1 47.8 239.3Q46.6 229.1 36.4 228Q46.6 226.9 47.8 216.7Z" fill="#fff" opacity=".8"/></g>' +
    '<g class="snap-stone" transform="rotate(-7 93 216)">' +
    '<ellipse cx="93" cy="216" rx="27.2" ry="31.7" fill="#2f8cff" opacity=".42" filter="url(#gt-glow)"/>' +
    '<rect x="75" y="192.7" width="36" height="46.6" rx="15.1" fill="#04195a" opacity=".9"/>' +
    '<rect x="76" y="194" width="34" height="44" rx="14.3" fill="url(#gt-blue)"/>' +
    '<ellipse cx="94" cy="219.5" rx="9.5" ry="13.2" fill="#e0f4ff" opacity=".5" filter="url(#gt-soft)"/>' +
    '<rect x="77" y="195.3" width="32" height="41.4" rx="13.4" fill="url(#gt-glass)"/>' +
    '<rect x="81.8" y="201.5" width="22.4" height="29" rx="9.4" fill="none" stroke="#e0f4ff" stroke-opacity=".28" stroke-width=".8"/>' +
    '<path d="M80.8 210.7Q81.4 198.4 91 197.5" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.7" stroke-linecap="round"/>' +
    '<circle cx="100.5" cy="228.3" r="1.5" fill="#fff" opacity=".5"/>' +
    '<path d="M88.9 192.9Q90.3 205.8 103.2 207.2Q90.3 208.6 88.9 221.5Q87.5 208.6 74.6 207.2Q87.5 205.8 88.9 192.9Z" fill="#fff" opacity=".8"/></g>' +
    '<g class="snap-stone" transform="rotate(-5 137 195)">' +
    '<ellipse cx="137" cy="195" rx="30.4" ry="30.2" fill="#a947ff" opacity=".42" filter="url(#gt-glow)"/>' +
    '<rect x="116.9" y="172.7" width="40.3" height="44.5" rx="16.9" fill="#2e0459" opacity=".9"/>' +
    '<rect x="118" y="174" width="38" height="42" rx="16" fill="url(#gt-purple)"/>' +
    '<ellipse cx="138.1" cy="198.4" rx="10.6" ry="12.6" fill="#f6e2ff" opacity=".5" filter="url(#gt-soft)"/>' +
    '<rect x="119.1" y="175.3" width="35.7" height="39.5" rx="15" fill="url(#gt-glass)"/>' +
    '<rect x="124.5" y="181.1" width="25.1" height="27.7" rx="10.5" fill="none" stroke="#f6e2ff" stroke-opacity=".28" stroke-width=".8"/>' +
    '<path d="M123.3 190Q124.1 178.2 134.7 177.4" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.9" stroke-linecap="round"/>' +
    '<circle cx="145.4" cy="206.8" r="1.7" fill="#fff" opacity=".5"/>' +
    '<path d="M132.4 170.6Q134 185 148.4 186.6Q134 188.2 132.4 202.6Q130.8 188.2 116.5 186.6Q130.8 185 132.4 170.6Z" fill="#fff" opacity=".8"/></g>' +
    '<g class="snap-stone" transform="rotate(-4 88 296)">' +
    '<ellipse cx="88" cy="296" rx="35.2" ry="41.8" fill="#ffdc18" opacity=".42" filter="url(#gt-glow)"/>' +
    '<rect x="64.7" y="265.3" width="46.6" height="61.5" rx="21.5" fill="#6e4800" opacity=".9"/>' +
    '<rect x="66" y="267" width="44" height="58" rx="20.2" fill="url(#gt-yellow)"/>' +
    '<ellipse cx="89.3" cy="300.6" rx="12.3" ry="17.4" fill="#fffce0" opacity=".5" filter="url(#gt-soft)"/>' +
    '<rect x="67.3" y="268.7" width="41.4" height="54.5" rx="19" fill="url(#gt-glass)"/>' +
    '<rect x="73.5" y="276.9" width="29" height="38.3" rx="13.4" fill="none" stroke="#fffce0" stroke-opacity=".28" stroke-width=".8"/>' +
    '<path d="M72.2 289Q73 272.8 85.4 271.6" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2.2" stroke-linecap="round"/>' +
    '<circle cx="97.7" cy="312.2" r="2" fill="#fff" opacity=".5"/>' +
    '<path d="M82.7 265.9Q84.6 282.6 101.2 284.4Q84.6 286.2 82.7 302.9Q80.9 286.2 64.2 284.4Q80.9 282.6 82.7 265.9Z" fill="#fff" opacity=".8"/></g>' +
    '<g class="snap-stone" transform="rotate(-6 243 282)">' +
    '<ellipse cx="243" cy="282" rx="30.4" ry="43.2" fill="#22d966" opacity=".42" filter="url(#gt-glow)"/>' +
    '<rect x="222.9" y="250.2" width="40.3" height="63.6" rx="18.5" fill="#033d1a" opacity=".9"/>' +
    '<rect x="224" y="252" width="38" height="60" rx="17.5" fill="url(#gt-green)"/>' +
    '<ellipse cx="244.1" cy="286.8" rx="10.6" ry="18" fill="#dcffe6" opacity=".5" filter="url(#gt-soft)"/>' +
    '<rect x="225.1" y="253.8" width="35.7" height="56.4" rx="16.4" fill="url(#gt-glass)"/>' +
    '<rect x="230.5" y="262.2" width="25.1" height="39.6" rx="11.5" fill="none" stroke="#dcffe6" stroke-opacity=".28" stroke-width=".8"/>' +
    '<path d="M229.3 274.8Q230.1 258 240.7 256.8" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.9" stroke-linecap="round"/>' +
    '<circle cx="251.4" cy="298.8" r="1.7" fill="#fff" opacity=".5"/>' +
    '<path d="M238.4 254Q240 268.4 254.4 270Q240 271.6 238.4 286Q236.8 271.6 222.5 270Q236.8 268.4 238.4 254Z" fill="#fff" opacity=".8"/></g></svg>';
  var FINGER = { x: 134, y: 206, len: [82, 50, 52] };   // base of the raised finger, plate lengths
  var POSES = {   // lean of the raised finger, how far each of its plates has folded towards the palm, thumb joint angles (degrees)
    ready: { lean: -2, fold: [3, 8, 12], thumb: [-8, -98] },
    press: { lean: 0, fold: [10, 20, 26], thumb: [-10, -103] },     // squeeze before the snap
    snapped: { lean: 2, fold: [100, 195, 265], thumb: [-22, -52] }   // finger in the palm, thumb flicked up
  };

  /* ------------------------------------------------------------------ the intro */
  root.classList.add('snap-active', 'snap-used');
  var el = d.createElement('div');
  el.id = 'snap';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'Intro: snap to enter the portfolio');
  el.innerHTML =
    '<div class="snap-bg" aria-hidden="true"></div>' +
    '<div class="snap-stage">' +
      '<p class="snap-eyebrow">Dark Knight Developer</p>' +
      '<p class="snap-name">Shiva Prasad Sarkar</p>' +
      '<button type="button" class="snap-btn" aria-label="Snap to enter the portfolio">' + GAUNTLET + '</button>' +
      '<p class="snap-hint" aria-hidden="true"><span class="snap-hint-mouse">Click to snap</span><span class="snap-hint-touch">Tap to snap</span></p>' +
    '</div>' +
    '<span class="snap-flash" aria-hidden="true"></span><span class="snap-spark" aria-hidden="true"></span>' +
    '<div class="snap-dust" aria-hidden="true"></div>';
  d.body.insertBefore(el, d.body.firstChild);
  var stage = el.querySelector('.snap-stage'), btn = el.querySelector('.snap-btn');
  var flash = el.querySelector('.snap-flash'), spark = el.querySelector('.snap-spark'), dust = el.querySelector('.snap-dust');

  var state = 'idle';
  el.addEventListener('click', snap);
  d.addEventListener('keydown', onKey, true);
  function onKey(e) {
    if (state !== 'idle') return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); snap(); }
    else if (e.key === 'Escape') { e.preventDefault(); state = 'skipping'; fadeOut(); }
    else if (e.key === 'Tab') { e.preventDefault(); btn.focus(); }   // nothing behind the intro is reachable yet
  }

  function snap() {
    if (state !== 'idle') return;
    state = 'snapping';
    context();   // made inside the click, so the browser lets it play a moment later
    var tip = d.getElementById('gt-contact').getBoundingClientRect();
    place(flash, tip); place(spark, tip);
    el.classList.add('is-pressing');
    if (reduced) { pose(POSES.snapped); playSnap(); window.setTimeout(fadeOut, 300); return; }
    tween(POSES.ready, POSES.press, 190, function (k) { return k * k * (3 - 2 * k); }, function () {
      playSnap();
      el.classList.add('is-snapping');
      tween(POSES.press, POSES.snapped, 85, function (k) { return k * k; }, function () {
        window.setTimeout(turnToDust, 430);   // a beat after the snap, as in the film
      });
    });
  }

  function place(node, r) {
    node.style.left = (r.left + r.width / 2) + 'px';
    node.style.top = (r.top + r.height / 2) + 'px';
  }

  function pose(p) {
    var Y = FINGER.y, yb = FINGER.y;
    for (var i = 0; i < FINGER.len.length; i++) {
      var g = d.getElementById('gt-f-' + i), c = Math.cos(p.fold[i] * Math.PI / 180);
      if (g) {
        g.setAttribute('transform', 'matrix(1 0 0 ' + c.toFixed(4) + ' 0 ' + (Y - c * yb).toFixed(2) + ')');
        g.setAttribute('visibility', c < 0 ? 'hidden' : 'visible');   // pointing down: behind the hand
      }
      Y -= FINGER.len[i] * c; yb -= FINGER.len[i];
    }
    var f = d.getElementById('gt-f');
    if (f) f.setAttribute('transform', 'rotate(' + p.lean.toFixed(2) + ' ' + FINGER.x + ' ' + FINGER.y + ')');
    bend('gt-thumb', p.thumb);
  }
  function bend(id, angles) {
    for (var i = 0; i < angles.length; i++) {
      var g = d.getElementById(id + '-' + i);
      if (g) g.setAttribute('transform', 'rotate(' + (i ? angles[i] - angles[i - 1] : angles[0]).toFixed(2) + ' ' + g.getAttribute('data-pivot') + ')');
    }
  }
  function tween(from, to, ms, ease, then) {
    var t0 = null;
    function mix(a, b, k) { return a.map(function (v, i) { return v + (b[i] - v) * k; }); }
    function frame(now) {
      if (t0 === null) t0 = now;
      var k = Math.min(1, (now - t0) / ms), e = ease(k);
      pose({ lean: from.lean + (to.lean - from.lean) * e, fold: mix(from.fold, to.fold, e), thumb: mix(from.thumb, to.thumb, e) });
      if (k < 1) window.requestAnimationFrame(frame); else then();
    }
    window.requestAnimationFrame(frame);
  }

  function turnToDust() {
    var shots = measure();
    picture(stage.querySelector('.snap-btn svg'), function (image) {
      var longest = 0;
      try { longest = shatterAll(shots, image); } catch (e) { longest = 0; }   // e.g. a canvas the browser will not read back
      if (!longest) { fadeOut(); return; }
      el.classList.add('is-dusting');
      reveal();
      playWhoosh(longest / 1000);
      window.setTimeout(done, longest + 80);
    });
  }

  // the gauntlet as an image, in the pose it has now (null if the browser cannot make one quickly)
  function picture(svg, then) {
    var image = new Image(), called = false;
    function finish(ok) { if (!called) { called = true; then(ok ? image : null); } }
    image.onload = function () { finish(true); };
    image.onerror = function () { finish(false); };
    window.setTimeout(function () { finish(false); }, 700);
    try { image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg)); } catch (e) { finish(false); }
  }

  function fadeOut() { reveal(); el.classList.add('is-gone'); window.setTimeout(done, 320); }

  function reveal() {
    if (SNAP.revealed) return;
    SNAP.revealed = true;
    el.classList.add('is-revealing');
    root.classList.remove('snap-active');
    var ev;
    try { ev = new CustomEvent('snap:reveal'); } catch (e) { ev = d.createEvent('CustomEvent'); ev.initCustomEvent('snap:reveal', false, false, null); }
    d.dispatchEvent(ev);
  }

  function done() {
    state = 'done';
    d.removeEventListener('keydown', onKey, true);
    if (el.parentNode) el.parentNode.removeChild(el);
  }

  /* ------------------------------------------------------------------ dust */
  function measure() {
    var shots = [];
    var nodes = stage.querySelectorAll('.snap-eyebrow, .snap-name, .snap-hint span, .snap-btn svg');
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i], svg = node.tagName.toLowerCase() === 'svg', r;
      if (svg) r = node.getBoundingClientRect();
      else { var range = d.createRange(); range.selectNodeContents(node); r = range.getBoundingClientRect(); }   // the glyphs' own box
      if (r.width && r.height) shots.push({ node: node, svg: svg, rect: r });
    }
    return shots;
  }

  function canvasFor(box, scale) {
    var c = d.createElement('canvas');
    c.width = Math.max(1, Math.ceil(box.width * scale));
    c.height = Math.max(1, Math.ceil(box.height * scale));
    return c;
  }

  function drawText(node, r, scale) {
    var cs = window.getComputedStyle(node);
    var text = cs.textTransform === 'uppercase' ? node.textContent.toUpperCase() : node.textContent;
    var size = parseFloat(cs.fontSize), pad = Math.ceil(size * 0.3);
    var box = { left: r.left - pad, top: r.top - pad, width: r.width + 2 * pad, height: r.height + 2 * pad };
    var c = canvasFor(box, scale), ctx = c.getContext('2d');
    ctx.scale(scale, scale);
    ctx.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
    ctx.fillStyle = cs.color;
    ctx.textBaseline = 'alphabetic';
    var y = pad + (ctx.measureText(text).fontBoundingBoxAscent || size * 0.8);   // the glyph box starts at the font's ascent
    var spacing = parseFloat(cs.letterSpacing) || 0;
    if ('letterSpacing' in ctx) {
      ctx.letterSpacing = spacing + 'px';
      ctx.fillText(text, pad, y);
    } else {
      for (var i = 0, x = pad; i < text.length; i++) { ctx.fillText(text[i], x, y); x += ctx.measureText(text[i]).width + spacing; }
    }
    return { canvas: c, box: box };
  }

  function drawImage(image, r, scale) {
    if (!image) return null;
    var pad = 4;
    var box = { left: r.left - pad, top: r.top - pad, width: r.width + 2 * pad, height: r.height + 2 * pad };
    var c = canvasFor(box, scale), ctx = c.getContext('2d');
    ctx.scale(scale, scale);
    ctx.drawImage(image, pad, pad, r.width, r.height);
    return { canvas: c, box: box };
  }

  function shatterAll(shots, image) {
    var scale = Math.min(window.devicePixelRatio || 1, 1.5), vw = window.innerWidth || 1, longest = 0;
    shots.forEach(function (s) {
      var part = s.svg ? drawImage(image, s.rect, scale) : drawText(s.node, s.rect, scale);
      if (part) longest = Math.max(longest, shatter(part, scale, vw));
    });
    return longest;
  }

  function shatter(part, scale, vw) {
    var src = part.canvas, box = part.box, w = src.width, h = src.height;
    var pixels = src.getContext('2d').getImageData(0, 0, w, h).data;
    var layers = [], i;
    for (i = 0; i < LAYERS; i++) layers.push(src.getContext('2d').createImageData(w, h));
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var p = (y * w + x) * 4;
        if (!pixels[p + 3]) continue;
        var across = (box.left + x / scale) / vw;   // 0 at the left edge of the screen, 1 at the right
        var l = Math.floor(LAYERS * (Math.random() + 2 * across) / 3);
        var t = layers[l < 0 ? 0 : l >= LAYERS ? LAYERS - 1 : l].data;
        t[p] = pixels[p]; t[p + 1] = pixels[p + 1]; t[p + 2] = pixels[p + 2]; t[p + 3] = pixels[p + 3];
      }
    }
    var longest = 0;
    for (i = 0; i < LAYERS; i++) {
      var c = canvasFor(box, scale);
      c.getContext('2d').putImageData(layers[i], 0, 0);
      c.style.width = box.width + 'px';
      c.style.height = box.height + 'px';
      dust.appendChild(c);
      var delay = 30 + i * 60 + Math.random() * 60, dur = 1100 + Math.random() * 700;
      drift(c, box, delay, dur);
      longest = Math.max(longest, delay + dur);
    }
    return longest;
  }

  function drift(c, box, delay, dur) {
    var dx = 60 + Math.random() * 120, dy = -(25 + Math.random() * 95);
    var turn = (Math.random() - 0.4) * Math.min(32, 3000 / box.width);   // wide lines barely turn, the gauntlet tumbles
    var from = 'translate(' + box.left + 'px,' + box.top + 'px)';
    var to = 'translate(' + (box.left + dx) + 'px,' + (box.top + dy) + 'px) rotate(' + turn + 'deg)';
    c.style.transform = from;
    if (!c.animate) { c.style.transition = 'transform ' + dur + 'ms ease-out ' + delay + 'ms, opacity ' + dur + 'ms ease-in ' + delay + 'ms'; void c.offsetWidth; c.style.transform = to; c.style.opacity = '0'; return; }
    c.animate([{ transform: from }, { transform: to }], { duration: dur, delay: delay, easing: 'cubic-bezier(.25,.6,.35,1)', fill: 'both' });
    c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur, delay: delay, easing: 'ease-in', fill: 'both' });
  }

  /* ------------------------------------------------------------------ sound (made here, no audio files) */
  var audio = null;
  function context() {
    if (audio) return audio;
    var AC = window.AudioContext || window.webkitAudioContext;
    try { audio = AC ? new AC() : null; } catch (e) { audio = null; }
    return audio;
  }
  function noise(ctx, seconds) {
    var buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate), data = buf.getChannelData(0);
    for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }
  function playSnap() {   // a very short, bright burst of noise plus a tiny pop
    var ctx = context();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') ctx.resume();
      var t = ctx.currentTime + 0.01;
      var src = ctx.createBufferSource(), band = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = noise(ctx, 0.12);
      band.type = 'bandpass'; band.frequency.value = 2600; band.Q.value = 1.4;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.9, t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      src.connect(band); band.connect(g); g.connect(ctx.destination);
      src.start(t); src.stop(t + 0.12);
      var pop = ctx.createOscillator(), pg = ctx.createGain();
      pop.frequency.setValueAtTime(1800, t);
      pop.frequency.exponentialRampToValueAtTime(600, t + 0.04);
      pg.gain.setValueAtTime(0.25, t);
      pg.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      pop.connect(pg); pg.connect(ctx.destination);
      pop.start(t); pop.stop(t + 0.06);
    } catch (e) { /* no sound, no problem */ }
  }
  function playWhoosh(seconds) {   // filtered noise that swells and drifts left to right with the dust
    var ctx = audio;
    if (!ctx) return;
    try {
      var t = ctx.currentTime + 0.02;
      var src = ctx.createBufferSource(), band = ctx.createBiquadFilter(), g = ctx.createGain(), out = g;
      src.buffer = noise(ctx, seconds);
      band.type = 'bandpass'; band.Q.value = 0.9;
      band.frequency.setValueAtTime(350, t);
      band.frequency.exponentialRampToValueAtTime(1600, t + seconds * 0.35);
      band.frequency.exponentialRampToValueAtTime(500, t + seconds);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.22, t + seconds * 0.3);
      g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
      src.connect(band); band.connect(g);
      if (ctx.createStereoPanner) {
        out = ctx.createStereoPanner();
        out.pan.setValueAtTime(-0.5, t);
        out.pan.linearRampToValueAtTime(0.6, t + seconds);
        g.connect(out);
      }
      out.connect(ctx.destination);
      src.start(t); src.stop(t + seconds);
    } catch (e) { /* no sound, no problem */ }
  }
})();
