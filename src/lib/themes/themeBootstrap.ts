import { WINDOWS_APPEARANCE } from './stylePresets';
import { CORNER_PRESETS, FONT_STACKS } from './customization';

/**
 * Pre-paint inline bootstrap script executed in <head> before hydration
 * to prevent any flash of wrong theme, look/style, or font scale.
 */
export const THEME_BOOTSTRAP_SCRIPT = `try{
  var m = localStorage.getItem('airsend_theme') || 'dark';
  var raw = localStorage.getItem('airsend_general_settings');
  var gs = raw ? JSON.parse(raw) : (/Windows/.test(navigator.userAgent) ? ${JSON.stringify(WINDOWS_APPEARANCE)} : {});
  var root = document.documentElement;
  function parseMin(hhmm, fb) {
    var p = String(hhmm || fb).split(':');
    var h = parseInt(p[0], 10), mn = parseInt(p[1], 10);
    return (isNaN(h) || isNaN(mn)) ? 0 : h * 60 + mn;
  }
  var isDark = true;
  if (m === 'light') isDark = false;
  else if (m === 'system') isDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)').matches : true;
  else if (m === 'scheduled') {
    var now = new Date();
    var cur = now.getHours() * 60 + now.getMinutes();
    var l = parseMin(gs.scheduleLightStart, '07:00');
    var d = parseMin(gs.scheduleDarkStart, '19:00');
    isDark = l < d ? (cur < l || cur >= d) : (cur >= d && cur < l);
  }
  if (isDark) root.classList.add('dark'); else root.classList.remove('dark');
  root.style.colorScheme = isDark ? 'dark' : 'light';
  var lightThemes = {'default-light':1,'sepia-light':1,'hc-light':1,'fluent-light':1,'apple-light':1,'google-light':1,'outlook-light':1,'proton-light':1,'catppuccin-latte':1,'solarized-light':1,'github-light':1};
  var ct = gs.colorTheme || (isDark ? 'default-dark' : 'default-light');
  var ctDark = !lightThemes[ct];
  if (ctDark !== isDark) ct = isDark ? 'default-dark' : 'default-light';
  root.dataset.theme = ct;
  root.dataset.style = gs.designStyle || 'default';
  root.dataset.surface = gs.surfaceEffect || 'solid';
  root.dataset.fontSize = gs.fontSize || 'medium';
  var ff = (!gs.fontFamily || gs.fontFamily === 'system') ? 'auto' : String(gs.fontFamily);
  root.dataset.fontFamily = ff;
  var own = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  var stacks = ${JSON.stringify(FONT_STACKS)};
  var font = null;
  if (ff === 'custom') {
    var cf = String(gs.customFontFamily || '').replace(/[^\\p{L}\\p{N} ,'"_-]/gu, '').trim().slice(0, 200);
    if ((cf.split('"').length % 2) === 0) cf = cf.split('"').join('');
    if ((cf.split("'").length % 2) === 0) cf = cf.split("'").join('');
    if (cf) font = cf + ', ' + stacks.native;
  } else if (own(stacks, ff)) font = stacks[ff];
  if (font) root.style.setProperty('--font-user', font);
  var cp = ${JSON.stringify(CORNER_PRESETS)};
  var corners = own(cp, gs.cornerStyle) ? cp[gs.cornerStyle] : null;
  root.dataset.corners = corners ? gs.cornerStyle : 'auto';
  if (corners) for (var k in corners) root.style.setProperty(k, corners[k]);
  root.dataset.selection = gs.selectionStyle || 'auto';
  root.dataset.listLayout = gs.listLayout || 'auto';
  root.dataset.lineHeight = gs.lineHeight || 'normal';
  root.dataset.density = gs.density || 'comfortable';
  root.dataset.reduceMotion = (gs.reduceMotion || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) ? 'true' : 'false';
  root.dataset.highContrast = gs.highContrast ? 'true' : 'false';
  if (gs.accentColor && /^#[0-9a-fA-F]{6}$/.test(gs.accentColor)) {
    root.style.setProperty('--accent', gs.accentColor);
    root.style.setProperty('--accent-color', gs.accentColor);
  }
  var tv = JSON.parse(localStorage.getItem('airsend_theme_vars') || 'null');
  if (tv && tv.isDark === isDark && tv.vars) {
    root.dataset.theme = tv.theme;
    for (var v in tv.vars) if (v.indexOf('--') === 0) root.style.setProperty(v, tv.vars[v]);
  }
}catch(_){}`;
