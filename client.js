window.__ModuleLoader__.load({
  id: 'dsh-smart-course',
  factory(require) {
    const React = require('react')
    const ReactDOM = require('react-dom')
    const h = React.createElement
    const { useState, useEffect, useRef, useCallback, useMemo } = React

    const API = '/api/smart-course'
    const UI_KEY = 'dsh-smart-course:ui:v2'
    const MAX_UPLOAD = 20 * 1024 * 1024
    const EXTENSIONS = ['pdf', 'docx', 'txt', 'md', 'markdown']
    const MODE_LABEL = { study: '自学', teach: '教学' }
    const TYPE_LABEL = {
      single: '单项选择题', multiple: '多项选择题', truefalse: '判断题',
      fill: '填空题', short: '简答题', essay: '论述题',
    }
    const TYPE_SHORT = { single: '单选', multiple: '多选', truefalse: '判断', fill: '填空', short: '简答', essay: '论述' }
    const DIFFICULTY_LABEL = { basic: '基础', medium: '适中', advanced: '挑战' }
    const OFFLINE_TYPES = new Set(['fill', 'short', 'essay'])
    const ARTIFACT_LABEL = { plan: '规划', guide: '学习讲义', lesson: '教案', exam: '试卷' }
    const TONE_VARS = ['blue', 'teal', 'amber', 'violet', 'rose', 'green']

    const CSS = `
.sc-root, .sc-modal-backdrop, .sc-print-overlay, .sc-toast {
  --sc-accent: #4263eb; --sc-accent-text: #3554d1; --sc-accent-soft: rgba(66, 99, 235, .085);
  --sc-primary: #4263eb; --sc-primary-hover: #3452d4; --sc-primary-soft: rgba(66, 99, 235, .12);
  --sc-violet: #6b52d9; --sc-violet-soft: rgba(107, 82, 217, .1);
  --sc-green: #147a59; --sc-green-soft: rgba(20, 122, 89, .095);
  --sc-amber: #9a6408; --sc-amber-soft: rgba(204, 143, 42, .13);
  --sc-red: #c0392b; --sc-red-soft: rgba(192, 57, 43, .09);
  --sc-bg: var(--dsw-alias-bg-base, #fff); --sc-surface: var(--dsw-alias-bg-layer-2, #fff);
  --sc-raised: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-2, #fff));
  --sc-muted: var(--dsw-alias-bg-module-platform, #f4f6f8);
  --sc-border: var(--dsw-alias-border-l2, #e4e7ec); --sc-border-strong: var(--dsw-alias-border-l3, #d2d7e0);
  --sc-text: var(--dsw-alias-label-primary, #171b24); --sc-text-2: var(--dsw-alias-label-secondary, #525b69);
  --sc-text-3: var(--dsw-alias-label-tertiary, #838b99);
  --sc-hover: var(--dsw-alias-interactive-bg-hover, rgba(20, 30, 60, .045));
  --sc-danger: var(--dsw-alias-state-error-primary, #c0392b);
  --sc-shadow: 0 1px 2px rgba(15, 23, 42, .035);
  --sc-shadow-md: 0 8px 28px rgba(25, 35, 70, .09);
  --sc-shadow-lg: 0 24px 70px rgba(15, 23, 42, .22);
  --sc-focus: var(--dsw-focus-ring-color, #4263eb);
}
@media (prefers-color-scheme: dark) {
  .sc-root, .sc-modal-backdrop, .sc-print-overlay, .sc-toast {
    --sc-accent: #8ea4ff; --sc-accent-text: #a7b8ff; --sc-accent-soft: rgba(126, 150, 255, .14);
    --sc-primary: #5673f4; --sc-primary-hover: #6882f8; --sc-primary-soft: rgba(126, 150, 255, .18);
    --sc-violet: #b2a0ff; --sc-violet-soft: rgba(160, 140, 255, .14);
    --sc-green: #63c7a1; --sc-green-soft: rgba(80, 190, 150, .13);
    --sc-amber: #e2b765; --sc-amber-soft: rgba(220, 165, 75, .14);
    --sc-red: #ff8a7d; --sc-red-soft: rgba(235, 100, 86, .14);
    --sc-shadow: 0 1px 2px rgba(0, 0, 0, .18); --sc-shadow-md: 0 10px 32px rgba(0, 0, 0, .28);
  }
}
.sc-root { height: 100%; overflow-y: auto; overflow-x: hidden; background: var(--sc-bg); color: var(--sc-text); font-family: var(--dsw-font-family, Inter, "PingFang SC", "Microsoft YaHei", sans-serif); font-size: 14px; line-height: 1.55; -webkit-font-smoothing: antialiased; position: relative; }
.sc-root *, .sc-modal-backdrop *, .sc-print-overlay * { box-sizing: border-box; }
.sc-modal-backdrop, .sc-toast, .sc-print-overlay { font-family: var(--dsw-font-family, Inter, "PingFang SC", "Microsoft YaHei", sans-serif); color: var(--sc-text); line-height: 1.55; -webkit-font-smoothing: antialiased; }
.sc-root button, .sc-root input, .sc-root textarea, .sc-root select, .sc-modal-backdrop button, .sc-modal-backdrop input, .sc-modal-backdrop textarea, .sc-modal-backdrop select, .sc-print-overlay button { font: inherit; }
.sc-root button:focus-visible, .sc-modal-backdrop button:focus-visible, .sc-print-overlay button:focus-visible, .sc-root input:focus-visible, .sc-root textarea:focus-visible, .sc-modal-backdrop input:focus-visible, .sc-modal-backdrop textarea:focus-visible { outline: 2px solid var(--sc-focus); outline-offset: 2px; }
.sc-root ::selection { background: rgba(66, 99, 235, .2); }
.sc-topbar { position: sticky; top: 0; z-index: 30; height: 58px; border-bottom: 1px solid var(--sc-border); background: color-mix(in srgb, var(--sc-bg) 90%, transparent); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); }
.sc-topbar-inner { max-width: 1120px; height: 100%; margin: 0 auto; padding: 0 32px; display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.sc-brand { display: inline-flex; align-items: center; gap: 10px; border: 0; background: transparent; padding: 4px 2px; color: var(--sc-text); cursor: pointer; border-radius: 10px; }
.sc-logo { width: 31px; height: 31px; border-radius: 10px; background: linear-gradient(145deg, #283f9e 0%, #4d6df3 70%, #7d95ff 100%); color: #fff; display: grid; place-items: center; box-shadow: 0 4px 12px rgba(54, 82, 212, .3), inset 0 1px 0 rgba(255, 255, 255, .22); flex: 0 0 auto; }
.sc-brand-copy { display: flex; flex-direction: column; align-items: flex-start; line-height: 1.15; }
.sc-brand-copy strong { font-size: 15.5px; font-weight: 680; letter-spacing: .01em; }
.sc-brand-copy small { font-size: 10px; color: var(--sc-text-3); letter-spacing: .08em; margin-top: 3px; }
.sc-top-actions { display: flex; align-items: center; gap: 8px; min-width: 0; }
.sc-ai-chip { height: 32px; max-width: 280px; display: inline-flex; align-items: center; gap: 7px; border: 1px solid var(--sc-border); border-radius: 99px; background: var(--sc-surface); color: var(--sc-text-2); padding: 0 12px; font-size: 12px; cursor: pointer; transition: border-color .15s, background .15s; white-space: nowrap; }
.sc-ai-chip:hover { border-color: var(--sc-border-strong); background: var(--sc-muted); }
.sc-ai-chip .sc-ai-dot { width: 7px; height: 7px; border-radius: 50%; flex: 0 0 auto; background: var(--sc-text-3); }
.sc-ai-chip.is-online .sc-ai-dot { background: #1ca673; box-shadow: 0 0 0 3px rgba(28, 166, 115, .13); }
.sc-ai-chip.is-offline .sc-ai-dot { background: #d09535; box-shadow: 0 0 0 3px rgba(208, 149, 53, .14); }
.sc-ai-chip .sc-ai-name { overflow: hidden; text-overflow: ellipsis; max-width: 148px; color: var(--sc-text); font-weight: 550; }
.sc-ai-chip svg { flex: 0 0 auto; opacity: .62; }
.sc-page { max-width: 1120px; margin: 0 auto; padding: 0 32px 72px; }
.sc-loading { min-height: 60vh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; color: var(--sc-text-2); }
.sc-loading-mark { width: 46px; height: 46px; border-radius: 15px; display: grid; place-items: center; color: white; background: linear-gradient(145deg, #2a429e, #5370f1); box-shadow: 0 10px 26px rgba(54, 82, 212, .25); animation: sc-float 2.4s ease-in-out infinite; }
@keyframes sc-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
@keyframes sc-spin { to { transform: rotate(360deg); } }
@keyframes sc-pulse { 0%, 80%, 100% { opacity: .25; transform: translateY(0); } 40% { opacity: 1; transform: translateY(-3px); } }
.sc-spinner { width: 14px; height: 14px; flex: 0 0 auto; border-radius: 50%; border: 2px solid currentColor; border-right-color: transparent; animation: sc-spin .8s linear infinite; display: inline-block; opacity: .85; }
.sc-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 36px; padding: 0 14px; border-radius: 10px; border: 1px solid transparent; font-size: 13.5px; font-weight: 560; line-height: 1; cursor: pointer; transition: background .15s, border-color .15s, color .15s, box-shadow .15s, transform .15s; white-space: nowrap; user-select: none; text-decoration: none; }
.sc-btn:hover { transform: translateY(-.5px); }
.sc-btn:active { transform: translateY(0); }
.sc-btn:disabled { opacity: .52; cursor: not-allowed; transform: none !important; }
.sc-btn-primary { background: var(--sc-primary); color: #fff; box-shadow: 0 5px 14px rgba(66, 99, 235, .23), inset 0 1px 0 rgba(255, 255, 255, .16); }
.sc-btn-primary:hover { background: var(--sc-primary-hover); }
.sc-btn-secondary { background: var(--sc-surface); color: var(--sc-text); border-color: var(--sc-border-strong); box-shadow: var(--sc-shadow); }
.sc-btn-secondary:hover { background: var(--sc-muted); }
.sc-btn-ghost { background: transparent; color: var(--sc-text-2); }
.sc-btn-ghost:hover { background: var(--sc-hover); color: var(--sc-text); }
.sc-btn-soft { background: var(--sc-accent-soft); color: var(--sc-accent-text); }
.sc-btn-soft:hover { background: var(--sc-primary-soft); }
.sc-btn-danger { background: var(--sc-red); color: #fff; }
.sc-btn-danger:hover { filter: brightness(.94); }
.sc-btn-danger-ghost { background: transparent; color: var(--sc-red); }
.sc-btn-danger-ghost:hover { background: var(--sc-red-soft); }
.sc-btn-sm { height: 30px; padding: 0 10px; border-radius: 8px; font-size: 12.5px; gap: 5px; }
.sc-btn-lg { height: 44px; padding: 0 20px; border-radius: 12px; font-size: 14.5px; gap: 8px; }
.sc-btn-icon { width: 32px; padding: 0; }
.sc-btn.is-done { background: var(--sc-green-soft); color: var(--sc-green); }
.sc-badge { display: inline-flex; align-items: center; gap: 4px; height: 22px; padding: 0 8px; border-radius: 6px; font-size: 11.5px; font-weight: 600; line-height: 1; white-space: nowrap; background: var(--sc-muted); color: var(--sc-text-2); }
.sc-badge-blue { background: var(--sc-accent-soft); color: var(--sc-accent-text); }
.sc-badge-violet { background: var(--sc-violet-soft); color: var(--sc-violet); }
.sc-badge-green { background: var(--sc-green-soft); color: var(--sc-green); }
.sc-badge-amber { background: var(--sc-amber-soft); color: var(--sc-amber); }
.sc-badge-red { background: var(--sc-red-soft); color: var(--sc-red); }
.sc-badge-outline { background: transparent; border: 1px solid var(--sc-border); color: var(--sc-text-2); }
.sc-badge-dot { width: 5px; height: 5px; border-radius: 50%; background: currentColor; }
.sc-callout { display: flex; align-items: flex-start; gap: 9px; padding: 10px 12px; border-radius: 11px; font-size: 12.5px; line-height: 1.6; border: 1px solid transparent; margin-bottom: 12px; }
.sc-callout > svg { flex: 0 0 auto; margin-top: 2px; }
.sc-callout-body { flex: 1; min-width: 0; }
.sc-callout-warn { background: var(--sc-amber-soft); color: var(--sc-amber); border-color: color-mix(in srgb, var(--sc-amber) 16%, transparent); }
.sc-callout-error { background: var(--sc-red-soft); color: var(--sc-red); border-color: color-mix(in srgb, var(--sc-red) 18%, transparent); }
.sc-callout-info { background: var(--sc-accent-soft); color: var(--sc-accent-text); }
.sc-callout-success { background: var(--sc-green-soft); color: var(--sc-green); }
.sc-callout strong { font-weight: 650; }
.sc-hero { position: relative; overflow: hidden; display: grid; grid-template-columns: minmax(0, 1.16fr) minmax(260px, .84fr); align-items: center; gap: 24px; margin-top: 24px; padding: 40px 42px 38px; border-radius: 24px; border: 1px solid var(--sc-border); background: radial-gradient(620px 260px at 92% 4%, rgba(88, 115, 247, .19), transparent 68%), radial-gradient(480px 300px at 2% 112%, rgba(211, 159, 65, .15), transparent 72%), var(--sc-surface); box-shadow: var(--sc-shadow); }
.sc-hero::after { content: ""; position: absolute; inset: 0; pointer-events: none; opacity: .3; background-image: radial-gradient(rgba(55, 80, 160, .22) .6px, transparent .6px); background-size: 18px 18px; mask-image: linear-gradient(110deg, transparent 20%, #000 100%); -webkit-mask-image: linear-gradient(110deg, transparent 20%, #000 100%); }
.sc-hero > * { position: relative; z-index: 1; }
.sc-eyebrow { display: inline-flex; align-items: center; gap: 6px; color: var(--sc-accent-text); font-size: 11.5px; font-weight: 660; letter-spacing: .09em; margin-bottom: 13px; }
.sc-hero h1 { margin: 0; font-size: clamp(27px, 3.1vw, 39px); line-height: 1.26; letter-spacing: -.025em; font-weight: 720; max-width: 520px; text-wrap: balance; }
.sc-hero h1 em { font-style: normal; color: var(--sc-accent-text); position: relative; white-space: nowrap; }
.sc-hero p { margin: 16px 0 0; color: var(--sc-text-2); font-size: 14px; line-height: 1.8; max-width: 480px; }
.sc-hero-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; margin-top: 24px; }
.sc-hero-points { display: flex; flex-wrap: wrap; gap: 7px 17px; margin-top: 22px; font-size: 12px; color: var(--sc-text-2); }
.sc-hero-points span { display: inline-flex; align-items: center; gap: 5px; }
.sc-hero-points svg { color: var(--sc-green); }
.sc-hero-art { position: relative; height: 252px; min-width: 0; }
.sc-art-sheet { position: absolute; border-radius: 16px; border: 1px solid var(--sc-border); box-shadow: 0 16px 36px rgba(32, 47, 110, .13); }
.sc-art-back-a { width: 215px; height: 214px; right: 8px; top: 8px; transform: rotate(8deg); background: linear-gradient(155deg, rgba(79, 105, 240, .32), rgba(125, 105, 235, .12)); }
.sc-art-back-b { width: 208px; height: 208px; left: 6px; bottom: 2px; transform: rotate(-7deg); background: linear-gradient(155deg, rgba(218, 173, 92, .32), rgba(250, 223, 160, .08)); }
.sc-art-front { width: 226px; min-height: 210px; right: 20px; top: 14px; padding: 17px 18px 15px; background: var(--sc-surface); transform: rotate(1.5deg); }
.sc-art-front .sc-art-chip { display: inline-block; font-size: 10px; letter-spacing: .03em; color: var(--sc-accent-text); background: var(--sc-accent-soft); border-radius: 5px; padding: 2px 6px; font-weight: 600; }
.sc-art-front h3 { margin: 10px 0 0; font-size: 19px; font-weight: 700; letter-spacing: -.01em; }
.sc-art-front p { margin: -3px 0 0; font-size: 10.5px; color: var(--sc-text-3); }
.sc-art-front .sc-art-line { height: 6px; border-radius: 99px; background: var(--sc-muted); margin-top: 9px; }
.sc-art-front .sc-art-line.is-short { width: 62%; }
.sc-art-front .sc-art-tags { display: flex; gap: 5px; margin-top: 14px; flex-wrap: wrap; }
.sc-art-front .sc-art-tags span { font-size: 9.5px; padding: 3px 6px; border-radius: 5px; border: 1px solid var(--sc-border); color: var(--sc-text-2); background: var(--sc-surface); }
@media (prefers-color-scheme: dark) {
  .sc-art-back-a { background: linear-gradient(155deg, rgba(79, 105, 240, .38), rgba(53, 60, 95, .3)); }
  .sc-art-back-b { background: linear-gradient(155deg, rgba(169, 123, 48, .28), rgba(63, 55, 45, .25)); }
  .sc-art-front { background: #202330; border-color: #343a4d; }
  .sc-art-front .sc-art-line { background: #303648; }
}
.sc-section-row { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; margin: 34px 0 15px; }
.sc-section-row h2 { margin: 0; font-size: 19px; font-weight: 680; letter-spacing: -.01em; }
.sc-section-row p { margin: 4px 0 0; color: var(--sc-text-3); font-size: 12.5px; }
.sc-course-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(270px, 1fr)); gap: 16px; }
.sc-course-card { position: relative; display: flex; flex-direction: column; min-height: 214px; padding: 19px 20px 15px; background: var(--sc-surface); border: 1px solid var(--sc-border); border-radius: 17px; box-shadow: var(--sc-shadow); transition: transform .18s ease, box-shadow .18s ease, border-color .18s ease; }
.sc-course-card:hover { transform: translateY(-2px); box-shadow: var(--sc-shadow-md); border-color: var(--sc-border-strong); }
.sc-card-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 12px; }
.sc-subject-tile { width: 38px; height: 38px; border-radius: 11px; display: grid; place-items: center; background: var(--sc-accent-soft); color: var(--sc-accent-text); }
.sc-subject-tile[data-tone="teal"] { background: var(--sc-green-soft); color: var(--sc-green); }
.sc-subject-tile[data-tone="amber"] { background: var(--sc-amber-soft); color: var(--sc-amber); }
.sc-subject-tile[data-tone="violet"] { background: var(--sc-violet-soft); color: var(--sc-violet); }
.sc-subject-tile[data-tone="rose"] { background: var(--sc-red-soft); color: var(--sc-red); }
.sc-card-open { display: block; width: 100%; text-align: left; padding: 0; border: 0; background: transparent; color: inherit; cursor: pointer; border-radius: 6px; flex: 1; }
.sc-card-open h3 { margin: 0; font-size: 16.5px; font-weight: 670; line-height: 1.45; letter-spacing: -.005em; overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.sc-card-open:hover h3 { color: var(--sc-accent-text); }
.sc-card-subject { margin: 4px 0 0; font-size: 12px; color: var(--sc-text-3); }
.sc-card-stats { display: flex; flex-wrap: wrap; gap: 5px 13px; margin-top: 13px; color: var(--sc-text-3); font-size: 11.5px; }
.sc-card-stats span { display: inline-flex; align-items: center; gap: 4px; }
.sc-card-stats b { color: var(--sc-text-2); font-weight: 620; }
.sc-card-progress { display: flex; align-items: center; gap: 8px; margin-top: 11px; color: var(--sc-text-3); font-size: 11px; }
.sc-progress-track { height: 4px; border-radius: 99px; background: var(--sc-muted); overflow: hidden; flex: 1; }
.sc-progress-fill { height: 100%; border-radius: 99px; background: linear-gradient(90deg, #4d6bf0, #72a6ed); min-width: 0; transition: width .3s; }
.sc-card-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 14px; padding-top: 11px; border-top: 1px solid var(--sc-border); color: var(--sc-text-3); font-size: 11px; }
.sc-card-foot-actions { display: flex; align-items: center; gap: 1px; }
.sc-card-foot-actions .sc-btn { width: 27px; height: 27px; }
.sc-empty-shelf { text-align: center; padding: 42px 24px 45px; border-radius: 18px; border: 1px dashed var(--sc-border-strong); background: color-mix(in srgb, var(--sc-surface) 72%, transparent); }
.sc-empty-shelf h3 { margin: 13px 0 5px; font-size: 16px; font-weight: 650; }
.sc-empty-shelf p { margin: 0 auto 18px; color: var(--sc-text-2); font-size: 13px; max-width: 390px; line-height: 1.7; }
.sc-empty-art { width: 54px; height: 54px; border-radius: 16px; margin: 0 auto; background: var(--sc-accent-soft); color: var(--sc-accent-text); display: grid; place-items: center; }
.sc-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 46px 24px; min-height: 230px; }
.sc-empty-icon { width: 48px; height: 48px; border-radius: 14px; display: grid; place-items: center; background: var(--sc-accent-soft); color: var(--sc-accent-text); margin-bottom: 13px; }
.sc-empty.is-warn .sc-empty-icon { background: var(--sc-amber-soft); color: var(--sc-amber); }
.sc-empty h3 { margin: 0; font-size: 15px; font-weight: 650; }
.sc-empty p { margin: 6px 0 0; color: var(--sc-text-2); font-size: 12.5px; line-height: 1.75; max-width: 360px; }
.sc-empty-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 16px; }
.sc-course-head { display: flex; align-items: flex-start; gap: 12px; padding: 24px 0 17px; }
.sc-back-btn { flex: 0 0 auto; margin-top: 3px; }
.sc-course-heading { flex: 1; min-width: 0; }
.sc-course-kicker { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; margin-bottom: 6px; color: var(--sc-text-3); font-size: 11.5px; }
.sc-course-heading h1 { margin: 0; font-size: clamp(22px, 2.3vw, 27px); line-height: 1.32; letter-spacing: -.02em; font-weight: 700; overflow-wrap: anywhere; }
.sc-course-head-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
.sc-progress-pill { display: inline-flex; align-items: center; gap: 7px; height: 30px; padding: 0 10px; border-radius: 8px; color: var(--sc-text-2); font-size: 11.5px; white-space: nowrap; }
.sc-progress-pill b { color: var(--sc-text); font-weight: 650; }
.sc-tabs { display: flex; align-items: center; gap: 2px; border-bottom: 1px solid var(--sc-border); margin-bottom: 22px; overflow-x: auto; scrollbar-width: none; }
.sc-tabs::-webkit-scrollbar { display: none; }
.sc-tab { position: relative; display: inline-flex; align-items: center; gap: 6px; flex: 0 0 auto; height: 40px; padding: 0 12px; border: 0; background: transparent; color: var(--sc-text-2); border-radius: 9px 9px 0 0; cursor: pointer; font-size: 13px; font-weight: 550; white-space: nowrap; transition: color .15s, background .15s; }
.sc-tab:hover { background: var(--sc-hover); color: var(--sc-text); }
.sc-tab[aria-selected="true"] { color: var(--sc-accent-text); font-weight: 650; }
.sc-tab[aria-selected="true"]::after { content: ""; position: absolute; left: 11px; right: 11px; bottom: -1px; height: 2px; border-radius: 2px 2px 0 0; background: var(--sc-primary); }
.sc-tab-count { font-size: 10px; min-width: 16px; height: 16px; display: inline-grid; place-items: center; padding: 0 4px; border-radius: 99px; background: var(--sc-muted); color: var(--sc-text-3); font-weight: 600; }
.sc-tab[aria-selected="true"] .sc-tab-count { background: var(--sc-accent-soft); color: var(--sc-accent-text); }
.sc-tab-body { container-type: inline-size; }
.sc-overview-hero { display: flex; align-items: center; justify-content: space-between; gap: 20px; flex-wrap: wrap; padding: 22px 24px; border-radius: 18px; border: 1px solid var(--sc-border); background: linear-gradient(125deg, var(--sc-surface), color-mix(in srgb, var(--sc-accent-soft) 70%, var(--sc-surface))); box-shadow: var(--sc-shadow); margin-bottom: 16px; }
.sc-overview-copy { min-width: 0; flex: 1; }
.sc-overview-copy .sc-eyebrow { margin-bottom: 7px; }
.sc-overview-copy h2 { margin: 0; font-size: 20px; line-height: 1.4; font-weight: 690; letter-spacing: -.012em; overflow-wrap: anywhere; }
.sc-overview-copy p { margin: 6px 0 0; color: var(--sc-text-2); font-size: 13px; line-height: 1.7; max-width: 580px; }
.sc-overview-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.sc-stat-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-bottom: 18px; }
.sc-stat { display: flex; align-items: center; gap: 10px; padding: 13px 14px; border-radius: 13px; border: 1px solid var(--sc-border); background: var(--sc-surface); min-width: 0; }
.sc-stat-icon { width: 32px; height: 32px; border-radius: 9px; display: grid; place-items: center; flex: 0 0 auto; background: var(--sc-muted); color: var(--sc-text-2); }
.sc-stat:nth-child(1) .sc-stat-icon { background: var(--sc-accent-soft); color: var(--sc-accent-text); }
.sc-stat:nth-child(2) .sc-stat-icon { background: var(--sc-violet-soft); color: var(--sc-violet); }
.sc-stat:nth-child(3) .sc-stat-icon { background: var(--sc-green-soft); color: var(--sc-green); }
.sc-stat:nth-child(4) .sc-stat-icon { background: var(--sc-amber-soft); color: var(--sc-amber); }
.sc-stat-copy { min-width: 0; display: flex; flex-direction: column; line-height: 1.25; }
.sc-stat-copy b { font-size: 19px; font-weight: 700; letter-spacing: -.015em; }
.sc-stat-copy span { font-size: 11px; color: var(--sc-text-3); margin-top: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sc-overview-grid { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(250px, .75fr); gap: 16px; align-items: start; }
.sc-overview-grid > * { min-width: 0; }
.sc-panel { border-radius: 16px; border: 1px solid var(--sc-border); background: var(--sc-surface); box-shadow: var(--sc-shadow); padding: 18px 19px; min-width: 0; }
.sc-panel + .sc-panel { margin-top: 16px; }
.sc-panel-title { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 10px; }
.sc-panel-title h3 { margin: 0; font-size: 14px; font-weight: 660; }
.sc-panel-title p { margin: 4px 0 0; font-size: 12px; color: var(--sc-text-3); }
.sc-flow { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; }
.sc-flow-item { display: flex; align-items: center; gap: 11px; width: 100%; padding: 10px 9px; margin: 0 -9px; border: 0; border-radius: 10px; background: transparent; color: inherit; text-align: left; cursor: pointer; transition: background .15s; }
.sc-flow-item:hover { background: var(--sc-hover); }
.sc-flow-num { width: 30px; height: 30px; border-radius: 9px; display: grid; place-items: center; background: var(--sc-muted); color: var(--sc-text-2); flex: 0 0 auto; }
.sc-flow-item.is-done .sc-flow-num { background: var(--sc-green-soft); color: var(--sc-green); }
.sc-flow-item.is-current .sc-flow-num { background: var(--sc-primary); color: #fff; box-shadow: 0 3px 8px rgba(66, 99, 235, .25); }
.sc-flow-copy { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.sc-flow-copy strong { font-size: 13px; font-weight: 600; }
.sc-flow-copy span { font-size: 11.5px; color: var(--sc-text-3); margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sc-flow-item > svg { color: var(--sc-text-3); flex: 0 0 auto; }
.sc-recent-item { display: flex; align-items: flex-start; gap: 10px; width: calc(100% + 16px); text-align: left; margin: 0 -8px; padding: 9px 8px; border: 0; background: transparent; color: inherit; border-radius: 9px; cursor: pointer; }
.sc-recent-item:hover { background: var(--sc-hover); }
.sc-recent-icon { width: 29px; height: 29px; border-radius: 8px; display: grid; place-items: center; background: var(--sc-muted); color: var(--sc-text-2); flex: 0 0 auto; margin-top: 1px; }
.sc-recent-item:nth-child(2n) .sc-recent-icon { background: var(--sc-accent-soft); color: var(--sc-accent-text); }
.sc-recent-copy { min-width: 0; flex: 1; }
.sc-recent-copy strong { display: block; font-size: 12.5px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sc-recent-copy span { display: block; margin-top: 2px; font-size: 11px; color: var(--sc-text-3); }
.sc-recent-right { display: flex; align-items: center; gap: 5px; flex: 0 0 auto; padding-top: 2px; color: var(--sc-text-3); }
.sc-mini-empty { padding: 18px 4px 14px; color: var(--sc-text-3); font-size: 12.5px; line-height: 1.75; }
.sc-section-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 14px; margin-bottom: 17px; flex-wrap: wrap; }
.sc-section-head h2 { margin: 0; font-size: 20px; line-height: 1.4; font-weight: 690; letter-spacing: -.012em; }
.sc-section-head p { margin: 5px 0 0; color: var(--sc-text-2); font-size: 12.5px; line-height: 1.65; max-width: 620px; }
.sc-workbench { display: grid; grid-template-columns: minmax(280px, 336px) minmax(0, 1fr); gap: 18px; align-items: start; }
.sc-form-panel { position: sticky; top: 74px; max-height: calc(100vh - 92px); overflow-y: auto; scrollbar-width: thin; background: var(--sc-surface); border: 1px solid var(--sc-border); border-radius: 16px; padding: 19px 19px 18px; box-shadow: var(--sc-shadow); }
.sc-form-panel::-webkit-scrollbar { width: 5px; }
.sc-form-panel::-webkit-scrollbar-thumb { background: var(--sc-border-strong); border-radius: 10px; }
.sc-form-title { display: flex; align-items: center; gap: 8px; margin: 0 0 3px; font-size: 14px; font-weight: 660; }
.sc-form-title svg { color: var(--sc-accent-text); }
.sc-form-lead { margin: 0 0 12px; color: var(--sc-text-3); font-size: 11.5px; line-height: 1.65; }
.sc-field { display: flex; flex-direction: column; gap: 5px; margin-top: 13px; }
.sc-label { display: flex; align-items: center; justify-content: space-between; gap: 8px; color: var(--sc-text-2); font-size: 12px; font-weight: 590; }
.sc-label small { font-size: 11px; font-weight: 400; color: var(--sc-text-3); }
.sc-input, .sc-textarea, .sc-select { width: 100%; border: 1px solid var(--sc-border-strong); border-radius: 9px; background: var(--sc-surface); color: var(--sc-text); font-size: 13px; padding: 8px 10px; line-height: 1.55; transition: border-color .15s, box-shadow .15s; }
.sc-input, .sc-select { height: 36px; }
.sc-textarea { resize: vertical; min-height: 72px; }
.sc-input::placeholder, .sc-textarea::placeholder { color: var(--sc-text-3); opacity: .9; }
.sc-input:focus, .sc-textarea:focus, .sc-select:focus { outline: none; border-color: var(--sc-accent); box-shadow: 0 0 0 3px var(--sc-accent-soft); }
.sc-input:disabled, .sc-textarea:disabled, .sc-select:disabled { opacity: .58; cursor: not-allowed; background: var(--sc-muted); }
.sc-hint { color: var(--sc-text-3); font-size: 11px; line-height: 1.6; margin: 5px 0 0; }
.sc-error-text { color: var(--sc-red); font-size: 12px; line-height: 1.6; margin: 8px 0 0; }
.sc-form-footer { margin-top: 16px; display: flex; flex-direction: column; gap: 8px; }
.sc-form-footer .sc-btn { width: 100%; }
.sc-scope { border-radius: 11px; border: 1px solid var(--sc-border); background: var(--sc-muted); padding: 10px; }
.sc-scope-top { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 6px; }
.sc-scope-sum { color: var(--sc-text-3); font-size: 11px; line-height: 1.5; }
.sc-scope-body { margin-top: 9px; padding-top: 8px; border-top: 1px solid var(--sc-border); max-height: 250px; overflow-y: auto; scrollbar-width: thin; }
.sc-scope-book { border-radius: 8px; background: var(--sc-surface); border: 1px solid var(--sc-border); overflow: hidden; margin-top: 6px; }
.sc-scope-book:first-child { margin-top: 0; }
.sc-scope-book-head { display: flex; align-items: center; gap: 8px; padding: 7px 8px; }
.sc-check { display: inline-flex; align-items: flex-start; gap: 7px; min-width: 0; cursor: pointer; font-size: 12px; line-height: 1.45; }
.sc-check input[type="checkbox"], .sc-check input[type="radio"] { width: 14px; height: 14px; margin: 2px 0 0; accent-color: var(--sc-primary); flex: 0 0 auto; cursor: pointer; }
.sc-scope-book-title { flex: 1; min-width: 0; font-weight: 590; overflow-wrap: anywhere; }
.sc-scope-book-title small { display: block; color: var(--sc-text-3); font-weight: 400; font-size: 10.5px; margin-top: 1px; }
.sc-scope-toggle { border: 0; background: transparent; color: var(--sc-accent-text); font-size: 11px; padding: 3px 4px; border-radius: 5px; cursor: pointer; white-space: nowrap; }
.sc-scope-toggle:hover { background: var(--sc-hover); }
.sc-scope-chapters { padding: 3px 8px 7px 28px; border-top: 1px dashed var(--sc-border); max-height: 165px; overflow-y: auto; scrollbar-width: thin; }
.sc-scope-chapters .sc-check { display: flex; padding: 4px 0; color: var(--sc-text-2); }
.sc-scope-chapters .sc-check span { overflow-wrap: anywhere; }
.sc-scope-chapters .sc-check small { color: var(--sc-text-3); margin-left: 4px; white-space: nowrap; }
.sc-scope-empty { color: var(--sc-red); font-size: 11.5px; margin: 8px 0 0; }
.sc-segmented { display: inline-flex; align-items: center; gap: 2px; padding: 3px; border-radius: 9px; background: var(--sc-muted); max-width: 100%; }
.sc-segmented button { border: 0; background: transparent; color: var(--sc-text-2); font-size: 12px; font-weight: 550; padding: 5px 10px; min-height: 27px; border-radius: 7px; cursor: pointer; white-space: nowrap; transition: background .15s, color .15s, box-shadow .15s; }
.sc-segmented button:hover { color: var(--sc-text); }
.sc-segmented button[aria-pressed="true"], .sc-segmented button[aria-selected="true"] { background: var(--sc-surface); color: var(--sc-text); box-shadow: 0 1px 3px rgba(15, 23, 42, .11); font-weight: 620; }
.sc-segmented.is-block { display: flex; width: 100%; }
.sc-segmented.is-block button { flex: 1; }
.sc-segmented button:disabled { opacity: .45; cursor: not-allowed; }
.sc-stepper { display: inline-flex; align-items: center; height: 31px; border-radius: 8px; border: 1px solid var(--sc-border-strong); background: var(--sc-surface); overflow: hidden; flex: 0 0 auto; }
.sc-stepper button { width: 27px; height: 100%; border: 0; background: transparent; color: var(--sc-text-2); display: grid; place-items: center; cursor: pointer; padding: 0; }
.sc-stepper button:hover { background: var(--sc-muted); color: var(--sc-text); }
.sc-stepper button:disabled { opacity: .35; cursor: not-allowed; }
.sc-stepper input { width: 35px; height: 100%; border: 0; border-left: 1px solid var(--sc-border); border-right: 1px solid var(--sc-border); text-align: center; background: transparent; color: var(--sc-text); font-size: 12.5px; font-weight: 620; padding: 0; -moz-appearance: textfield; appearance: textfield; }
.sc-stepper input::-webkit-inner-spin-button, .sc-stepper input::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
.sc-stepper input:focus { outline: none; background: var(--sc-accent-soft); }
.sc-stepper.is-sm { height: 28px; }
.sc-stepper.is-sm button { width: 24px; }
.sc-stepper.is-sm input { width: 30px; font-size: 12px; }
.sc-inline-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.sc-duration-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.sc-duration-preset { height: 29px; padding: 0 9px; border: 1px solid var(--sc-border); border-radius: 7px; background: var(--sc-surface); color: var(--sc-text-2); font-size: 11.5px; cursor: pointer; }
.sc-duration-preset:hover { border-color: var(--sc-border-strong); background: var(--sc-muted); }
.sc-duration-preset.is-active { border-color: var(--sc-accent); background: var(--sc-accent-soft); color: var(--sc-accent-text); font-weight: 600; }
.sc-presets { display: flex; flex-wrap: wrap; gap: 6px; margin: 2px 0 6px; }
.sc-preset { height: 30px; padding: 0 9px; border: 1px solid var(--sc-border); border-radius: 8px; background: var(--sc-surface); color: var(--sc-text-2); font-size: 11.5px; cursor: pointer; white-space: nowrap; }
.sc-preset:hover { border-color: var(--sc-border-strong); background: var(--sc-muted); }
.sc-preset.is-active { border-color: var(--sc-accent); background: var(--sc-accent-soft); color: var(--sc-accent-text); font-weight: 620; }
.sc-bp-row { padding: 8px 0 7px; border-bottom: 1px dashed var(--sc-border); }
.sc-bp-row:last-child { border-bottom: 0; padding-bottom: 2px; }
.sc-bp-name { display: inline-flex; align-items: center; gap: 7px; cursor: pointer; min-width: 0; flex: 1; }
.sc-bp-name input { width: 14px; height: 14px; accent-color: var(--sc-primary); margin: 0; flex: 0 0 auto; }
.sc-bp-name b { font-size: 12.5px; font-weight: 590; white-space: nowrap; }
.sc-bp-name small { font-size: 10.5px; color: var(--sc-text-3); margin-left: 3px; white-space: nowrap; }
.sc-bp-subtotal { font-size: 10.5px; color: var(--sc-text-3); white-space: nowrap; flex: 0 0 auto; }
.sc-bp-row.is-off .sc-bp-name b { color: var(--sc-text-3); font-weight: 500; }
.sc-bp-controls { display: flex; align-items: center; gap: 9px; padding-left: 21px; margin-top: 6px; }
.sc-bp-score { display: inline-flex; align-items: center; gap: 4px; color: var(--sc-text-3); font-size: 11px; white-space: nowrap; }
.sc-bp-score input { width: 38px; height: 27px; border: 1px solid var(--sc-border-strong); border-radius: 7px; background: var(--sc-surface); color: var(--sc-text); text-align: center; font-size: 12px; padding: 0; -moz-appearance: textfield; appearance: textfield; }
.sc-bp-score input::-webkit-inner-spin-button, .sc-bp-score input::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
.sc-bp-score input:focus { outline: none; border-color: var(--sc-accent); box-shadow: 0 0 0 2px var(--sc-accent-soft); }
.sc-bp-total { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 11px; border-radius: 9px; background: var(--sc-muted); color: var(--sc-text-2); font-size: 11.5px; margin-top: 10px; }
.sc-bp-total b { color: var(--sc-text); font-weight: 650; }
.sc-bp-total.is-over b { color: var(--sc-red); }
.sc-result-panel { min-width: 0; }
.sc-result-empty { min-height: 310px; border-radius: 16px; border: 1px dashed var(--sc-border-strong); background: color-mix(in srgb, var(--sc-surface) 64%, transparent); display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 38px 24px; }
.sc-result-empty .sc-empty-icon { background: var(--sc-muted); color: var(--sc-text-2); }
.sc-piece-strip { display: flex; gap: 7px; overflow-x: auto; padding: 1px 1px 8px; margin-bottom: 8px; scrollbar-width: thin; }
.sc-piece { flex: 0 0 auto; display: flex; align-items: center; gap: 7px; max-width: 205px; padding: 7px 10px; border: 1px solid var(--sc-border); border-radius: 10px; background: var(--sc-surface); color: var(--sc-text-2); cursor: pointer; text-align: left; transition: border-color .15s, background .15s; }
.sc-piece:hover { border-color: var(--sc-border-strong); background: var(--sc-muted); }
.sc-piece[aria-selected="true"] { border-color: var(--sc-accent); background: var(--sc-accent-soft); color: var(--sc-accent-text); }
.sc-piece > svg { flex: 0 0 auto; }
.sc-piece span { display: flex; flex-direction: column; min-width: 0; }
.sc-piece strong { font-size: 11.5px; font-weight: 600; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; max-width: 135px; }
.sc-piece small { font-size: 10px; color: var(--sc-text-3); margin-top: 2px; white-space: nowrap; }
.sc-piece[aria-selected="true"] small { color: currentColor; opacity: .72; }
.sc-notice-inline { margin-bottom: 11px; }
.sc-viewer { min-width: 0; }
.sc-toolbar { display: flex; align-items: center; flex-wrap: wrap; gap: 7px; margin-bottom: 12px; }
.sc-toolbar-spacer { flex: 1; min-width: 0; }
.sc-artifact-layout { display: grid; grid-template-columns: minmax(0, 1fr) 212px; gap: 16px; align-items: start; }
.sc-artifact-main { min-width: 0; }
.sc-doc-head { margin-bottom: 12px; }
.sc-doc-title-row { display: flex; align-items: flex-start; flex-wrap: wrap; gap: 8px; }
.sc-doc-title-row h2 { margin: 0; font-size: 21px; line-height: 1.4; font-weight: 700; letter-spacing: -.015em; overflow-wrap: anywhere; flex: 1; min-width: 0; }
.sc-meta-line { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 10px; margin-top: 8px; color: var(--sc-text-3); font-size: 11.5px; }
.sc-meta-line span { display: inline-flex; align-items: center; gap: 4px; }
.sc-meta-sep { color: var(--sc-border-strong); }
.sc-notes { position: sticky; top: 74px; border: 1px solid var(--sc-border); border-radius: 14px; background: var(--sc-surface); padding: 13px; min-width: 0; }
.sc-notes-head { display: flex; align-items: center; gap: 6px; color: var(--sc-text); font-size: 12px; font-weight: 650; margin-bottom: 3px; }
.sc-notes-head svg { color: var(--sc-accent-text); }
.sc-notes-sub { color: var(--sc-text-3); font-size: 10.5px; line-height: 1.6; margin: 0 0 9px; }
.sc-notes textarea { width: 100%; min-height: 175px; border: 1px solid var(--sc-border); border-radius: 9px; background: var(--sc-muted); color: var(--sc-text); padding: 9px; font-size: 12px; line-height: 1.7; resize: vertical; }
.sc-notes textarea:focus { outline: none; border-color: var(--sc-accent); background: var(--sc-surface); box-shadow: 0 0 0 3px var(--sc-accent-soft); }
.sc-notes textarea::placeholder { color: var(--sc-text-3); }
.sc-notes-foot { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-top: 7px; color: var(--sc-text-3); font-size: 10.5px; }
.sc-notes-status { display: inline-flex; align-items: center; gap: 4px; min-width: 0; }
.sc-notes-status.is-saved { color: var(--sc-green); }
.sc-notes-status.is-saving, .sc-notes-status.is-dirty { color: var(--sc-text-3); }
.sc-notes-status.is-error { color: var(--sc-red); }
.sc-notes-error { color: var(--sc-red); font-size: 11px; line-height: 1.55; margin-top: 6px; }
.sc-card { background: var(--sc-surface); border: 1px solid var(--sc-border); border-radius: 15px; box-shadow: var(--sc-shadow); }
.sc-plan-body { padding: 18px 19px 15px; }
.sc-plan-overview { margin: 0 0 14px; color: var(--sc-text-2); font-size: 13px; line-height: 1.8; white-space: pre-line; overflow-wrap: anywhere; }
.sc-plan-top { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 12px; }
.sc-plan-top p { margin: 0; color: var(--sc-text-3); font-size: 11.5px; }
.sc-session { border: 1px solid var(--sc-border); border-radius: 12px; background: var(--sc-surface); margin-top: 8px; overflow: hidden; transition: border-color .15s; }
.sc-session:first-of-type { margin-top: 0; }
.sc-session.is-open { border-color: var(--sc-border-strong); }
.sc-session-head { width: 100%; display: flex; align-items: flex-start; gap: 11px; border: 0; background: transparent; color: inherit; text-align: left; padding: 12px 12px; cursor: pointer; }
.sc-session-head:hover { background: var(--sc-hover); }
.sc-session-num { flex: 0 0 auto; width: 28px; height: 28px; border-radius: 8px; display: grid; place-items: center; background: var(--sc-accent-soft); color: var(--sc-accent-text); font-size: 11px; font-weight: 700; font-variant-numeric: tabular-nums; letter-spacing: .02em; }
.sc-session-copy { flex: 1; min-width: 0; }
.sc-session-copy h3 { margin: 1px 0 0; font-size: 13.5px; font-weight: 640; line-height: 1.5; overflow-wrap: anywhere; }
.sc-session-copy p { margin: 3px 0 0; color: var(--sc-text-3); font-size: 11.5px; line-height: 1.6; overflow-wrap: anywhere; }
.sc-session-right { flex: 0 0 auto; display: inline-flex; align-items: center; gap: 6px; color: var(--sc-text-3); font-size: 10.5px; padding-top: 5px; white-space: nowrap; }
.sc-session.is-open .sc-session-right > svg:last-child { transform: rotate(180deg); }
.sc-session-right > svg:last-child { transition: transform .18s; }
.sc-session-body { padding: 2px 14px 15px 50px; border-top: 1px solid var(--sc-border); }
.sc-timebar { display: flex; height: 8px; width: 100%; border-radius: 99px; overflow: hidden; gap: 2px; margin: 12px 0 6px; background: var(--sc-muted); }
.sc-timebar-seg { height: 100%; min-width: 3px; border-radius: 2px; }
.sc-timebar-seg:nth-child(4n+1) { background: #5673f4; }
.sc-timebar-seg:nth-child(4n+2) { background: #44a892; }
.sc-timebar-seg:nth-child(4n+3) { background: #d8a147; }
.sc-timebar-seg:nth-child(4n+4) { background: #9d84e8; }
.sc-time-legend { display: flex; flex-wrap: wrap; gap: 4px 10px; font-size: 10.5px; color: var(--sc-text-3); margin-bottom: 11px; }
.sc-time-legend span { display: inline-flex; align-items: center; gap: 4px; }
.sc-time-dot { width: 6px; height: 6px; border-radius: 2px; background: #5673f4; }
.sc-time-legend span:nth-child(4n+2) .sc-time-dot { background: #44a892; }
.sc-time-legend span:nth-child(4n+3) .sc-time-dot { background: #d8a147; }
.sc-time-legend span:nth-child(4n+4) .sc-time-dot { background: #9d84e8; }
.sc-session-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 13px 18px; }
.sc-info-block { min-width: 0; }
.sc-info-block.is-wide { grid-column: 1 / -1; }
.sc-info-title { display: flex; align-items: center; gap: 5px; color: var(--sc-text-3); font-size: 10.5px; font-weight: 600; letter-spacing: .02em; margin-bottom: 4px; }
.sc-info-title svg { color: var(--sc-accent-text); }
.sc-info-list { margin: 0; padding: 0; list-style: none; }
.sc-info-list li { position: relative; padding-left: 11px; color: var(--sc-text-2); font-size: 12px; line-height: 1.7; margin-top: 2px; overflow-wrap: anywhere; }
.sc-info-list li::before { content: ""; position: absolute; left: 1px; top: .72em; width: 3px; height: 3px; border-radius: 50%; background: var(--sc-text-3); }
.sc-info-text { margin: 0; color: var(--sc-text-2); font-size: 12px; line-height: 1.7; white-space: pre-line; overflow-wrap: anywhere; }
.sc-paper { background: #fff; color: #202631; border: 1px solid #e4e7ed; border-radius: 15px; box-shadow: 0 4px 20px rgba(24, 35, 70, .055); padding: 34px 38px 30px; min-width: 0; overflow-wrap: anywhere; }
.sc-paper-head { text-align: center; padding-bottom: 17px; border-bottom: 1px solid #e5e8ef; }
.sc-paper-kicker { display: inline-flex; align-items: center; justify-content: center; gap: 6px; color: #5e6b86; font-size: 11px; font-weight: 600; letter-spacing: .07em; margin-bottom: 9px; }
.sc-paper h2 { margin: 0; font-family: "Songti SC", "STSong", "Noto Serif CJK SC", "Source Han Serif SC", Georgia, serif; font-size: clamp(22px, 2.4vw, 27px); line-height: 1.45; letter-spacing: .015em; font-weight: 700; color: #161c27; }
.sc-paper-meta { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 5px 13px; margin-top: 13px; color: #526076; font-size: 11.5px; }
.sc-paper-meta span { display: inline-flex; align-items: center; gap: 4px; }
.sc-paper-meta .sep { color: #c3cad6; }
.sc-paper-instructions { margin: 16px 0 0; padding: 10px 12px; border-radius: 8px; background: #f6f8fb; color: #46536a; font-size: 12px; line-height: 1.75; white-space: pre-line; }
.sc-paper-instructions b { color: #263349; font-weight: 650; margin-right: 5px; }
.sc-paper-tip { display: flex; align-items: flex-start; gap: 6px; margin-top: 11px; padding: 8px 10px; border: 1px dashed #cfd7e5; border-radius: 8px; color: #566680; font-size: 11px; line-height: 1.65; }
.sc-paper-tip svg { flex: 0 0 auto; margin-top: 2px; color: #5673f4; }
.sc-paper-section { margin-top: 25px; }
.sc-paper-section h3 { margin: 0 0 13px; padding-bottom: 7px; border-bottom: 1px solid #e7ebf1; font-size: 15px; font-weight: 700; color: #172033; letter-spacing: .01em; }
.sc-paper-question { padding: 0 0 17px; margin-bottom: 16px; border-bottom: 1px dashed #e5e9f0; }
.sc-paper-question:last-child { border-bottom: 0; margin-bottom: 0; padding-bottom: 2px; }
.sc-qstem { display: flex; align-items: flex-start; gap: 7px; font-size: 13.5px; line-height: 1.85; color: #1e2737; }
.sc-qnum { flex: 0 0 auto; font-weight: 650; font-variant-numeric: tabular-nums; }
.sc-qbody { flex: 1; min-width: 0; }
.sc-qscore { color: #758196; font-size: 11px; white-space: nowrap; margin-left: 5px; font-weight: 400; }
.sc-qtext { white-space: pre-line; overflow-wrap: anywhere; }
.sc-paper-options { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 5px 20px; margin: 8px 0 0 19px; }
.sc-paper-opt { display: flex; align-items: flex-start; gap: 5px; color: #344257; font-size: 12.5px; line-height: 1.75; }
.sc-opt-key { flex: 0 0 auto; color: #64728a; font-weight: 600; }
.sc-answer-lines { margin: 10px 0 0 19px; border-radius: 6px; background: repeating-linear-gradient(to bottom, transparent 0, transparent 29px, #e3e8f0 29px, #e3e8f0 30px); }
.sc-answer-lines.is-short { height: 91px; }
.sc-answer-lines.is-long { height: 181px; }
.sc-answer-box { margin: 10px 0 0 19px; padding: 9px 11px; border-left: 2.5px solid #5673f4; border-radius: 0 7px 7px 0; background: #f5f7fd; color: #2c3d5e; font-size: 12px; line-height: 1.75; }
.sc-answer-box strong { color: #2e4ac2; font-weight: 650; }
.sc-answer-box p { margin: 0; white-space: pre-line; overflow-wrap: anywhere; }
.sc-answer-box .sc-answer-exp { margin-top: 6px; padding-top: 6px; border-top: 1px dashed #d4dcec; color: #4c5a73; }
.sc-answer-box .sc-answer-exp b { color: #374a6b; }
.sc-paper-foot { text-align: center; margin-top: 29px; padding-top: 14px; border-top: 1px solid #e7ebf1; color: #8b96a8; font-size: 10.5px; letter-spacing: .1em; }
.sc-paper .sc-md { color: #263142; }
.sc-paper .sc-md h1, .sc-paper .sc-md h2, .sc-paper .sc-md h3, .sc-paper .sc-md h4 { color: #172033; }
.sc-paper .sc-md blockquote { background: #f6f8fb; }
.sc-paper .sc-doc-body { margin-top: 25px; }
.sc-doc-paper { padding: 34px 38px 36px; }
.sc-doc-paper .sc-paper-head { text-align: left; padding-bottom: 15px; margin-bottom: 0; }
.sc-doc-paper .sc-paper-head h2 { font-family: inherit; font-size: clamp(21px, 2.2vw, 25px); letter-spacing: -.015em; color: #172033; }
.sc-doc-paper .sc-paper-kicker { margin-bottom: 8px; }
.sc-doc-paper .sc-paper-meta { justify-content: flex-start; margin-top: 10px; }
.sc-guide-paper { padding: 34px 38px 36px; }
.sc-guide-paper .sc-md { margin-top: 21px; }
.sc-md { font-size: 13.5px; line-height: 1.88; color: #263142; overflow-wrap: anywhere; }
.sc-md > :first-child { margin-top: 0 !important; }
.sc-md > :last-child { margin-bottom: 0 !important; }
.sc-md h1 { font-size: 21px; font-weight: 720; line-height: 1.45; margin: 1.2em 0 .55em; letter-spacing: -.015em; }
.sc-md h2 { font-size: 17px; font-weight: 690; line-height: 1.5; margin: 1.55em 0 .55em; padding-bottom: 6px; border-bottom: 1px solid #e8ebf1; letter-spacing: -.005em; }
.sc-md h3 { font-size: 14.5px; font-weight: 680; line-height: 1.55; margin: 1.35em 0 .42em; }
.sc-md h4 { font-size: 13.5px; font-weight: 670; margin: 1.15em 0 .35em; }
.sc-md p { margin: .65em 0; }
.sc-md ul, .sc-md ol { margin: .55em 0; padding-left: 1.45em; }
.sc-md li { margin: .26em 0; padding-left: .12em; }
.sc-md li::marker { color: #6e7e9b; font-weight: 500; }
.sc-md strong { font-weight: 680; color: #182235; }
.sc-md code { font-family: "SFMono-Regular", Consolas, "Liberation Mono", monospace; font-size: .88em; background: #f0f3f8; border: 1px solid #e4e9f1; padding: 1px 4px; border-radius: 4px; color: #344b7c; }
.sc-md pre { background: #f5f7fa; border: 1px solid #e3e8f0; border-radius: 9px; padding: 12px 14px; overflow-x: auto; margin: .9em 0; line-height: 1.65; }
.sc-md pre code { background: transparent; border: 0; padding: 0; font-size: 12px; color: #2d3f62; }
.sc-md blockquote { margin: .85em 0; padding: 10px 13px; border-left: 3px solid #7d92e8; border-radius: 0 8px 8px 0; background: #f5f7fb; color: #46546e; }
.sc-md blockquote p { margin: .25em 0; }
.sc-md hr { border: 0; border-top: 1px solid #e5e9f0; margin: 1.5em 0; }
.sc-md a { color: #3655cc; text-decoration: underline; text-underline-offset: 2px; }
.sc-md .sc-md-table-wrap { overflow-x: auto; margin: .9em 0; border: 1px solid #e1e6ee; border-radius: 8px; }
.sc-md table { width: 100%; border-collapse: collapse; font-size: 12.5px; line-height: 1.65; }
.sc-md th, .sc-md td { padding: 7px 10px; text-align: left; vertical-align: top; border-bottom: 1px solid #e7ebf1; border-right: 1px solid #eef1f6; min-width: 58px; }
.sc-md th { background: #f5f7fb; font-weight: 650; color: #2a3a55; white-space: nowrap; }
.sc-md tr:last-child td { border-bottom: 0; }
.sc-md th:last-child, .sc-md td:last-child { border-right: 0; }
.sc-cite-marker { display: inline-flex; align-items: center; justify-content: center; min-width: 17px; height: 17px; padding: 0 4px; margin: 0 1px; vertical-align: 1px; border: 0; border-radius: 5px; background: #e9eeff; color: #3451c4; font-family: inherit; font-size: 10px; font-weight: 700; line-height: 1; cursor: pointer; }
.sc-cite-marker:hover { background: #dce5ff; }
.sc-paper .sc-paper-question .sc-doc-body { margin-top: 0; }
.sc-editor { background: var(--sc-surface); border: 1px solid var(--sc-border); border-radius: 15px; padding: 18px 19px 17px; box-shadow: var(--sc-shadow); }
.sc-editor-title { margin: 0 0 4px; font-size: 16px; font-weight: 680; }
.sc-editor-lead { margin: 0 0 13px; color: var(--sc-text-3); font-size: 11.5px; line-height: 1.65; }
.sc-editor-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--sc-border); }
.sc-editor-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 14px; }
.sc-editor-grid .is-full { grid-column: 1 / -1; }
.sc-edit-q { border: 1px solid var(--sc-border); border-radius: 11px; padding: 12px 12px 11px; margin-top: 9px; background: var(--sc-page-bg, transparent); }
.sc-edit-q-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 2px; }
.sc-edit-q-head strong { font-size: 12px; font-weight: 620; color: var(--sc-text-2); }
.sc-edit-q .sc-field { margin-top: 9px; }
.sc-edit-options { display: flex; flex-direction: column; gap: 5px; margin-top: 6px; }
.sc-edit-option { display: flex; align-items: center; gap: 6px; }
.sc-edit-option span { flex: 0 0 auto; width: 21px; height: 26px; display: grid; place-items: center; border-radius: 6px; background: var(--sc-muted); color: var(--sc-text-2); font-size: 11px; font-weight: 650; }
.sc-edit-option input { min-width: 0; }
.sc-edit-add { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.sc-edit-section { margin-top: 18px; padding-top: 14px; border-top: 1px solid var(--sc-border); }
.sc-edit-section > h4 { margin: 0 0 4px; font-size: 13.5px; font-weight: 660; }
.sc-edit-section > p { margin: 0; color: var(--sc-text-3); font-size: 11px; line-height: 1.6; }
.sc-edit-session { border: 1px solid var(--sc-border); border-radius: 11px; padding: 12px 12px 8px; margin-top: 10px; }
.sc-edit-session-head { display: flex; align-items: center; gap: 8px; margin-bottom: 2px; font-size: 12px; font-weight: 650; color: var(--sc-text-2); }
.sc-edit-session-head span { width: 21px; height: 21px; display: grid; place-items: center; border-radius: 6px; background: var(--sc-accent-soft); color: var(--sc-accent-text); font-size: 10px; font-weight: 700; }
.sc-edit-check-row { display: inline-flex; align-items: center; flex-wrap: wrap; gap: 8px; min-height: 30px; }
.sc-edit-check { display: inline-flex; align-items: center; gap: 4px; padding: 4px 7px; border: 1px solid var(--sc-border); border-radius: 6px; font-size: 12px; }
.sc-edit-check input { accent-color: var(--sc-primary); margin: 0; }
.sc-materials-top { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(260px, .9fr); gap: 14px; align-items: stretch; margin-bottom: 18px; }
.sc-intro-note { padding: 20px 21px; border-radius: 16px; background: linear-gradient(135deg, var(--sc-surface), color-mix(in srgb, var(--sc-accent-soft) 65%, var(--sc-surface))); border: 1px solid var(--sc-border); }
.sc-intro-note h3 { margin: 0 0 5px; font-size: 15px; font-weight: 660; display: flex; align-items: center; gap: 7px; }
.sc-intro-note h3 svg { color: var(--sc-accent-text); }
.sc-intro-note p { margin: 0; color: var(--sc-text-2); font-size: 12.5px; line-height: 1.8; }
.sc-intro-note .sc-intro-tags { display: flex; flex-wrap: wrap; gap: 6px 12px; margin-top: 10px; color: var(--sc-text-3); font-size: 11px; }
.sc-intro-note .sc-intro-tags span { display: inline-flex; align-items: center; gap: 4px; }
.sc-ai-outline-option { display: flex; align-items: flex-start; gap: 8px; margin-top: 12px; padding-top: 11px; border-top: 1px solid var(--sc-border); cursor: pointer; color: var(--sc-text); }
.sc-ai-outline-option.is-disabled { cursor: default; }
.sc-ai-outline-option input { flex: 0 0 auto; width: 14px; height: 14px; margin: 2px 0 0; accent-color: var(--sc-accent); }
.sc-ai-outline-option-copy { min-width: 0; }
.sc-ai-outline-option-copy b { display: flex; align-items: center; gap: 5px; font-size: 12px; font-weight: 640; line-height: 1.45; }
.sc-ai-outline-option-copy b svg { color: var(--sc-accent-text); }
.sc-ai-outline-option-copy small { display: block; margin-top: 3px; color: var(--sc-text-3); font-size: 10.5px; line-height: 1.6; }
.sc-dropzone { display: flex; align-items: center; gap: 13px; padding: 17px 18px; border: 1.5px dashed var(--sc-border-strong); border-radius: 16px; background: var(--sc-surface); cursor: pointer; transition: border-color .16s, background .16s; text-align: left; color: inherit; }
.sc-dropzone:hover, .sc-dropzone.is-over { border-color: var(--sc-accent); background: var(--sc-accent-soft); }
.sc-dropzone:disabled { opacity: .62; cursor: progress; }
.sc-drop-icon { width: 42px; height: 42px; border-radius: 12px; background: var(--sc-accent-soft); color: var(--sc-accent-text); display: grid; place-items: center; flex: 0 0 auto; }
.sc-drop-copy { min-width: 0; }
.sc-drop-copy strong { display: block; font-size: 13px; font-weight: 630; }
.sc-drop-copy span { display: block; margin-top: 4px; color: var(--sc-text-3); font-size: 11px; line-height: 1.6; }
.sc-import-progress { display: flex; align-items: center; gap: 8px; margin-top: 10px; padding: 8px 11px; background: var(--sc-accent-soft); color: var(--sc-accent-text); border-radius: 9px; font-size: 12px; }
.sc-material-list { display: flex; flex-direction: column; gap: 10px; }
.sc-material { border: 1px solid var(--sc-border); border-radius: 14px; background: var(--sc-surface); box-shadow: var(--sc-shadow); overflow: hidden; }
.sc-material-head { display: flex; align-items: flex-start; gap: 12px; padding: 15px 15px 13px; flex-wrap: wrap; }
.sc-format-tile { flex: 0 0 auto; width: 38px; height: 44px; border-radius: 9px; display: grid; place-items: center; background: var(--sc-accent-soft); color: var(--sc-accent-text); font-size: 8.5px; font-weight: 750; letter-spacing: .035em; box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 15%, transparent); }
.sc-format-tile[data-format="pdf"] { background: #fdf0ee; color: #c24a37; }
.sc-format-tile[data-format="docx"] { background: #ebf1ff; color: #3c5fbb; }
.sc-format-tile[data-format="txt"], .sc-format-tile[data-format="md"], .sc-format-tile[data-format="markdown"] { background: #edf6f1; color: #387558; }
@media (prefers-color-scheme: dark) {
  .sc-format-tile[data-format="pdf"] { background: rgba(200, 84, 65, .18); color: #ffa092; }
  .sc-format-tile[data-format="docx"] { background: rgba(85, 120, 230, .2); color: #a7bcff; }
  .sc-format-tile[data-format="txt"], .sc-format-tile[data-format="md"], .sc-format-tile[data-format="markdown"] { background: rgba(72, 155, 117, .18); color: #8cd9b7; }
}
.sc-material-info { flex: 1; min-width: 180px; }
.sc-material-info h3 { margin: 1px 0 0; font-size: 14px; line-height: 1.45; font-weight: 650; overflow-wrap: anywhere; }
.sc-material-file { margin: 4px 0 0; color: var(--sc-text-3); font-size: 11px; line-height: 1.55; overflow-wrap: anywhere; }
.sc-material-stats { display: flex; flex-wrap: wrap; gap: 4px 11px; margin-top: 8px; color: var(--sc-text-2); font-size: 11px; }
.sc-material-stats span { display: inline-flex; align-items: center; gap: 4px; }
.sc-material-stats svg { color: var(--sc-text-3); }
.sc-outline-stamp { padding: 2px 7px; border-radius: 999px; border: 1px solid transparent; font-size: 10.5px; font-weight: 570; line-height: 1.55; white-space: nowrap; }
.sc-outline-stamp.is-ai { color: var(--sc-accent-text); background: var(--sc-accent-soft); border-color: color-mix(in srgb, var(--sc-accent) 22%, transparent); }
.sc-outline-stamp.is-rules { color: var(--sc-text-2); background: var(--sc-muted); border-color: var(--sc-border); }
.sc-material-stats span.sc-outline-stamp svg { color: currentColor; }
.sc-outline-warning { margin: 0 15px 12px; padding: 9px 11px; font-size: 11.5px; line-height: 1.7; }
.sc-outline-warning .sc-callout-body { font-size: inherit; }
.sc-reoutline-copy { color: var(--sc-text-2); font-size: 12.5px; line-height: 1.8; }
.sc-reoutline-copy p { margin: 0 0 6px; }
.sc-reoutline-copy ul { margin: 0; padding-left: 18px; }
.sc-reoutline-copy li + li { margin-top: 4px; }
.sc-outline-progress { display: flex; align-items: center; gap: 7px; margin-top: 10px; padding: 8px 10px; border-radius: 8px; background: var(--sc-accent-soft); color: var(--sc-accent-text); font-size: 11.5px; line-height: 1.65; }
.sc-material-actions { display: flex; align-items: center; gap: 4px; flex: 0 0 auto; margin-left: auto; }
.sc-material-chapters { border-top: 1px solid var(--sc-border); padding: 9px 15px 13px; background: color-mix(in srgb, var(--sc-muted) 55%, var(--sc-surface)); }
.sc-chapter-row { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; padding: 6px 1px; border-bottom: 1px dashed var(--sc-border); font-size: 12px; line-height: 1.65; }
.sc-chapter-row:last-child { border-bottom: 0; padding-bottom: 1px; }
.sc-chapter-name { color: var(--sc-text-2); min-width: 0; overflow-wrap: anywhere; }
.sc-chapter-meta { color: var(--sc-text-3); font-size: 10.5px; white-space: nowrap; flex: 0 0 auto; }
.sc-chat-shell { display: flex; flex-direction: column; height: calc(100vh - 233px); min-height: 480px; max-height: 980px; border: 1px solid var(--sc-border); border-radius: 17px; background: var(--sc-surface); box-shadow: var(--sc-shadow); overflow: hidden; }
.sc-chat-head { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; padding: 13px 16px; border-bottom: 1px solid var(--sc-border); background: var(--sc-surface); flex: 0 0 auto; }
.sc-chat-heading { min-width: 180px; }
.sc-chat-heading h2 { margin: 0; display: flex; align-items: center; gap: 7px; font-size: 15px; line-height: 1.4; font-weight: 670; }
.sc-chat-heading h2 svg { color: var(--sc-accent-text); }
.sc-chat-heading p { margin: 3px 0 0; font-size: 11.5px; color: var(--sc-text-3); line-height: 1.5; }
.sc-chat-head-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
.sc-scope-chip { display: inline-flex; align-items: center; gap: 5px; max-width: 280px; height: 30px; padding: 0 9px; border: 1px solid var(--sc-border); border-radius: 8px; background: var(--sc-surface); color: var(--sc-text-2); font-size: 11.5px; cursor: pointer; }
.sc-scope-chip:hover { background: var(--sc-muted); border-color: var(--sc-border-strong); }
.sc-scope-chip > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sc-scope-chip > svg:last-child { flex: 0 0 auto; transition: transform .16s; }
.sc-scope-chip[aria-expanded="true"] > svg:last-child { transform: rotate(180deg); }
.sc-chat-scope { flex: 0 0 auto; padding: 11px 16px 12px; background: var(--sc-muted); border-bottom: 1px solid var(--sc-border); }
.sc-chat-scope .sc-scope { background: var(--sc-surface); }
.sc-chat-messages { flex: 1; min-height: 0; overflow-y: auto; padding: 19px 18px 18px; display: flex; flex-direction: column; gap: 16px; scroll-behavior: smooth; background: radial-gradient(500px 220px at 100% 0, rgba(80, 105, 235, .045), transparent 70%), var(--sc-surface); }
.sc-chat-empty { margin: auto; max-width: 440px; text-align: center; padding: 16px 8px 24px; }
.sc-chat-empty-art { width: 54px; height: 54px; border-radius: 17px; display: grid; place-items: center; margin: 0 auto 13px; background: linear-gradient(145deg, var(--sc-accent-soft), var(--sc-violet-soft)); color: var(--sc-accent-text); }
.sc-chat-empty h3 { margin: 0; font-size: 16px; font-weight: 670; letter-spacing: -.01em; }
.sc-chat-empty p { margin: 7px auto 0; color: var(--sc-text-2); font-size: 12.5px; line-height: 1.8; max-width: 360px; }
.sc-suggestions { display: flex; flex-wrap: wrap; justify-content: center; gap: 7px; margin-top: 17px; }
.sc-suggestion { padding: 7px 11px; border: 1px solid var(--sc-border); border-radius: 9px; background: var(--sc-surface); color: var(--sc-text-2); font-size: 11.5px; line-height: 1.45; cursor: pointer; text-align: left; transition: border-color .15s, background .15s; }
.sc-suggestion:hover { border-color: var(--sc-accent); background: var(--sc-accent-soft); color: var(--sc-accent-text); }
.sc-msg { display: flex; align-items: flex-start; gap: 9px; max-width: 100%; }
.sc-msg.is-user { justify-content: flex-end; }
.sc-msg-avatar { width: 27px; height: 27px; border-radius: 8px; background: var(--sc-accent-soft); color: var(--sc-accent-text); display: grid; place-items: center; flex: 0 0 auto; margin-top: 1px; }
.sc-msg-main { min-width: 0; max-width: min(84%, 690px); display: flex; flex-direction: column; align-items: flex-start; }
.sc-msg.is-user .sc-msg-main { align-items: flex-end; max-width: min(78%, 600px); }
.sc-msg-bubble { padding: 10px 13px; border-radius: 4px 14px 14px 14px; background: var(--sc-muted); color: var(--sc-text); font-size: 13px; line-height: 1.75; overflow-wrap: anywhere; max-width: 100%; border: 1px solid transparent; }
.sc-msg.is-user .sc-msg-bubble { background: var(--sc-primary); color: #fff; border-radius: 14px 4px 14px 14px; white-space: pre-wrap; padding: 9px 13px; box-shadow: 0 4px 12px rgba(66, 99, 235, .16); }
.sc-msg-bubble p { margin: 0; }
.sc-msg-bubble .sc-md { font-size: 13px; line-height: 1.8; color: var(--sc-text); }
.sc-msg-bubble .sc-md h2 { font-size: 14.5px; margin-top: 1.05em; padding-bottom: 4px; border-bottom-color: var(--sc-border); }
.sc-msg-bubble .sc-md h3 { font-size: 13px; }
.sc-msg-bubble .sc-md code { background: var(--sc-surface); border-color: var(--sc-border); color: var(--sc-accent-text); }
.sc-msg-bubble .sc-md pre { background: var(--sc-surface); border-color: var(--sc-border); }
.sc-msg-bubble .sc-md blockquote { background: var(--sc-accent-soft); border-left-color: var(--sc-accent); color: var(--sc-text-2); }
.sc-msg-bubble .sc-md a { color: var(--sc-accent-text); }
.sc-msg-bubble .sc-cite-marker { background: var(--sc-accent-soft); color: var(--sc-accent-text); }
.sc-msg-bubble .sc-cite-marker:hover { background: var(--sc-primary-soft); }
.sc-msg-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 7px; margin-top: 5px; padding: 0 2px; color: var(--sc-text-3); font-size: 10.5px; line-height: 1.5; }
.sc-msg-meta span { display: inline-flex; align-items: center; gap: 3px; }
.sc-msg-meta .sc-gen-ai { color: var(--sc-text-2); }
.sc-msg-notice { display: flex; align-items: flex-start; gap: 5px; margin-top: 6px; padding: 6px 8px; border-radius: 7px; background: var(--sc-amber-soft); color: var(--sc-amber); font-size: 11px; line-height: 1.6; max-width: 100%; }
.sc-msg-notice svg { flex: 0 0 auto; margin-top: 2px; }
.sc-citations { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.sc-citation-chip { display: inline-flex; align-items: center; gap: 5px; max-width: 100%; padding: 4px 8px; border-radius: 7px; border: 1px solid color-mix(in srgb, var(--sc-accent) 20%, transparent); background: var(--sc-accent-soft); color: var(--sc-accent-text); cursor: pointer; font-size: 10.5px; line-height: 1.45; text-align: left; }
.sc-citation-chip:hover { background: var(--sc-primary-soft); }
.sc-citation-chip b { flex: 0 0 auto; width: 15px; height: 15px; border-radius: 4px; background: color-mix(in srgb, var(--sc-accent) 16%, transparent); display: grid; place-items: center; font-size: 9px; }
.sc-citation-chip span { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; max-width: 235px; }
.sc-typing { display: inline-flex; align-items: center; gap: 5px; color: var(--sc-text-2); font-size: 12px; padding: 10px 13px; }
.sc-typing-dots { display: inline-flex; gap: 3px; margin-right: 2px; }
.sc-typing-dots i { width: 5px; height: 5px; border-radius: 50%; background: var(--sc-accent); display: inline-block; animation: sc-pulse 1.25s infinite ease-in-out; }
.sc-typing-dots i:nth-child(2) { animation-delay: .16s; }
.sc-typing-dots i:nth-child(3) { animation-delay: .32s; }
.sc-chat-error { margin: 0; }
.sc-chat-composer { flex: 0 0 auto; padding: 11px 15px 12px; border-top: 1px solid var(--sc-border); background: var(--sc-surface); }
.sc-composer-box { display: flex; align-items: flex-end; gap: 8px; border: 1px solid var(--sc-border-strong); border-radius: 14px; padding: 5px 6px 5px 13px; background: var(--sc-surface); box-shadow: 0 2px 9px rgba(25, 36, 80, .04); transition: border-color .15s, box-shadow .15s; }
.sc-composer-box:focus-within { border-color: var(--sc-accent); box-shadow: 0 0 0 3px var(--sc-accent-soft); }
.sc-composer-box textarea { flex: 1; min-width: 0; border: 0; outline: none; resize: none; background: transparent; color: var(--sc-text); font-size: 13px; line-height: 1.65; padding: 8px 0 7px; min-height: 38px; max-height: 136px; }
.sc-composer-box textarea::placeholder { color: var(--sc-text-3); }
.sc-composer-send { flex: 0 0 auto; width: 35px; height: 35px; border: 0; border-radius: 10px; background: var(--sc-primary); color: #fff; display: grid; place-items: center; cursor: pointer; margin-bottom: 1px; transition: background .15s, opacity .15s; box-shadow: 0 3px 9px rgba(66, 99, 235, .22); }
.sc-composer-send:hover { background: var(--sc-primary-hover); }
.sc-composer-send:disabled { background: var(--sc-muted); color: var(--sc-text-3); box-shadow: none; cursor: not-allowed; opacity: .85; }
.sc-composer-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 6px; padding: 0 2px; color: var(--sc-text-3); font-size: 10.5px; line-height: 1.5; }
.sc-composer-foot span { min-width: 0; }
.sc-notes-tab-list { display: flex; flex-direction: column; gap: 11px; }
.sc-note-card { border: 1px solid var(--sc-border); border-radius: 14px; background: var(--sc-surface); padding: 16px 17px; box-shadow: var(--sc-shadow); }
.sc-note-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.sc-note-head h3 { margin: 5px 0 0; font-size: 14px; font-weight: 650; line-height: 1.5; overflow-wrap: anywhere; }
.sc-note-text { margin: 11px 0 0; padding: 10px 12px; border-left: 2.5px solid var(--sc-accent); border-radius: 0 8px 8px 0; background: var(--sc-muted); color: var(--sc-text-2); font-size: 12.5px; line-height: 1.75; white-space: pre-wrap; overflow-wrap: anywhere; }
.sc-note-foot { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-top: 11px; flex-wrap: wrap; }
.sc-note-foot span { font-size: 11px; color: var(--sc-text-3); }
.sc-modal-backdrop { position: fixed; inset: 0; z-index: 160; background: rgba(15, 20, 35, .44); display: flex; align-items: center; justify-content: center; padding: 24px; backdrop-filter: blur(3px); -webkit-backdrop-filter: blur(3px); }
.sc-modal { width: min(100%, 470px); max-height: calc(100vh - 48px); background: var(--sc-surface); color: var(--sc-text); border: 1px solid var(--sc-border); border-radius: 18px; box-shadow: var(--sc-shadow-lg); display: flex; flex-direction: column; overflow: hidden; animation: sc-modal-in .18s ease; }
@keyframes sc-modal-in { from { opacity: 0; transform: translateY(8px) scale(.985); } to { opacity: 1; transform: translateY(0) scale(1); } }
.sc-modal-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 19px 20px 0; flex: 0 0 auto; }
.sc-modal-head h2 { margin: 0; font-size: 17px; font-weight: 690; line-height: 1.45; letter-spacing: -.01em; }
.sc-modal-head p { margin: 5px 0 0; color: var(--sc-text-2); font-size: 12.5px; line-height: 1.65; }
.sc-modal-close { flex: 0 0 auto; width: 28px; height: 28px; margin: -3px -5px 0 0; display: grid; place-items: center; border: 0; border-radius: 8px; background: transparent; color: var(--sc-text-3); cursor: pointer; }
.sc-modal-close:hover { background: var(--sc-hover); color: var(--sc-text); }
.sc-modal-body { padding: 15px 20px 18px; overflow-y: auto; min-height: 0; }
.sc-modal-footer { display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 8px; padding: 12px 20px; border-top: 1px solid var(--sc-border); background: color-mix(in srgb, var(--sc-muted) 45%, var(--sc-surface)); flex: 0 0 auto; }
.sc-modal-footer .is-start { margin-right: auto; }
.sc-mode-cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; margin-top: 6px; }
.sc-mode-card { position: relative; display: flex; flex-direction: column; text-align: left; gap: 4px; padding: 11px 11px 12px; border: 1.5px solid var(--sc-border); border-radius: 11px; background: var(--sc-surface); color: inherit; cursor: pointer; }
.sc-mode-card:hover { border-color: var(--sc-border-strong); }
.sc-mode-card[aria-pressed="true"] { border-color: var(--sc-accent); background: var(--sc-accent-soft); }
.sc-mode-card-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 2px; }
.sc-mode-card-top > svg:first-child { color: var(--sc-accent-text); }
.sc-mode-card b { font-size: 13px; font-weight: 650; }
.sc-mode-card span { font-size: 11px; color: var(--sc-text-2); line-height: 1.6; }
.sc-mode-card .sc-mode-radio { width: 15px; height: 15px; border-radius: 50%; border: 1.5px solid var(--sc-border-strong); display: grid; place-items: center; color: transparent; flex: 0 0 auto; }
.sc-mode-card[aria-pressed="true"] .sc-mode-radio { border-color: var(--sc-accent); background: var(--sc-primary); color: #fff; }
.sc-ai-note { background: var(--sc-muted); border-radius: 10px; padding: 10px 11px; color: var(--sc-text-2); font-size: 11.5px; line-height: 1.75; margin: 4px 0 12px; }
.sc-ai-candidate { padding: 9px 11px; border: 1px solid var(--sc-border); border-radius: 10px; background: var(--sc-muted); margin-top: 10px; }
.sc-ai-candidate strong { display: block; font-size: 12.5px; font-weight: 620; overflow-wrap: anywhere; }
.sc-ai-candidate small { display: block; margin-top: 3px; color: var(--sc-text-3); font-size: 11px; line-height: 1.6; }
.sc-ai-refreshing { display: inline-flex; align-items: center; gap: 5px; }
.sc-citation-quote { margin: 10px 0 0; padding: 13px 14px; border-left: 3px solid var(--sc-accent); border-radius: 0 9px 9px 0; background: var(--sc-muted); color: var(--sc-text); font-size: 13px; line-height: 1.85; white-space: pre-wrap; overflow-wrap: anywhere; }
/* -------------------- Shared form controls and content editors -------------------- */
.sc-hero-copy { min-width: 0; position: relative; z-index: 1; }
.sc-fieldset { min-width: 0; margin: 0; padding: 0; border: 0; }
.sc-icon-btn { width: 28px; height: 28px; flex: 0 0 auto; display: inline-grid; place-items: center; padding: 0; border: 1px solid transparent; border-radius: 7px; background: transparent; color: var(--sc-text-3); cursor: pointer; transition: background .15s, color .15s, border-color .15s; }
.sc-icon-btn:hover:not(:disabled) { background: var(--sc-muted); color: var(--sc-text); }
.sc-icon-btn:focus-visible, .sc-stepper button:focus-visible, .sc-segmented button:focus-visible { outline: 2px solid var(--sc-accent); outline-offset: 1px; }
.sc-icon-btn:disabled { opacity: .3; cursor: not-allowed; }
.sc-doc-textarea { min-height: 430px; padding: 13px 15px; font-family: "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", system-ui, sans-serif; font-size: 13.5px; line-height: 1.9; tab-size: 2; }
.sc-editor-savebar { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; margin-top: 15px; padding-top: 13px; border-top: 1px solid var(--sc-border); }
.sc-editor-summary { display: inline-flex; align-items: center; min-height: 28px; padding: 3px 10px; border-radius: 8px; background: var(--sc-muted); color: var(--sc-text-2); font-size: 11.5px; font-weight: 590; font-variant-numeric: tabular-nums; line-height: 1.5; }

/* Exam blueprint builder: compact four-column grid that fits the side form panel */
.sc-bp { display: flex; flex-direction: column; overflow: hidden; border: 1px solid var(--sc-border); border-radius: 11px; background: var(--sc-surface); }
.sc-bp-head, .sc-bp .sc-bp-row { display: grid; grid-template-columns: minmax(52px, 1fr) 78px 78px 44px; align-items: center; column-gap: 4px; }
.sc-bp-head { padding: 7px 10px; border-bottom: 1px solid var(--sc-border); background: var(--sc-muted); color: var(--sc-text-3); font-size: 10.5px; font-weight: 650; line-height: 1.5; letter-spacing: .02em; }
.sc-bp-head > span { text-align: center; white-space: nowrap; }
.sc-bp-head > span:first-child { text-align: left; padding-left: 2px; }
.sc-bp-head > span:last-child { text-align: right; padding-right: 2px; }
.sc-bp .sc-bp-row { margin: 0; padding: 7px 10px; border-bottom: 1px solid var(--sc-border); border-radius: 0; }
.sc-bp-label { min-width: 0; overflow: hidden; color: var(--sc-text); font-size: 12px; font-weight: 590; line-height: 1.5; text-overflow: ellipsis; white-space: nowrap; }
.sc-bp-sub { color: var(--sc-text-2); font-size: 11.5px; font-weight: 560; line-height: 1.5; text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
.sc-bp-row.is-empty .sc-bp-label, .sc-bp-row.is-empty .sc-bp-sub { color: var(--sc-text-3); font-weight: 450; }
.sc-bp-row.is-empty .sc-stepper { opacity: .78; }
.sc-bp .sc-stepper { width: 100%; height: 28px; border-radius: 7px; }
.sc-bp .sc-stepper button { width: 22px; flex: 0 0 22px; }
.sc-bp .sc-stepper input { flex: 1 1 auto; width: 0; min-width: 0; padding: 0; }
.sc-bp .sc-bp-total { margin: 0; padding: 9px 11px; border-radius: 0; background: var(--sc-muted); }
.sc-bp .sc-bp-total strong { font-variant-numeric: tabular-nums; }

/* Exam editor */
.sc-exam-editor { min-width: 0; }
.sc-edit-section { margin-top: 18px; padding-top: 14px; border-top: 1px solid var(--sc-border); }
.sc-edit-section-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 7px; }
.sc-edit-section-head > div { min-width: 0; flex: 1; }
.sc-edit-section-head h4 { margin: 0; color: var(--sc-text); font-size: 13.5px; font-weight: 670; line-height: 1.5; }
.sc-edit-section-head p { margin: 4px 0 0; color: var(--sc-text-3); font-size: 11px; line-height: 1.65; }
.sc-edit-section-head > button { flex: 0 0 auto; }
.sc-edit-question { margin-top: 10px; padding: 12px 13px 4px; border: 1px solid var(--sc-border); border-radius: 12px; background: color-mix(in srgb, var(--sc-muted) 52%, var(--sc-surface)); }
.sc-edit-empty { margin: 8px 0 0; padding: 13px 12px; border: 1px dashed var(--sc-border-strong); border-radius: 10px; color: var(--sc-text-3); font-size: 12px; line-height: 1.65; text-align: center; }
.sc-edit-q-head { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; margin-bottom: 1px; }
.sc-edit-q-index { color: var(--sc-text); font-size: 12.5px; font-weight: 660; line-height: 1.6; margin-right: 2px; font-variant-numeric: tabular-nums; }
.sc-edit-q-tools { display: flex; align-items: center; flex-wrap: wrap; gap: 3px; margin-left: auto; }
.sc-edit-score { display: inline-flex; align-items: center; gap: 4px; margin: 0 3px 0 4px; color: var(--sc-text-3); font-size: 11px; line-height: 1.5; white-space: nowrap; }
.sc-edit-score .sc-input { width: 48px; height: 28px; padding: 0 3px; border-radius: 7px; font-size: 12px; font-weight: 600; text-align: center; }
.sc-edit-question > .sc-field { margin-top: 9px; }
.sc-option-editor { display: flex; flex-direction: column; gap: 6px; margin-top: 3px; }
.sc-option-edit-row { display: flex; align-items: center; gap: 6px; }
.sc-option-letter { width: 25px; height: 34px; flex: 0 0 auto; display: grid; place-items: center; border-radius: 7px; background: var(--sc-accent-soft); color: var(--sc-accent-text); font-size: 11.5px; font-weight: 700; line-height: 1; }
.sc-option-edit-row .sc-input { flex: 1; min-width: 0; }
.sc-exam-editor .sc-textarea { line-height: 1.75; }

/* Exam viewer and paper */
.sc-paper-scroll { min-width: 0; }
.sc-exam-statusbar { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; margin: 0 0 13px; padding: 10px 12px; border: 1px solid var(--sc-border); border-radius: 11px; background: var(--sc-muted); }
.sc-exam-status-copy { flex: 1; min-width: 190px; color: var(--sc-text-2); font-size: 11.5px; line-height: 1.65; }
.sc-exam-statusbar .sc-btn { flex: 0 0 auto; }
.sc-exam-paper { position: relative; padding: 30px 34px 32px; border-color: #dfe4ed; border-radius: 14px; box-shadow: 0 5px 22px rgba(24, 35, 70, .07); color: #202631; font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif; }
.sc-exam-paper-top { display: flex; align-items: center; justify-content: space-between; gap: 14px; margin-bottom: 10px; color: #67758d; font-size: 10.5px; font-weight: 650; line-height: 1.6; letter-spacing: .075em; }
.sc-exam-paper-top span:last-child { color: #4f6de2; white-space: nowrap; }
.sc-exam-paper-title { margin: 0; color: #151d2c; font-family: "Songti SC", "STSong", "Noto Serif CJK SC", "Source Han Serif SC", Georgia, serif; font-size: clamp(22px, 2.5vw, 28px); font-weight: 700; line-height: 1.42; letter-spacing: .012em; text-align: center; overflow-wrap: anywhere; }
.sc-exam-exameta { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 4px 15px; margin-top: 10px; padding-bottom: 16px; border-bottom: 1px solid #e4e8ef; color: #51607a; font-size: 11.5px; line-height: 1.7; font-variant-numeric: tabular-nums; }
.sc-exam-exameta span { display: inline-flex; align-items: center; white-space: nowrap; }
.sc-exam-instructions { margin: 14px 0 0; padding: 10px 12px; border-radius: 8px; background: #f5f7fb; color: #485873; font-size: 12px; line-height: 1.8; white-space: pre-line; overflow-wrap: anywhere; }
.sc-exam-fields { display: flex; align-items: center; flex-wrap: wrap; gap: 9px 21px; margin-top: 15px; color: #28354b; font-size: 12.5px; font-weight: 560; line-height: 1.7; }
.sc-exam-fields span { display: inline-flex; align-items: center; gap: 7px; white-space: nowrap; }
.sc-exam-fields span::after { content: ""; display: inline-block; height: 16px; border-bottom: 1px solid #9aa6b9; }
.sc-exam-fields span:nth-child(1)::after { width: 86px; }
.sc-exam-fields span:nth-child(2)::after { width: 68px; }
.sc-exam-fields span:nth-child(3)::after { width: 48px; }
.sc-exam-section { margin-top: 25px; }
.sc-exam-section-title { display: flex; align-items: center; gap: 7px; margin: 0 0 14px; color: #182338; font-size: 14.5px; font-weight: 700; line-height: 1.55; letter-spacing: .005em; }
.sc-exam-section-title::before { content: ""; width: 3px; height: 14px; flex: 0 0 auto; border-radius: 99px; background: #5a76ed; }
.sc-question-list { margin: 0; padding: 0; list-style: none; }
.sc-question { margin: 0 0 19px; padding: 0; }
.sc-question:last-child { margin-bottom: 0; }
.sc-question-row { display: grid; grid-template-columns: 25px minmax(0, 1fr) auto; align-items: start; column-gap: 6px; }
.sc-q-num { padding-top: 1px; color: #344665; font-size: 13px; font-weight: 660; line-height: 1.95; text-align: right; font-variant-numeric: tabular-nums; }
.sc-q-main { min-width: 0; }
.sc-q-stem { color: #1e2839; font-size: 13.5px; line-height: 1.95; white-space: pre-wrap; overflow-wrap: anywhere; }
.sc-q-options { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 5px 18px; margin-top: 7px; }
.sc-q-option { display: flex; align-items: flex-start; gap: 6px; color: #34445e; font-size: 13px; line-height: 1.8; overflow-wrap: anywhere; }
.sc-q-option-label { flex: 0 0 auto; color: #596b87; font-weight: 650; }
.sc-q-score { flex: 0 0 auto; padding-top: 4px; color: #77849a; font-size: 10.5px; font-weight: 500; line-height: 1.6; white-space: nowrap; font-variant-numeric: tabular-nums; }
.sc-answer-box { margin: 10px 0 0; padding: 10px 12px; border-left: 2.5px solid #5a76eb; border-radius: 0 8px 8px 0; background: #f4f7fd; color: #334562; font-size: 12px; line-height: 1.8; }
.sc-answer-line { display: flex; align-items: baseline; gap: 3px; }
.sc-answer-line + .sc-answer-line { margin-top: 5px; padding-top: 5px; border-top: 1px dashed #d9e1ef; }
.sc-answer-line strong { flex: 0 0 auto; color: #2e4bb4; font-weight: 660; white-space: nowrap; }
.sc-answer-value { min-width: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.sc-exam-end { margin: 25px 0 0; padding-top: 14px; border-top: 1px solid #e7ebf2; color: #8a96a8; font-size: 10.5px; letter-spacing: .13em; line-height: 1.6; text-align: center; }
.sc-print-stage .sc-exam-paper { width: 210mm; max-width: 100%; min-height: 260mm; margin: 0 auto; padding: 21mm 19mm 20mm; border: 1px solid #d8dde8; border-radius: 3px; background: #fff; box-shadow: 0 10px 36px rgba(25, 35, 65, .15); }

/* Chat source verification */
.sc-source-text { max-height: 56vh; overflow-y: auto; margin-top: 2px; padding: 14px 16px; border: 1px solid var(--sc-border); border-radius: 11px; background: var(--sc-muted); color: var(--sc-text); font-size: 13px; line-height: 1.95; white-space: pre-wrap; overflow-wrap: anywhere; scrollbar-width: thin; }
.sc-source-hit { padding: 1px 1px; border-radius: 3px; background: #ffe58f; color: #2f2608; box-shadow: 0 0 0 1px #ffe58f; }

.sc-toast { position: fixed; left: 50%; bottom: 28px; z-index: 260; transform: translateX(-50%); max-width: min(90vw, 560px); display: flex; align-items: flex-start; gap: 8px; padding: 10px 14px; border-radius: 11px; background: var(--dsw-alias-toast-bg, #1d2433); color: var(--dsw-alias-toast-label, #fff); box-shadow: 0 12px 34px rgba(0, 0, 0, .24); font-size: 12.5px; line-height: 1.55; animation: sc-toast-in .22s ease; }
@keyframes sc-toast-in { from { opacity: 0; transform: translate(-50%, 9px); } to { opacity: 1; transform: translate(-50%, 0); } }
.sc-toast.is-error svg { color: #ff9b8f; }
.sc-toast.is-success svg { color: #7be3bd; }
.sc-toast svg { flex: 0 0 auto; margin-top: 2px; }
.sc-print-overlay { position: fixed; inset: 0; z-index: 200; display: flex; flex-direction: column; background: #e9ecf3; }
.sc-print-bar { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; padding: 10px 20px; background: var(--sc-surface); color: var(--sc-text); border-bottom: 1px solid var(--sc-border); flex: 0 0 auto; z-index: 1; }
.sc-print-bar-title { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 620; min-width: 0; }
.sc-print-bar-title svg { color: var(--sc-accent-text); flex: 0 0 auto; }
.sc-print-bar-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 9px; }
.sc-print-check { display: inline-flex; align-items: center; gap: 5px; color: var(--sc-text-2); font-size: 12px; cursor: pointer; }
.sc-print-check input { accent-color: var(--sc-primary); width: 14px; height: 14px; margin: 0; }
.sc-print-stage { flex: 1; overflow-y: auto; padding: 24px 18px 42px; }
.sc-print-paper { width: 210mm; max-width: 100%; min-height: 260mm; margin: 0 auto; padding: 21mm 19mm 20mm; background: #fff; color: #202631; border: 1px solid #d8dde8; border-radius: 3px; box-shadow: 0 10px 36px rgba(25, 35, 65, .15); }
.sc-print-paper .sc-paper-head h2 { font-size: 24px; }
.sc-print-paper .sc-doc-body { margin-top: 20px; }
.sc-print-paper.sc-doc-print { padding: 22mm 20mm; }
.sc-print-doc-title { margin: 0 0 7px; font-size: 24px; line-height: 1.45; font-weight: 700; letter-spacing: .01em; color: #172033; font-family: "Songti SC", "STSong", "Noto Serif CJK SC", Georgia, serif; }
.sc-print-doc-kicker { color: #5b6981; font-size: 11px; letter-spacing: .1em; font-weight: 600; margin-bottom: 12px; }
.sc-print-doc-meta { padding-bottom: 13px; border-bottom: 1px solid #e4e9f0; color: #677389; font-size: 11px; line-height: 1.65; margin-bottom: 18px; }
.sc-print-plan-overview { margin: 0 0 19px; color: #4b5870; font-size: 12.5px; line-height: 1.85; white-space: pre-line; }
.sc-print-plan-sessions { display: grid; gap: 15px; }
.sc-print-plan-session { border: 1px solid #dfe5ee; border-radius: 9px; padding: 14px 16px; break-inside: avoid-page; }
.sc-print-plan-session-head { display: flex; align-items: flex-start; gap: 10px; }
.sc-print-plan-session-head > span:first-child { width: 27px; height: 27px; flex: 0 0 auto; border-radius: 8px; background: #eef2fe; color: #3956cb; display: grid; place-items: center; font-size: 11px; font-weight: 700; }
.sc-print-plan-session-head > div { flex: 1; min-width: 0; }
.sc-print-plan-session-head h3 { margin: 0; font-size: 14.5px; line-height: 1.55; color: #1d2c48; }
.sc-print-plan-session-head p { margin: 3px 0 0; font-size: 11.5px; line-height: 1.65; color: #66738a; }
.sc-print-plan-session-head > span:last-child { flex: 0 0 auto; color: #66738a; font-size: 10.5px; margin-top: 5px; }
.sc-print-plan-block { margin-top: 11px; }
.sc-print-plan-block h4 { margin: 0 0 4px; font-size: 11px; letter-spacing: .05em; color: #51617b; }
.sc-print-plan-block p { margin: 0; font-size: 12px; line-height: 1.75; color: #313e52; white-space: pre-line; }
.sc-print-plan-block ul { margin: 0; padding-left: 18px; color: #313e52; font-size: 12px; line-height: 1.8; }
.sc-print-plan-session .sc-timebar { margin-top: 2px; }
.sc-print-plan-session .sc-time-legend { font-size: 10.5px; }
@page { size: A4; margin: 15mm 16mm; }
@media print {
  html, body { height: auto !important; overflow: visible !important; background: #fff !important; }
  body > *:not(.sc-print-overlay) { display: none !important; }
  .sc-print-overlay { position: static !important; display: block !important; background: #fff !important; color: #000 !important; inset: auto !important; overflow: visible !important; height: auto !important; }
  .sc-print-bar { display: none !important; }
  .sc-print-stage { overflow: visible !important; padding: 0 !important; display: block !important; height: auto !important; background: #fff !important; }
  .sc-print-paper, .sc-print-stage .sc-exam-paper { width: auto !important; max-width: none !important; min-height: 0 !important; margin: 0 !important; padding: 0 !important; border: 0 !important; box-shadow: none !important; border-radius: 0 !important; background: #fff !important; color: #111 !important; }
  .sc-print-paper .sc-md { color: #151b26 !important; font-size: 12pt; line-height: 1.85; }
  .sc-print-paper .sc-md h1 { font-size: 19pt; }
  .sc-print-paper .sc-md h2 { font-size: 15pt; }
  .sc-print-paper .sc-md h3 { font-size: 13pt; }
  .sc-print-paper .sc-md h2, .sc-print-paper .sc-md h3, .sc-print-paper .sc-md h4 { break-after: avoid; }
  .sc-print-paper .sc-paper-section h3 { break-after: avoid; }
  .sc-print-paper .sc-paper-question { break-inside: avoid; }
  .sc-print-paper .sc-paper-options { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sc-print-paper .sc-answer-box, .sc-print-stage .sc-exam-paper .sc-answer-box { background: #f4f6fa !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .sc-print-paper .sc-paper-instructions { background: #f4f6fa !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .sc-print-paper .sc-md th { background: #f4f6fa !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .sc-print-paper a { color: inherit !important; text-decoration: none !important; }
}
@media (max-width: 760px) {
  .sc-topbar-inner, .sc-page { padding-left: 18px; padding-right: 18px; }
  .sc-hero { grid-template-columns: minmax(0, 1fr); padding: 30px 24px 28px; }
  .sc-hero-art { display: none; }
  .sc-stat-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sc-materials-top { grid-template-columns: minmax(0, 1fr); }
  .sc-course-head { flex-wrap: wrap; gap: 8px 10px; padding-top: 18px; }
  .sc-course-heading { flex: 1 1 calc(100% - 42px); }
  .sc-course-heading h1 { font-size: clamp(21px, 6.4vw, 27px); }
  .sc-course-head-actions { flex: 1 1 100%; justify-content: flex-start; padding-left: 30px; gap: 3px; }
  .sc-progress-pill { padding-left: 4px; margin-right: 2px; }
  .sc-tab { padding: 0 10px; }
  .sc-chat-shell { height: calc(100vh - 218px); }
}
@container (max-width: 810px) {
  .sc-workbench { grid-template-columns: minmax(0, 1fr); }
  .sc-form-panel { position: static; max-height: none; overflow: visible; }
  .sc-artifact-layout { grid-template-columns: minmax(0, 1fr); }
  .sc-notes { position: static; }
  .sc-notes textarea { min-height: 112px; }
  .sc-overview-grid { grid-template-columns: minmax(0, 1fr); }
}
@container (max-width: 600px) {
  .sc-stat-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sc-session-body { padding-left: 14px; }
  .sc-session-grid { grid-template-columns: minmax(0, 1fr); }
  .sc-paper { padding: 23px 18px 22px; }
  .sc-doc-paper { padding: 24px 19px 25px; }
  .sc-paper-options { grid-template-columns: minmax(0, 1fr); margin-left: 14px; }
  .sc-answer-box, .sc-answer-lines { margin-left: 14px; }
  .sc-editor-grid { grid-template-columns: minmax(0, 1fr); }
  .sc-material-actions { margin-left: 50px; flex: 1 1 100%; justify-content: flex-end; }
  .sc-material-head { gap: 10px; }
}
@media (prefers-reduced-motion: reduce) {
  .sc-root *, .sc-modal-backdrop *, .sc-print-overlay * { animation-duration: .001ms !important; animation-iteration-count: 1 !important; transition-duration: .001ms !important; scroll-behavior: auto !important; }
}
`

    const ICON_PATHS = {
      bookOpen: ['M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z', 'M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z'],
      book: ['M4 19.5A2.5 2.5 0 0 1 6.5 17H20', 'M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z'],
      library: ['m16 6 4 14', 'M12 6v14', 'M8 8v12', 'M4 4v16'],
      plus: ['M12 5v14', 'M5 12h14'],
      minus: ['M5 12h14'],
      arrowLeft: ['M19 12H5', 'm12 19-7-7 7-7'],
      arrowRight: ['M5 12h14', 'm12 5 7 7-7 7'],
      chevronDown: ['m6 9 6 6 6-6'],
      chevronRight: ['m9 18 6-6-6-6'],
      upload: ['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'm17 8-5-5-5 5', 'M12 3v12'],
      trash: ['M3 6h18', 'M8 6V4h8v2', 'M19 6l-1 14H6L5 6', 'M10 11v6', 'M14 11v6'],
      fileText: ['M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z', 'M14 2v6h6', 'M8 13h8', 'M8 17h6'],
      sparkles: ['m12 3-1.9 5.1L5 10l5.1 1.9L12 17l1.9-5.1L19 10l-5.1-1.9z', 'M19 3v4', 'M17 5h4', 'M5 18v3', 'M3.5 19.5h3'],
      edit: ['M12 20h9', 'M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z'],
      copy: ['M9 9h11v11H9z', 'M5 15H4V4h11v1'],
      printer: ['M6 9V2h12v7', 'M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2', 'M6 14h12v8H6z'],
      check: ['m20 6-11 11-5-5'],
      checkCircle: ['M22 11.08V12a10 10 0 1 1-5.93-9.14', 'm22 4-10 10.01-3-3'],
      circle: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z'],
      close: ['M18 6 6 18', 'm6 6 12 12'],
      send: ['m22 2-7 20-4-9-9-4z', 'M22 2 11 13'],
      message: ['M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'],
      clock: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 6v6l4 2'],
      target: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12z', 'M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z'],
      refresh: ['M3 12a9 9 0 0 1 15-6l3 3', 'M21 3v6h-6', 'M21 12a9 9 0 0 1-15 6l-3-3', 'M3 21v-6h6'],
      alert: ['M12 9v4', 'M12 17h.01', 'M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z'],
      info: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 16v-4', 'M12 8h.01'],
      sliders: ['M4 21v-7', 'M4 10V3', 'M12 21v-9', 'M12 8V3', 'M20 21v-5', 'M20 12V3', 'M1 14h6', 'M9 8h6', 'M17 16h6'],
      clipboard: ['M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2', 'M9 2h6v4H9z'],
      notebook: ['M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5z', 'M8 7h7', 'M8 11h5'],
      lightbulb: ['M9 18h6', 'M10 22h4', 'M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.4 1 2.3h6c0-.9.4-1.8 1-2.3A7 7 0 0 0 12 2z'],
      list: ['M8 6h13', 'M8 12h13', 'M8 18h13', 'M3 6h.01', 'M3 12h.01', 'M3 18h.01'],
      layout: ['M3 3h18v18H3z', 'M3 9h18', 'M9 21V9'],
      layers: ['m12 2 10 5-10 5L2 7z', 'm2 17 10 5 10-5', 'm2 12 10 5 10-5'],
      user: ['M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2', 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'],
      graduation: ['M22 10 12 5 2 10l10 5z', 'M6 12v5c3 3 9 3 12 0v-5', 'M22 10v6'],
      compass: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'm16.2 7.8-2.1 6.3-6.3 2.1 2.1-6.3z'],
      arrowUp: ['M12 19V5', 'm5 12 7-7 7 7'],
      arrowDown: ['M12 5v14', 'm19 12-7 7-7-7'],
      eye: ['M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'],
      eyeOff: ['M17.94 17.94A10.07 10.07 0 0 1 12 19c-7 0-10-7-10-7a18.45 18.45 0 0 1 5.06-5.94', 'M9.9 4.24A9.12 9.12 0 0 1 12 5c7 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19', 'M14.12 14.12a3 3 0 1 1-4.24-4.24', 'M1 1l22 22'],
      presentation: ['M3 3h18v13H3z', 'M8 21l4-4 4 4', 'M8 9h8', 'M8 12h5'],
    }
    function Icon({ name, size = 17, stroke = 1.8, className = '' }) {
      const paths = ICON_PATHS[name] || ICON_PATHS.circle
      return h('svg', { className, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: stroke, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true', focusable: 'false' }, paths.map((d, i) => h('path', { key: i, d })))
    }

    function cx(...parts) { return parts.filter(Boolean).join(' ') }
    function fmtNum(value) { return Number(value || 0).toLocaleString('zh-CN') }
    function fmtDuration(minutes) {
      const m = Math.max(1, Math.round(Number(minutes) || 0))
      if (m < 60) return `${m} 分钟`
      const hours = Math.floor(m / 60)
      const rest = m % 60
      return rest ? `${hours} 小时 ${rest} 分钟` : `${hours} 小时`
    }
    function fmtSize(bytes) {
      const n = Number(bytes) || 0
      if (n < 1024) return `${n} B`
      if (n < 1024 * 1024) return `${(n / 1024).toFixed(n < 10240 ? 1 : 0)} KB`
      return `${(n / 1024 / 1024).toFixed(1)} MB`
    }
    function fmtDate(iso, withTime = true) {
      if (!iso) return ''
      const date = new Date(iso)
      if (Number.isNaN(date.getTime())) return ''
      const now = new Date()
      const sameYear = date.getFullYear() === now.getFullYear()
      const day = `${date.getMonth() + 1} 月 ${date.getDate()} 日`
      const prefix = sameYear ? day : `${date.getFullYear()} 年 ${day}`
      if (!withTime) return prefix
      const hh = String(date.getHours()).padStart(2, '0')
      const mm = String(date.getMinutes()).padStart(2, '0')
      return `${prefix} ${hh}:${mm}`
    }
    function extLabel(ext) { return String(ext || '').toUpperCase() || '文件' }
    function fmtFormat(ext) { return ext === 'markdown' ? 'MD' : extLabel(ext) }
    function modeLabel(mode) { return mode === 'teach' ? '教学' : '自学' }
    function kindLabel(kind) { return ARTIFACT_LABEL[kind] || kind }
    function parseCourseMeta(error) {
      const code = error?.code || 'ERROR'
      const offline = ['AI_UNAVAILABLE', 'NO_MODEL', 'AI_FORMAT', 'NETWORK?'].includes(code)
      return { code, offline }
    }

    async function api(pathname, { method = 'GET', body } = {}) {
      let response
      try {
        response = await fetch(API + pathname, {
          method,
          headers: body !== undefined ? { 'content-type': 'application/json' } : undefined,
          body: body !== undefined ? JSON.stringify(body) : undefined,
          credentials: 'same-origin',
        })
      } catch (cause) {
        const error = new Error('无法连接到本地插件服务，请确认应用仍在运行后重试。')
        error.code = 'NETWORK'
        throw error
      }
      let payload = null
      try { payload = await response.json() } catch { /* non-JSON failure */ }
      if (!response.ok) {
        const detail = payload?.error
        const error = new Error(detail?.message || `请求失败（${response.status}）`)
        error.code = detail?.code || `HTTP_${response.status}`
        error.status = response.status
        throw error
      }
      return payload
    }

    function readFileBase64(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onerror = () => reject(new Error('读取本地文件失败，请重试。'))
        reader.onload = () => {
          const result = typeof reader.result === 'string' ? reader.result : ''
          const comma = result.indexOf(',')
          if (comma < 0) { reject(new Error('读取本地文件失败，请重试。')); return }
          resolve(result.slice(comma + 1))
        }
        reader.readAsDataURL(file)
      })
    }

    function allScope() { return { all: true } }
    function scopeFromItems(items) {
      const unique = []
      const seen = new Set()
      for (const item of items) {
        const key = `${item.materialId}::${item.chapterId}`
        if (seen.has(key)) continue
        seen.add(key)
        unique.push({ materialId: item.materialId, chapterId: item.chapterId })
      }
      const total = arguments[1] || 0
      if (total > 0 && unique.length === total) return { all: true }
      return { all: false, items: unique }
    }
    function scopeTotalChapters(course) {
      return (course?.materials || []).reduce((sum, material) => sum + (material.chapters?.length || 0), 0)
    }
    function scopeItems(course, scope) {
      if (scope?.all) {
        return (course?.materials || []).flatMap((material) => (material.chapters || []).map((chapter) => ({ materialId: material.id, chapterId: chapter.id })))
      }
      return Array.isArray(scope?.items) ? scope.items : []
    }
    function scopeStats(course, scope) {
      const items = scopeItems(course, scope)
      const totalChapters = scopeTotalChapters(course)
      const materialIds = new Set(items.map((item) => item.materialId))
      return { chapters: items.length, materials: materialIds.size, totalChapters, books: (course?.materials || []).length }
    }
    function scopeValid(course, scope) {
      if (!scope) return false
      if (scope.all) return (course?.materials || []).length > 0
      if (!Array.isArray(scope.items) || scope.items.length === 0) return false
      return scope.items.every((item) => (course.materials || []).some((material) => material.id === item.materialId && (material.chapters || []).some((chapter) => chapter.id === item.chapterId)))
    }
    function scopeSummary(course, scope) {
      if (!scope) return '未选择范围'
      if (scope.all) return '全部教材'
      const stats = scopeStats(course, scope)
      if (!stats.chapters) return '未选择范围'
      if (stats.materials === 1) {
        const material = (course.materials || []).find((entry) => entry.id === scope.items[0].materialId)
        if (material && material.chapters.length === stats.chapters) return `${material.title}（全书）`
        if (stats.chapters === 1) {
          const chapter = material?.chapters.find((entry) => entry.id === scope.items[0].chapterId)
          return chapter ? `${material.title} · ${chapter.title}` : '已选 1 个章节'
        }
        return `${material?.title || '教材'} · ${stats.chapters} 个章节`
      }
      return `${stats.materials} 本教材 · ${stats.chapters} 个章节`
    }
    function countSelectedChapters(course, scope, materialId) {
      const items = scopeItems(course, scope)
      return items.filter((item) => item.materialId === materialId).length
    }
    function pruneScope(course, scope) {
      if (!scope) return null
      if (scope.all) return (course?.materials || []).length > 0 ? { all: true } : { all: false, items: [] }
      const materials = course?.materials || []
      const items = (Array.isArray(scope.items) ? scope.items : []).filter((item) => materials.some((material) => material.id === item.materialId && (material.chapters || []).some((chapter) => chapter.id === item.chapterId)))
      if (items.length === (scope.items || []).length) return scope
      const total = materials.reduce((sum, material) => sum + (material.chapters?.length || 0), 0)
      if (total > 0 && items.length === total) return { all: true }
      return { all: false, items }
    }

    function dedupeArtifacts(course) {
      const items = [
        ...(course.plans || []).map((artifact) => ({ ...artifact, kind: 'plan' })),
        ...(course.guides || []).map((artifact) => ({ ...artifact, kind: artifact.kind === 'lesson' ? 'lesson' : 'guide' })),
        ...(course.exams || []).map((artifact) => ({ ...artifact, kind: 'exam' })),
      ]
      return items.sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')))
    }
    function findArtifactInCourse(course, kind, id) {
      if (!course || !id) return null
      if (kind === 'plan') return (course.plans || []).find((entry) => entry.id === id) || null
      if (kind === 'exam') return (course.exams || []).find((entry) => entry.id === id) || null
      return (course.guides || []).find((entry) => entry.id === id && (entry.kind || 'guide') === kind) || null
    }
    function progressDone(course, id) { return Boolean(course?.progress?.[id]?.done) }

    function scopeSuggestion(course) {
      const totalMinutes = (course?.materials || []).reduce((sum, entry) => sum + (Number(entry.estimatedMinutes) || 0), 0)
      return Math.max(1, Math.min(12, Math.ceil((totalMinutes || 60) / 45)))
    }

    /* ----------------------------- Markdown ----------------------------- */
    function renderInline(text, opts = {}, prefix = 't') {
      const source = String(text ?? '')
      const pattern = /\*\*([^*]+)\*\*|`([^`]+)`|\[(\d{1,2})\]|\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g
      const nodes = []
      let last = 0
      let match
      let index = 0
      while ((match = pattern.exec(source))) {
        if (match.index > last) nodes.push(source.slice(last, match.index))
        const key = `${prefix}-${index++}`
        if (match[1] !== undefined) {
          nodes.push(h('strong', { key }, renderInline(match[1], opts, key)))
        } else if (match[2] !== undefined) {
          nodes.push(h('code', { key }, match[2]))
        } else if (match[3] !== undefined) {
          const ref = Number(match[3])
          const citation = (opts.citations || []).find((entry) => Number(entry.ref) === ref)
          if (citation && opts.onCite) {
            nodes.push(h('button', {
              key, type: 'button', className: 'sc-cite-marker', title: `查看出处 ${ref}：${citation.materialTitle} · ${citation.chapterTitle}`,
              'aria-label': `查看引用出处 ${ref}`,
              onClick: () => opts.onCite(citation),
            }, String(ref)))
          } else nodes.push(match[0])
        } else if (match[4] !== undefined) {
          nodes.push(h('a', { key, href: match[5], target: '_blank', rel: 'noreferrer noopener' }, match[4]))
        }
        last = pattern.lastIndex
      }
      if (last < source.length) nodes.push(source.slice(last))
      return nodes
    }

    function splitTableRow(line) {
      return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim())
    }
    function parseMarkdownBlocks(source) {
      const lines = String(source ?? '').replace(/\r\n?/g, '\n').split('\n')
      const blocks = []
      let i = 0
      const startsBlock = (line) => /^\s*(#{1,4})\s+/.test(line) || /^\s*```/.test(line) || /^\s*>/.test(line) || /^\s*([-*_])(?:\s*\1){2,}\s*$/.test(line) || /^\s*(?:[-*+]|\d+[.)])\s+/.test(line)
      while (i < lines.length) {
        const line = lines[i]
        if (!line.trim()) { i += 1; continue }
        const fence = line.match(/^\s*```([\w-]*)\s*$/)
        if (fence) {
          const code = []
          i += 1
          while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) { code.push(lines[i]); i += 1 }
          i += 1
          blocks.push({ type: 'code', lang: fence[1] || '', text: code.join('\n') })
          continue
        }
        const heading = line.match(/^\s*(#{1,4})\s+(.+?)\s*#*\s*$/)
        if (heading) { blocks.push({ type: `h${heading[1].length}`, text: heading[2] }); i += 1; continue }
        if (/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(line)) { blocks.push({ type: 'hr' }); i += 1; continue }
        if (/^\s*\|.*\|\s*$/.test(line) && i + 1 < lines.length && /^\s*\|?.*\|.*\|?\s*$/.test(lines[i + 1]) && splitTableRow(lines[i + 1]).every((cell) => /^:?-{2,}:?$/.test(cell))) {
          const header = splitTableRow(line)
          i += 2
          const rows = []
          while (i < lines.length && lines[i].includes('|') && lines[i].trim()) { rows.push(splitTableRow(lines[i])); i += 1 }
          blocks.push({ type: 'table', header, rows })
          continue
        }
        if (/^\s*>/.test(line)) {
          const quote = []
          while (i < lines.length && /^\s*>/.test(lines[i])) { quote.push(lines[i].replace(/^\s*>\s?/, '')); i += 1 }
          blocks.push({ type: 'quote', text: quote.join('\n') })
          continue
        }
        if (/^\s*(?:[-*+]|\d+[.)])\s+/.test(line)) {
          const ordered = /^\s*\d+[.)]\s+/.test(line)
          const items = []
          while (i < lines.length) {
            const item = lines[i].match(/^\s*(?:([-*+])|(\d+)[.)])\s+(.*)$/)
            if (!item) {
              if (items.length && /^\s{2,}\S/.test(lines[i]) && lines[i].trim()) { items[items.length - 1] += `\n${lines[i].trim()}`; i += 1; continue }
              break
            }
            const isOrdered = Boolean(item[2])
            if (isOrdered !== ordered) break
            items.push(item[3])
            i += 1
          }
          blocks.push({ type: ordered ? 'ol' : 'ul', items })
          continue
        }
        const para = [line.trim()]
        i += 1
        while (i < lines.length && lines[i].trim() && !startsBlock(lines[i])) {
          if (lines[i].includes('|') && i + 1 < lines.length && splitTableRow(lines[i + 1]).every((cell) => /^:?-{2,}:?$/.test(cell))) break
          para.push(lines[i].trim())
          i += 1
        }
        blocks.push({ type: 'p', text: para.join('\n') })
      }
      return blocks
    }

    function Markdown({ text, citations = [], onCite }) {
      const blocks = useMemo(() => parseMarkdownBlocks(text), [text])
      const opts = { citations, onCite }
      const children = blocks.map((block, index) => {
        const key = `b${index}`
        switch (block.type) {
          case 'h1': case 'h2': case 'h3': case 'h4':
            return h(block.type, { key }, renderInline(block.text, opts, key))
          case 'hr': return h('hr', { key })
          case 'quote':
            return h('blockquote', { key }, block.text.split('\n').map((part, n) => h('p', { key: n }, renderInline(part, opts, `${key}-${n}`))))
          case 'code':
            return h('pre', { key }, h('code', null, block.text))
          case 'ul': case 'ol':
            return h(block.type, { key }, block.items.map((item, n) => h('li', { key: n }, renderInline(item, opts, `${key}-${n}`))))
          case 'table':
            return h('div', { key, className: 'sc-md-table-wrap' }, h('table', null,
              h('thead', null, h('tr', null, block.header.map((cell, n) => h('th', { key: n }, renderInline(cell, opts, `${key}-h${n}`))))),
              h('tbody', null, block.rows.map((row, r) => h('tr', { key: r }, block.header.map((_, n) => h('td', { key: n }, renderInline(row[n] || '', opts, `${key}-${r}-${n}`))))))))
          default:
            return h('p', { key, style: { whiteSpace: 'pre-line' } }, renderInline(block.text, opts, key))
        }
      })
      return h('div', { className: 'sc-md' }, children)
    }

    /* ------------------------------ UI primitives ------------------------------ */
    function Spinner({ size }) { return h('span', { className: 'sc-spinner', style: size ? { width: size, height: size } : undefined, 'aria-hidden': 'true' }) }
    function EmptyState({ icon = 'bookOpen', title, description, children, warn = false }) {
      return h('div', { className: cx('sc-empty', warn && 'is-warn') },
        h('div', { className: 'sc-empty-icon' }, h(Icon, { name: icon, size: 23 })),
        h('h3', null, title),
        description ? h('p', null, description) : null,
        children ? h('div', { className: 'sc-empty-actions' }, children) : null)
    }
    function Callout({ tone = 'info', icon = 'info', children, className = '' }) {
      return h('div', { className: cx('sc-callout', `sc-callout-${tone}`, className), role: tone === 'error' ? 'alert' : undefined },
        h(Icon, { name: icon, size: 16 }), h('div', { className: 'sc-callout-body' }, children))
    }
    function Field({ label, hint, extra, children, className = '' }) {
      return h('div', { className: cx('sc-field', className) },
        label ? h('div', { className: 'sc-label' }, h('span', null, label), extra || null) : null,
        children,
        hint ? h('p', { className: 'sc-hint' }, hint) : null)
    }
    function Segmented({ options, value, onChange, block = false, disabled = false, label }) {
      return h('div', { className: cx('sc-segmented', block && 'is-block'), role: 'group', 'aria-label': label },
        options.map((option) => h('button', {
          key: option.value, type: 'button', 'aria-pressed': value === option.value, disabled: disabled || option.disabled,
          title: option.title || undefined, onClick: () => { if (!disabled && value !== option.value) onChange(option.value) },
        }, option.label)))
    }
    function Stepper({ value, onChange, min = 1, max = 99, step = 1, label, small = false, disabled = false }) {
      const set = (next) => {
        const n = Number(next)
        if (!Number.isFinite(n)) return
        onChange(Math.max(min, Math.min(max, Math.round(n))))
      }
      return h('div', { className: cx('sc-stepper', small && 'is-sm') },
        h('button', { type: 'button', 'aria-label': `减少${label || ''}`, disabled: disabled || value <= min, onClick: () => set(value - step) }, h(Icon, { name: 'minus', size: 12 })),
        h('input', { type: 'number', inputMode: 'numeric', min, max, step, value, 'aria-label': label, disabled, onChange: (event) => set(event.target.value), onBlur: (event) => { if (event.target.value === '' || !Number.isFinite(Number(event.target.value))) set(value) } }),
        h('button', { type: 'button', 'aria-label': `增加${label || ''}`, disabled: disabled || value >= max, onClick: () => set(value + step) }, h(Icon, { name: 'plus', size: 12 })))
    }
    function NoticeBanner({ artifact, onConfigure }) {
      if (!artifact?.notice) return null
      return h(Callout, { tone: 'warn', icon: 'alert', className: 'sc-notice-inline' },
        h('strong', null, artifact.generator === 'local' ? '本稿由离线基础版整理：' : '提示：'), artifact.notice,
        onConfigure ? h('button', { type: 'button', className: 'sc-btn sc-btn-sm sc-btn-soft', style: { marginLeft: 8, verticalAlign: 'middle' }, onClick: onConfigure }, '配置 AI 模型') : null)
    }
    function GeneratorBadge({ artifact, onConfigure }) {
      if (!artifact) return null
      const offline = artifact.generator === 'local'
      return h('span', { className: cx('sc-badge', offline ? 'sc-badge-amber' : 'sc-badge-blue'), title: offline ? '未调用 AI，由本地规则生成基础稿' : `AI 生成${artifact.model ? ` · ${artifact.model}` : ''}` },
        h(Icon, { name: offline ? 'layers' : 'sparkles', size: 11 }), offline ? '离线基础版' : 'AI 生成', artifact.model && !offline ? ` · ${artifact.model}` : '')
    }

    let modalUid = 0
    function Modal({ title, description, onClose, children, footer, width = 470 }) {
      const ref = useRef(null)
      const idRef = useRef(null)
      if (!idRef.current) idRef.current = `sc-modal-title-${++modalUid}`
      useEffect(() => {
        const previous = document.activeElement
        const oldOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        const node = ref.current
        const timer = window.setTimeout(() => {
          if (!node) return
          const target = node.querySelector('textarea, input:not([type="checkbox"]):not([type="radio"]):not([type="file"]), select, button:not(.sc-modal-close)')
          if (target && typeof target.focus === 'function') target.focus({ preventScroll: true })
        }, 30)
        return () => {
          window.clearTimeout(timer)
          document.body.style.overflow = oldOverflow
          if (previous && typeof previous.focus === 'function' && document.contains(previous)) {
            try { previous.focus({ preventScroll: true }) } catch { /* focus restoration is best effort */ }
          }
        }
      }, [])
      useEffect(() => {
        const handler = (event) => {
          if (event.key === 'Escape') { event.stopPropagation(); onClose?.() }
          if (event.key === 'Tab' && ref.current) {
            const nodes = Array.from(ref.current.querySelectorAll('button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])')).filter((el) => !el.disabled && el.offsetParent !== null)
            if (!nodes.length) return
            const first = nodes[0]
            const last = nodes[nodes.length - 1]
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
            else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
          }
        }
        document.addEventListener('keydown', handler)
        return () => document.removeEventListener('keydown', handler)
      }, [onClose])
      return ReactDOM.createPortal(h('div', {
        className: 'sc-modal-backdrop', onMouseDown: (event) => { if (event.target === event.currentTarget) onClose?.() },
      }, h('div', { className: 'sc-modal', ref, role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': idRef.current, style: { width: `min(100%, ${width}px)` } },
        h('div', { className: 'sc-modal-head' },
          h('div', null, h('h2', { id: idRef.current }, title), description ? h('p', null, description) : null),
          h('button', { type: 'button', className: 'sc-modal-close', 'aria-label': '关闭', onClick: onClose }, h(Icon, { name: 'close', size: 17 }))),
        h('div', { className: 'sc-modal-body' }, children),
        footer ? h('div', { className: 'sc-modal-footer' }, footer) : null)), document.body)
    }
    function ConfirmModal({ title, description, confirmLabel = '确认', cancelLabel = '取消', tone = 'primary', busy = false, onConfirm, onClose, children }) {
      return h(Modal, {
        title, description, onClose: busy ? () => {} : onClose, width: 430,
        footer: [
          h('button', { key: 'cancel', type: 'button', className: 'sc-btn sc-btn-secondary', disabled: busy, onClick: onClose }, cancelLabel),
          h('button', { key: 'ok', type: 'button', className: cx('sc-btn', tone === 'danger' ? 'sc-btn-danger' : 'sc-btn-primary'), disabled: busy, onClick: onConfirm }, busy ? h(Spinner) : null, confirmLabel),
        ],
      }, children)
    }

    /* --------------------------- Shared ScopePicker --------------------------- */
    function ScopePicker({ course, value, onChange, disabled = false, compact = false }) {
      const materials = course?.materials || []
      const [expanded, setExpanded] = useState(() => new Set(materials.length <= 2 ? materials.map((material) => material.id) : []))
      const selected = useMemo(() => new Set(scopeItems(course, value).map((item) => `${item.materialId}::${item.chapterId}`)), [course, value])
      const stats = scopeStats(course, value)
      const total = scopeTotalChapters(course)
      const toggleMaterial = (materialId) => setExpanded((current) => { const next = new Set(current); next.has(materialId) ? next.delete(materialId) : next.add(materialId); return next })
      if (materials.length === 0) {
        return h('div', { className: 'sc-scope' }, h('div', { className: 'sc-scope-sum' }, '还没有可引用的教材，请先导入教材。'))
      }
      const emit = (items) => onChange(scopeFromItems(items, total))
      const setChapter = (materialId, chapterId, checked) => {
        const next = new Map()
        for (const item of scopeItems(course, value)) next.set(`${item.materialId}::${item.chapterId}`, item)
        const key = `${materialId}::${chapterId}`
        if (checked) next.set(key, { materialId, chapterId })
        else next.delete(key)
        emit(Array.from(next.values()))
      }
      const setBook = (material, checked) => {
        const next = new Map()
        for (const item of scopeItems(course, value)) next.set(`${item.materialId}::${item.chapterId}`, item)
        for (const chapter of material.chapters || []) {
          const key = `${material.id}::${chapter.id}`
          if (checked) next.set(key, { materialId: material.id, chapterId: chapter.id })
          else next.delete(key)
        }
        emit(Array.from(next.values()))
      }
      const selectAll = () => onChange(allScope())
      const clear = () => onChange({ all: false, items: [] })
      return h('div', { className: 'sc-scope', 'aria-label': '选择教材范围' },
        h('div', { className: 'sc-scope-top' },
          h('span', { className: 'sc-badge sc-badge-blue' }, h(Icon, { name: 'target', size: 11 }), stats.chapters ? `已选 ${stats.chapters} / ${total} 节` : '尚未选择'),
          h('div', { style: { display: 'flex', gap: 2 } },
            h('button', { type: 'button', className: 'sc-scope-toggle', disabled: disabled || selected.size === total, onClick: selectAll }, '全部教材'),
            h('button', { type: 'button', className: 'sc-scope-toggle', disabled: disabled || selected.size === 0, onClick: clear }, '清空'))),
        h('div', { className: 'sc-scope-sum', style: { marginTop: 2 } }, scopeSummary(course, value)),
        h('div', { className: 'sc-scope-body' }, materials.map((material) => {
          const chapters = material.chapters || []
          const picked = countSelectedChapters(course, value, material.id)
          const open = expanded.has(material.id) || picked > 0
          const allPicked = chapters.length > 0 && picked === chapters.length
          return h('div', { key: material.id, className: 'sc-scope-book' },
            h('div', { className: 'sc-scope-book-head' },
              h('label', { className: 'sc-check', style: { flex: 1 } },
                h('input', {
                  type: 'checkbox', checked: allPicked, disabled: disabled || chapters.length === 0,
                  ref: (node) => { if (node) node.indeterminate = picked > 0 && !allPicked },
                  onChange: (event) => setBook(material, event.target.checked),
                }),
                h('span', { className: 'sc-scope-book-title' }, material.title, h('small', null, `${material.chapterCount || chapters.length} 章 · 约 ${fmtNum(material.charCount)} 字${picked ? ` · 已选 ${picked} 节` : ''}`))),
              h('button', { type: 'button', className: 'sc-scope-toggle', 'aria-expanded': open, onClick: () => toggleMaterial(material.id) }, open ? '收起' : '按章选')),
            open ? h('div', { className: 'sc-scope-chapters' }, chapters.map((chapter) => h('label', { key: chapter.id, className: 'sc-check' },
              h('input', { type: 'checkbox', checked: selected.has(`${material.id}::${chapter.id}`), disabled, onChange: (event) => setChapter(material.id, chapter.id, event.target.checked) }),
              h('span', null, chapter.title, h('small', null, `${fmtNum(chapter.charCount)} 字`))))) : null)
        })),
        !compact && !scopeValid(course, value) && selected.size === 0 ? h('p', { className: 'sc-scope-empty' }, '至少选择一章；不确定时可直接点“全部教材”。') : null)
    }

    /* --------------------------- AI connection modal --------------------------- */
    function AISettingsModal({ ai, onClose, onState, notify }) {
      const [choice, setChoice] = useState(() => {
        const saved = ai?.configured
        if (saved && (ai.candidates || []).some((entry) => entry.provider === saved.provider && entry.model === saved.model)) return `${saved.provider}::${saved.model}`
        return 'auto'
      })
      const [query, setQuery] = useState('')
      const [busy, setBusy] = useState(false)
      const [refreshing, setRefreshing] = useState(false)
      const [error, setError] = useState('')
      const candidates = ai?.candidates || []
      const filtered = candidates.filter((entry) => {
        const q = query.trim().toLowerCase()
        if (!q) return true
        return `${entry.name} ${entry.model} ${entry.providerName} ${entry.description || ''}`.toLowerCase().includes(q)
      })
      const autoTarget = ai?.selected
      const refresh = async () => {
        setRefreshing(true); setError('')
        try {
          const payload = await api('/settings/ai/refresh', { method: 'POST', body: {} })
          onState(payload.state)
          notify('已刷新可选模型')
        } catch (err) { setError(err.message) } finally { setRefreshing(false) }
      }
      const save = async () => {
        setBusy(true); setError('')
        try {
          let body = {}
          if (choice !== 'auto') {
            const [provider, ...rest] = choice.split('::')
            body = { provider, model: rest.join('::') }
          }
          const payload = await api('/settings/ai', { method: 'POST', body })
          onState(payload.state)
          notify(choice === 'auto' ? '已恢复为自动选择模型' : '已保存本插件的 AI 模型')
          onClose()
        } catch (err) { setError(err.message); setBusy(false) }
      }
      const row = (key, title, detail, badge, checked) => h('button', {
        key, type: 'button', role: 'radio', 'aria-checked': checked, onClick: () => { if (!busy) setChoice(key) },
        style: {
          display: 'flex', alignItems: 'flex-start', gap: 10, width: '100%', textAlign: 'left', padding: '10px 11px',
          border: `1.5px solid ${checked ? 'var(--sc-accent)' : 'var(--sc-border)'}`, borderRadius: 10,
          background: checked ? 'var(--sc-accent-soft)' : 'var(--sc-surface)', color: 'inherit', cursor: 'pointer', marginTop: 6,
        },
      },
        h('span', { className: 'sc-mode-radio', style: { marginTop: 2, width: 15, height: 15, flex: '0 0 auto', borderRadius: '50%', border: `1.5px solid ${checked ? 'var(--sc-accent)' : 'var(--sc-border-strong)'}`, background: checked ? 'var(--sc-primary)' : 'transparent', color: '#fff', display: 'grid', placeItems: 'center' } }, checked ? h(Icon, { name: 'check', size: 10, stroke: 2.6 }) : null),
        h('span', { style: { minWidth: 0, flex: 1 } },
          h('span', { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 } },
            h('strong', { style: { fontSize: 13, fontWeight: 620, overflowWrap: 'anywhere' } }, title),
            badge || null),
          detail ? h('span', { style: { display: 'block', fontSize: 11.5, color: 'var(--sc-text-3)', marginTop: 3, lineHeight: 1.6, overflowWrap: 'anywhere' } }, detail) : null))
      return h(Modal, {
        title: 'AI 模型与外接服务', description: '本插件通过 DeepSeek Harness 已连接的模型进行生成与答疑。', onClose: busy ? () => {} : onClose, width: 540,
        footer: [
          h('button', { key: 'refresh', type: 'button', className: 'sc-btn sc-btn-ghost is-start', disabled: busy || refreshing, onClick: refresh }, refreshing ? h(Spinner) : h(Icon, { name: 'refresh', size: 14 }), '刷新模型列表'),
          h('button', { key: 'cancel', type: 'button', className: 'sc-btn sc-btn-secondary', disabled: busy, onClick: onClose }, '取消'),
          h('button', { key: 'save', type: 'button', className: 'sc-btn sc-btn-primary', disabled: busy, onClick: save }, busy ? h(Spinner) : null, '保存选择'),
        ],
      },
        error ? h(Callout, { tone: 'error', icon: 'alert' }, error) : null,
        !candidates.length
          ? h(Callout, { tone: 'warn', icon: 'alert' }, h('span', null, h('strong', null, '当前没有可用的 AI 模型。'), '你仍可以自学、出卷和问答：规划、讲义、教案会自动改用离线基础版；离线出卷仅支持填空题、简答题和论述题。请先在宿主中连接模型，再回来刷新。'))
          : h(Callout, { tone: ai.selected ? 'success' : 'info', icon: ai.selected ? 'checkCircle' : 'info' },
            ai.selected ? h('span', null, '当前生效：', h('strong', null, `${ai.selected.providerName || ai.selected.provider} / ${ai.selected.name || ai.selected.model}`)) : '当前没有生效的模型。'),
        ai.staleSelection ? h(Callout, { tone: 'warn', icon: 'alert' }, '上次选择的模型目前不可用，已暂时改用列表中第一个可用模型；请重新选择并保存。') : null,
        h('div', { role: 'radiogroup', 'aria-label': '选择 AI 模型' },
          row('auto', '自动选择（推荐）', autoTarget ? `跟随可用列表，当前会使用 ${autoTarget.providerName || autoTarget.provider} / ${autoTarget.name || autoTarget.model}` : '始终使用当前第一个可用模型', h('span', { className: 'sc-badge sc-badge-blue' }, '自动'), choice === 'auto'),
          candidates.length ? h(Field, { label: `可用模型（${filtered.length} / ${candidates.length}）`, className: '' },
            h('input', { className: 'sc-input', type: 'search', placeholder: '按模型名称、提供方或 ID 筛选', value: query, 'aria-label': '筛选模型', onChange: (event) => setQuery(event.target.value), disabled: busy }),
            h('div', { style: { maxHeight: 262, overflowY: 'auto', marginTop: 3, paddingRight: 2 } },
              filtered.length ? filtered.map((entry) => row(`${entry.provider}::${entry.model}`, entry.name || entry.model, `${entry.providerName || entry.provider} · ${entry.model}${entry.description ? ` · ${entry.description}` : ''}`, null, choice === `${entry.provider}::${entry.model}`)) : h('div', { className: 'sc-mini-empty' }, '没有匹配的模型，试试其他关键词。'))) : null),
        h('p', { className: 'sc-hint', style: { marginTop: 11 } }, '此选择仅保存在智能课程插件中，不会修改宿主的全局默认模型；每次生成、出卷或答疑时会在所选范围内调用它。'))
    }

    /* ------------------------------- Top bar ------------------------------- */
    function Topbar({ ai, onHome, onAi }) {
      const online = Boolean(ai?.available && ai?.selected)
      return h('header', { className: 'sc-topbar' },
        h('div', { className: 'sc-topbar-inner' },
          h('button', { type: 'button', className: 'sc-brand', onClick: onHome, title: '返回课程库', 'aria-label': '知课 · 返回课程库' },
            h('span', { className: 'sc-logo' }, h(Icon, { name: 'bookOpen', size: 17, stroke: 2 })),
            h('span', { className: 'sc-brand-copy' }, h('strong', null, '知课'), h('small', null, 'SMART COURSE'))),
          h('div', { className: 'sc-top-actions' },
            h('button', { type: 'button', className: cx('sc-ai-chip', online ? 'is-online' : 'is-offline'), onClick: onAi, title: '查看 AI 模型与连接状态', 'aria-label': online ? `AI 已连接：${ai.selected.name || ai.selected.model}，点击切换模型` : '当前为离线基础版，点击查看 AI 设置' },
              h('span', { className: 'sc-ai-dot', 'aria-hidden': 'true' }),
              online ? h('span', { className: 'sc-ai-name' }, ai.selected.name || ai.selected.model) : h('span', { className: 'sc-ai-name' }, '离线基础版'),
              online ? null : h('span', { style: { color: 'var(--sc-text-3)', fontSize: 11.5 } }, '未连接 AI'),
              h(Icon, { name: 'sliders', size: 13 })))))
    }

    /* ----------------------------- Course editor ----------------------------- */
    function CourseEditor({ course, onClose, onCreated, onUpdated, notify }) {
      const editing = Boolean(course)
      const [title, setTitle] = useState(course?.title || '')
      const [subject, setSubject] = useState(course?.subject || '')
      const [mode, setMode] = useState(course?.mode === 'teach' ? 'teach' : 'study')
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState('')
      const formId = useRef(`sc-course-form-${++modalUid}`).current
      const submit = async (event) => {
        if (event) event.preventDefault()
        if (busy) return
        const trimmed = title.trim()
        if (!trimmed) { setError('请先填写课程名称。'); return }
        setBusy(true); setError('')
        try {
          const payload = editing
            ? await api('/courses/update', { method: 'POST', body: { courseId: course.id, title: trimmed, subject: subject.trim(), mode } })
            : await api('/courses/create', { method: 'POST', body: { title: trimmed, subject: subject.trim(), mode } })
          if (editing) { onUpdated(payload.state); notify('课程信息已更新') }
          else { onCreated(payload.state, payload.courseId); notify('课程已创建，接下来导入教材吧') }
          onClose()
        } catch (err) { setError(err.message); setBusy(false) }
      }
      const modeCard = (value, icon, label, desc) => h('button', {
        type: 'button', className: 'sc-mode-card', 'aria-pressed': mode === value, disabled: busy, onClick: () => setMode(value),
      },
        h('span', { className: 'sc-mode-card-top' }, h(Icon, { name: icon, size: 18 }), h('span', { className: 'sc-mode-radio' }, h(Icon, { name: 'check', size: 9, stroke: 3 }))),
        h('b', null, label), h('span', null, desc))
      return h(Modal, {
        title: editing ? '课程设置' : '新建课程', description: editing ? '修改课程名称、学科与主要用途，已有内容不受影响。' : '先建一个课程容器，之后可以在其中导入一本或多本教材。',
        onClose: busy ? () => {} : onClose, width: 500,
        footer: [
          h('button', { key: 'cancel', type: 'button', className: 'sc-btn sc-btn-secondary', disabled: busy, onClick: onClose }, '取消'),
          h('button', { key: 'save', type: 'submit', form: formId, className: 'sc-btn sc-btn-primary', disabled: busy }, busy ? h(Spinner) : null, editing ? '保存修改' : '创建课程'),
        ],
      },
        h('form', { id: formId, onSubmit: submit, noValidate: true },
          error ? h(Callout, { tone: 'error', icon: 'alert' }, error) : null,
          h(Field, { label: '课程名称', extra: h('small', null, `${title.length} / 80`) },
            h('input', { className: 'sc-input', value: title, maxLength: 80, placeholder: '例如：高等数学（上册）、高中物理 · 力学基础', 'aria-label': '课程名称', disabled: busy, autoFocus: true, onChange: (event) => setTitle(event.target.value) })),
          h(Field, { label: '学科 / 领域', hint: '可留空。可以是校内学科，也可以是证书、语言、编程或兴趣领域。', extra: h('small', null, `${subject.length} / 40`) },
            h('input', { className: 'sc-input', value: subject, maxLength: 40, placeholder: '例如：数学、物理、计算机、注册会计师', 'aria-label': '学科或领域', disabled: busy, onChange: (event) => setSubject(event.target.value) })),
          h(Field, { label: '主要怎么用', hint: '只影响默认措辞与建议；课程中仍可按需选择自学或教学方式。' },
            h('div', { className: 'sc-mode-cards', role: 'group', 'aria-label': '主要用途' },
              modeCard('study', 'bookOpen', '自学', '拆解学习单元，生成讲义与自测卷，按自己的节奏学。'),
              modeCard('teach', 'graduation', '教学', '规划课次、准备教案、出卷并保存课堂便签。')))))
    }

    /* -------------------------------- Home -------------------------------- */
    function HomeView({ courses, goCourse, openCourseCreate, openCourseDelete }) {
      const sorted = [...courses].sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
      const mostRecent = sorted[0]
      const heroArt = h('div', { className: 'sc-hero-art', 'aria-hidden': 'true' },
        h('div', { className: 'sc-art-sheet sc-art-back-a' }),
        h('div', { className: 'sc-art-sheet sc-art-back-b' }),
        h('div', { className: 'sc-art-sheet sc-art-front' },
          h('span', { className: 'sc-art-chip' }, '本周学习计划'),
          h('h3', null, '把一本书，', h('br'), '学成自己的。'),
          h('p', null, '从教材出发 · 有范围 · 有反馈'),
          h('div', { className: 'sc-art-line' }), h('div', { className: 'sc-art-line' }), h('div', { className: 'sc-art-line is-short' }),
          h('div', { className: 'sc-art-tags' }, h('span', null, '看懂'), h('span', null, '讲得出'), h('span', null, '练得会'))))
      return h('main', { className: 'sc-page' },
        h('section', { className: 'sc-hero' },
          h('div', { className: 'sc-hero-copy' },
            h('div', { className: 'sc-eyebrow' }, h(Icon, { name: 'sparkles', size: 13 }), '教材驱动的个人学习与备课工作台'),
            h('h1', null, '把一本教材，', h('br'), '变成你的', h('em', null, '课程体系'), '。'),
            h('p', null, '围绕你手头的教材，生成有范围的学习规划、讲义与教案、可打印试卷；遇到问题，就带着原文出处问一问。'),
            h('div', { className: 'sc-hero-actions' },
              h('button', { type: 'button', className: 'sc-btn sc-btn-primary sc-btn-lg', onClick: openCourseCreate }, h(Icon, { name: 'plus', size: 16 }), courses.length ? '新建课程' : '创建第一门课程'),
              mostRecent ? h('button', { type: 'button', className: 'sc-btn sc-btn-secondary sc-btn-lg', onClick: () => goCourse(mostRecent.id, 'overview') }, '继续上次的课程', h(Icon, { name: 'arrowRight', size: 15 })) : null),
            h('div', { className: 'sc-hero-points' },
              ['教材全文导入', '按章节圈定范围', 'AI 起草 · 随时可改', '本地保存'].map((text) => h('span', { key: text }, h(Icon, { name: 'check', size: 12, stroke: 2.4 }), text)))),
          heroArt),
        h('div', { className: 'sc-section-row' },
          h('div', null, h('h2', null, '我的课程'), h('p', null, courses.length ? `共 ${courses.length} 门 · 最近更新排在前` : '从一门课开始，课程之间彼此独立')),
          courses.length ? h('span', { className: 'sc-badge sc-badge-outline' }, h(Icon, { name: 'layers', size: 11 }), `${courses.length} 门课程`) : null),
        sorted.length
          ? h('div', { className: 'sc-course-grid' }, sorted.map((course, index) => h(CourseCard, { key: course.id, course, index, onOpen: () => goCourse(course.id, 'overview'), onDelete: () => openCourseDelete(course) })))
          : h('div', { className: 'sc-empty-shelf' },
            h('div', { className: 'sc-empty-art' }, h(Icon, { name: 'library', size: 25 })),
            h('h3', null, '书架还空着，先建一门课'),
            h('p', null, '可以按学校课程建，也可以按一本想读的书、一项要准备的考试来建。建好后，把教材带进来就能开始。'),
            h('button', { type: 'button', className: 'sc-btn sc-btn-primary', onClick: openCourseCreate }, h(Icon, { name: 'plus', size: 15 }), '新建课程')),
        h('div', { style: { marginTop: 28, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '6px 18px', color: 'var(--sc-text-3)', fontSize: 11.5 } },
          ['一门课程可导入多本教材', '生成内容支持编辑与打印', '不用登录，数据留在本机'].map((text) => h('span', { key: text, style: { display: 'inline-flex', alignItems: 'center', gap: 5 } }, h(Icon, { name: 'checkCircle', size: 12 }), text))))
    }

    function CourseCard({ course, index, onOpen, onDelete }) {
      const artifacts = dedupeArtifacts(course)
      const done = artifacts.filter((entry) => progressDone(course, entry.id)).length
      const percent = artifacts.length ? Math.round((done / artifacts.length) * 100) : 0
      const tone = TONE_VARS[index % TONE_VARS.length]
      return h('article', { className: 'sc-course-card' },
        h('div', { className: 'sc-card-top' },
          h('span', { className: 'sc-subject-tile', 'data-tone': tone }, h(Icon, { name: course.mode === 'teach' ? 'graduation' : 'bookOpen', size: 19 })),
          h('span', { className: 'sc-badge sc-badge-outline' }, course.mode === 'teach' ? '教学' : '自学')),
        h('button', { type: 'button', className: 'sc-card-open', onClick: onOpen, 'aria-label': `打开课程：${course.title}` },
          h('h3', null, course.title),
          h('p', { className: 'sc-card-subject' }, course.subject || '综合课程'),
          h('div', { className: 'sc-card-stats' },
            h('span', null, h(Icon, { name: 'book', size: 12 }), h('b', null, (course.materials || []).length), ' 本教材'),
            h('span', null, h(Icon, { name: 'fileText', size: 12 }), h('b', null, artifacts.length), ' 份内容'),
            h('span', null, h(Icon, { name: 'message', size: 12 }), h('b', null, Math.floor((course.chats || []).length / 2)), ' 次答疑')),
          artifacts.length
            ? h('div', { className: 'sc-card-progress' }, h('div', { className: 'sc-progress-track' }, h('div', { className: 'sc-progress-fill', style: { width: `${percent}%` } })), h('span', null, `${done}/${artifacts.length} 已完成`))
            : h('div', { className: 'sc-card-progress' }, h('span', { style: { color: 'var(--sc-amber)', display: 'inline-flex', alignItems: 'center', gap: 4 } }, h(Icon, { name: (course.materials || []).length ? 'sparkles' : 'upload', size: 11 }), (course.materials || []).length ? '教材已就绪，等待生成内容' : '下一步：导入教材'))),
        h('div', { className: 'sc-card-foot' },
          h('span', null, `更新于 ${fmtDate(course.updatedAt)}`),
          h('div', { className: 'sc-card-foot-actions' },
            h('button', { type: 'button', className: 'sc-btn sc-btn-ghost sc-btn-icon', title: '删除课程', 'aria-label': `删除课程：${course.title}`, onClick: onDelete }, h(Icon, { name: 'trash', size: 14 })),
            h('button', { type: 'button', className: 'sc-btn sc-btn-soft sc-btn-sm', onClick: onOpen }, '进入', h(Icon, { name: 'arrowRight', size: 12 })))))
    }

    /* ----------------------------- Course workspace ----------------------------- */
    const TAB_DEFS = [
      { id: 'overview', label: '总览', icon: 'layout' },
      { id: 'materials', label: '教材', icon: 'bookOpen' },
      { id: 'plan', label: '规划', icon: 'compass' },
      { id: 'docs', label: '讲义与教案', icon: 'notebook' },
      { id: 'exam', label: '自测与试卷', icon: 'clipboard' },
      { id: 'chat', label: '答疑', icon: 'message' },
      { id: 'notes', label: '笔记', icon: 'edit' },
    ]
    function artifactTab(kind) { return kind === 'plan' ? 'plan' : kind === 'exam' ? 'exam' : 'docs' }

    function CourseWorkspace({ course, tab, setTab, focus, openArtifact, onBack, openEdit, openDelete, notify, setData, openAi, onPrint, aiOnline }) {
      const all = dedupeArtifacts(course)
      const done = all.filter((entry) => progressDone(course, entry.id)).length
      const counts = { materials: (course.materials || []).length, plan: (course.plans || []).length, docs: (course.guides || []).length, exam: (course.exams || []).length, notes: all.filter((entry) => (entry.notes || '').trim()).length }
      const handleTabKey = (event, id) => {
        const current = TAB_DEFS.findIndex((entry) => entry.id === id)
        let next = -1
        if (event.key === 'ArrowRight') next = (current + 1) % TAB_DEFS.length
        else if (event.key === 'ArrowLeft') next = (current - 1 + TAB_DEFS.length) % TAB_DEFS.length
        else if (event.key === 'Home') next = 0
        else if (event.key === 'End') next = TAB_DEFS.length - 1
        if (next >= 0) { event.preventDefault(); setTab(TAB_DEFS[next].id); window.setTimeout(() => { const el = document.getElementById(`sc-tab-${TAB_DEFS[next].id}`); if (el) el.focus() }, 0) }
      }
      return h(React.Fragment, null,
        h('div', { className: 'sc-course-head' },
          h('button', { type: 'button', className: 'sc-btn sc-btn-ghost sc-btn-icon sc-back-btn', 'aria-label': '返回课程库', title: '返回课程库', onClick: onBack }, h(Icon, { name: 'arrowLeft', size: 18 })),
          h('div', { className: 'sc-course-heading' },
            h('div', { className: 'sc-course-kicker' },
              h('span', { className: 'sc-badge sc-badge-blue' }, course.mode === 'teach' ? '教学' : '自学'),
              course.subject ? h('span', null, course.subject) : null,
              h('span', null, '·'), h('span', null, `创建于 ${fmtDate(course.createdAt, false)}`)),
            h('h1', null, course.title)),
          h('div', { className: 'sc-course-head-actions' },
            h('span', { className: 'sc-progress-pill', title: '已勾选完成的内容 / 全部生成内容' },
              h(Icon, { name: 'checkCircle', size: 14, style: { color: all.length && done === all.length ? 'var(--sc-green)' : 'var(--sc-text-3)' } }),
              all.length ? h('span', null, '已完成 ', h('b', null, `${done} / ${all.length}`)) : h('span', null, '尚未生成内容')),
            h('button', { type: 'button', className: 'sc-btn sc-btn-ghost sc-btn-sm', onClick: openEdit }, h(Icon, { name: 'edit', size: 13 }), '课程设置'),
            h('button', { type: 'button', className: 'sc-btn sc-btn-danger-ghost sc-btn-sm', onClick: openDelete }, h(Icon, { name: 'trash', size: 13 }), '删除'))),
        h('div', { className: 'sc-tabs', role: 'tablist', 'aria-label': '课程工作区' },
          TAB_DEFS.map((entry) => h('button', {
            key: entry.id, id: `sc-tab-${entry.id}`, type: 'button', role: 'tab', className: 'sc-tab',
            'aria-selected': tab === entry.id, 'aria-controls': `sc-panel-${entry.id}`, tabIndex: tab === entry.id ? 0 : -1,
            onClick: () => setTab(entry.id), onKeyDown: (event) => handleTabKey(event, entry.id),
          }, h(Icon, { name: entry.icon, size: 14 }), entry.label,
            ['materials', 'plan', 'docs', 'exam', 'notes'].includes(entry.id) && counts[entry.id] > 0 ? h('span', { className: 'sc-tab-count' }, counts[entry.id]) : null))),
        h('div', { className: 'sc-tab-body', role: 'tabpanel', id: `sc-panel-${tab}`, 'aria-labelledby': `sc-tab-${tab}`, key: tab, tabIndex: -1 },
          tab === 'overview' ? h(OverviewTab, { course, setTab, openArtifact, notify, setData, openAi, all, done }) : null,
          tab === 'materials' ? h(MaterialsTab, { course, setData, notify, openAi, aiOnline }) : null,
          tab === 'plan' ? h(PlanWorkspace, { course, focus, openArtifact, notify, setData, openAi, onPrint: (plan) => onPrint('plan', plan) }) : null,
          tab === 'docs' ? h(DocsWorkspace, { course, focus, openArtifact, notify, setData, openAi, onPrint: (draft) => onPrint(draft.kind === 'lesson' ? 'lesson' : 'guide', draft) }) : null,
          tab === 'exam' ? h(ExamWorkspace, { course, focus, openArtifact, notify, setData, openAi, onPrint: (exam, answers) => onPrint('exam', exam, answers), offline: !aiOnline }) : null,
          tab === 'chat' ? h(ChatTab, { course, setTab, setData, notify, openAi, openArtifact }) : null,
          tab === 'notes' ? h(NotesTab, { course, openArtifact, setTab, notify }) : null))
    }

    /* -------------------------------- Overview -------------------------------- */
    function OverviewTab({ course, setTab, openArtifact, all, done, openAi }) {
      const materialCount = (course.materials || []).length
      const planCount = (course.plans || []).length
      const docCount = (course.guides || []).length
      const examCount = (course.exams || []).length
      const latestPlan = [...(course.plans || [])].sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))[0]
      const flow = [
        { icon: 'upload', title: '导入教材', tab: 'materials', done: materialCount > 0, hint: materialCount ? `已导入 ${materialCount} 本，共 ${scopeTotalChapters(course)} 个章节` : '先放入一本教材，支持 PDF / DOCX / TXT / Markdown' },
        { icon: 'compass', title: course.mode === 'teach' ? '规划教学课次' : '规划学习路径', tab: 'plan', done: planCount > 0, hint: latestPlan ? `最近一份：${latestPlan.totalSessions} 个课次 · ${latestPlan.scopeLabel || '已选范围'}` : '把整本教材拆成可完成的学习单元或课堂' },
        { icon: 'notebook', title: course.mode === 'teach' ? '生成教案或讲义' : '生成讲义与教案', tab: 'docs', done: docCount > 0, hint: docCount ? `已有 ${docCount} 份文档，随时可改、可打印` : '按章节深入理解，或准备一堂完整的课' },
        { icon: 'clipboard', title: course.mode === 'teach' ? '出一份试卷' : '自测与出卷', tab: 'exam', done: examCount > 0, hint: examCount ? `已有 ${examCount} 份试卷，可编辑、导出 PDF` : '选择题型与分值，基于一段教材范围成卷' },
        { icon: 'message', title: '带着出处答疑', tab: 'chat', done: (course.chats || []).length > 0, hint: (course.chats || []).length ? `已保存 ${Math.floor(course.chats.length / 2)} 轮问答` : '读不懂时直接问，回答可标出教材原文' },
      ]
      let next = flow.find((entry) => !entry.done) || null
      const completed = flow.filter((entry) => entry.done).length
      const headline = !materialCount ? '先给这门课，放进第一本教材。' : !planCount && !docCount && !examCount ? '教材已就绪，下一步想怎么学？' : completed >= flow.length ? '整个流程已经跑通，随时回来继续打磨。' : next ? `接下来：${next.title}` : '按自己的节奏继续。'
      const lead = !materialCount
        ? '导入教材后，才能基于教材选范围、做规划、出卷和带出处答疑。也可以先在“答疑”里切到通用问答。'
        : course.mode === 'teach' ? '所有生成都只依据你圈定的教材范围。先生成一份规划或教案，也可以直接去出卷或答疑，没有固定顺序。' : '先做一份学习规划，或直接对最难的一章生成讲义，再用自测检验。每一步都会保存在这门课里。'
      const cta = !materialCount ? { tab: 'materials', label: '导入教材' } : !planCount ? { tab: 'plan', label: course.mode === 'teach' ? '生成教学规划' : '生成学习规划' } : !docCount ? { tab: 'docs', label: course.mode === 'teach' ? '生成教案' : '生成学习讲义' } : !examCount ? { tab: 'exam', label: '去出卷' } : { tab: 'chat', label: '去答疑' }
      const percent = all.length ? Math.round((done / all.length) * 100) : 0
      const stats = [
        { icon: 'bookOpen', value: materialCount, label: '本教材', sub: materialCount ? `${scopeTotalChapters(course)} 个章节` : '尚未导入' },
        { icon: 'layers', value: all.length, label: '份内容', sub: `规划 ${planCount} · 文档 ${docCount} · 试卷 ${examCount}` },
        { icon: 'checkCircle', value: `${done}/${all.length || 0}`, label: '已完成', sub: all.length ? `完成度 ${percent}%` : '生成后可勾选' },
        { icon: 'message', value: Math.floor((course.chats || []).length / 2), label: '轮答疑', sub: (course.chats || []).length ? '历史问答已保存' : '尚未提问' },
      ]
      return h(React.Fragment, null,
        h('section', { className: 'sc-overview-hero' },
          h('div', { className: 'sc-overview-copy' },
            h('div', { className: 'sc-eyebrow' }, h(Icon, { name: 'compass', size: 12 }), `${modeLabel(course.mode)}模式 · 课程总览`),
            h('h2', null, headline),
            h('p', null, lead)),
          h('div', { className: 'sc-overview-actions' },
            h('button', { type: 'button', className: 'sc-btn sc-btn-primary', onClick: () => setTab(cta.tab) }, cta.label, h(Icon, { name: 'arrowRight', size: 14 })))),
        h('div', { className: 'sc-stat-grid' }, stats.map((stat) => h('div', { key: stat.label, className: 'sc-stat' },
          h('span', { className: 'sc-stat-icon' }, h(Icon, { name: stat.icon, size: 16 })),
          h('div', { className: 'sc-stat-copy' }, h('b', null, typeof stat.value === 'number' ? fmtNum(stat.value) : stat.value), h('span', null, `${stat.label} · ${stat.sub}`))))),
        h('div', { className: 'sc-overview-grid' },
          h('div', null,
            h('section', { className: 'sc-panel' },
              h('div', { className: 'sc-panel-title' },
                h('div', null, h('h3', null, '从教材到掌握'), h('p', null, '不必按顺序闯关，点任意一步直接开始')),
                h('span', { className: 'sc-badge sc-badge-outline' }, `${completed} / ${flow.length} 已开始`)),
              h('div', { className: 'sc-flow' }, flow.map((entry, index) => h('button', {
                key: entry.tab, type: 'button', className: cx('sc-flow-item', entry.done && 'is-done', next && next.tab === entry.tab && 'is-current'),
                onClick: () => setTab(entry.tab),
              },
                h('span', { className: 'sc-flow-num' }, entry.done ? h(Icon, { name: 'check', size: 15, stroke: 2.4 }) : String(index + 1).padStart(2, '0')),
                h('span', { className: 'sc-flow-copy' }, h('strong', null, entry.title), h('span', null, entry.hint)),
                h(Icon, { name: 'chevronRight', size: 15 })))))),
          h('div', null,
            h('section', { className: 'sc-panel' },
              h('div', { className: 'sc-panel-title' }, h('div', null, h('h3', null, '最近生成'), h('p', null, all.length ? '继续上次的进度' : '生成的内容会自动保存在这里'))),
              all.length ? h('div', null, all.slice(0, 4).map((artifact) => h('button', {
                key: artifact.id, type: 'button', className: 'sc-recent-item', onClick: () => openArtifact(artifact.kind, artifact.id),
              },
                h('span', { className: 'sc-recent-icon' }, h(Icon, { name: artifact.kind === 'plan' ? 'compass' : artifact.kind === 'exam' ? 'clipboard' : artifact.kind === 'lesson' ? 'layout' : 'lightbulb', size: 15 })),
                h('span', { className: 'sc-recent-copy' }, h('strong', null, artifact.title || '未命名内容'), h('span', null, `${kindLabel(artifact.kind)} · ${fmtDate(artifact.updatedAt)}`)),
                h('span', { className: 'sc-recent-right' }, progressDone(course, artifact.id) ? h('span', { className: 'sc-badge sc-badge-green', style: { height: 19, padding: '0 6px' } }, '已完成') : null, h(Icon, { name: 'chevronRight', size: 14 })))))
                : h('div', { className: 'sc-mini-empty' }, '还没有生成内容。导入教材后，从“规划”或“讲义与教案”开始；也可以在阅读时随时提问。')),
            h('section', { className: 'sc-panel' },
              h('div', { className: 'sc-panel-title' }, h('div', null, h('h3', null, '快捷开始'), h('p', null, '直接进入常用的下一步'))),
              h('div', { style: { display: 'flex', flexDirection: 'column', gap: 7 } },
                h('button', { type: 'button', className: 'sc-btn sc-btn-secondary', style: { justifyContent: 'flex-start' }, onClick: () => setTab('docs') }, h(Icon, { name: 'lightbulb', size: 15 }), course.mode === 'teach' ? '按范围写一份教案' : '按章节生成学习讲义', h(Icon, { name: 'arrowRight', size: 13, style: { marginLeft: 'auto' } })),
                h('button', { type: 'button', className: 'sc-btn sc-btn-secondary', style: { justifyContent: 'flex-start' }, onClick: () => setTab('exam') }, h(Icon, { name: 'clipboard', size: 15 }), '组一份自测或练习卷', h(Icon, { name: 'arrowRight', size: 13, style: { marginLeft: 'auto' } })),
                h('button', { type: 'button', className: 'sc-btn sc-btn-secondary', style: { justifyContent: 'flex-start' }, onClick: () => setTab('chat') }, h(Icon, { name: 'sparkles', size: 15 }), '选一段教材，问一个问题', h(Icon, { name: 'arrowRight', size: 13, style: { marginLeft: 'auto' } }))),
              h('p', { className: 'sc-hint', style: { marginTop: 11, display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' } },
                h(Icon, { name: 'info', size: 12 }), 'AI 结果仅作辅助，关键结论请对照教材原文。')))))
    }

    /* -------------------------------- Materials -------------------------------- */
    function MaterialsTab({ course, setData, notify, openAi, aiOnline }) {
      const inputRef = useRef(null)
      const [busy, setBusy] = useState(false)
      const [pendingName, setPendingName] = useState('')
      const [progress, setProgress] = useState(null)
      const [dragOver, setDragOver] = useState(false)
      const [error, setError] = useState('')
      const [collapsed, setCollapsed] = useState(() => new Set())
      const [deleteTarget, setDeleteTarget] = useState(null)
      const [deleting, setDeleting] = useState(false)
      const [deleteError, setDeleteError] = useState('')
      const [aiOutline, setAiOutline] = useState(true)
      const [outlineTarget, setOutlineTarget] = useState(null)
      const [outlining, setOutlining] = useState(false)
      const [outlineError, setOutlineError] = useState('')
      const materials = course.materials || []
      const supported = '.pdf,.docx,.txt,.md,.markdown,application/pdf,text/plain,text/markdown'
      const toggleCollapse = (id) => setCollapsed((current) => { const next = new Set(current); next.has(id) ? next.delete(id) : next.add(id); return next })
      const importFiles = async (fileList) => {
        const files = Array.from(fileList || [])
        if (!files.length || busy) return
        const valid = []
        const failures = []
        for (const file of files) {
          const ext = String(file.name.split('.').pop() || '').toLowerCase()
          if (!EXTENSIONS.includes(ext)) failures.push(`${file.name}：不支持此格式`)
          else if (!file.size) failures.push(`${file.name}：文件为空`)
          else if (file.size > MAX_UPLOAD) failures.push(`${file.name}：超过 20 MB，请按章节拆分`)
          else valid.push(file)
        }
        setDragOver(false); setError(''); setProgress(null)
        if (!valid.length) { setError(failures.length ? `${failures.join('；')}。支持 PDF、DOCX、TXT、MD，单个文件不超过 20 MB。` : '没有可导入的文件。'); return }
        setBusy(true)
        let succeeded = 0
        try {
          for (let index = 0; index < valid.length; index += 1) {
            const file = valid[index]
            setPendingName(file.name)
            setProgress({ current: index + 1, total: valid.length })
            try {
              const dataBase64 = await readFileBase64(file)
              const payload = await api('/materials/import', { method: 'POST', body: { courseId: course.id, filename: file.name, dataBase64, useAI: Boolean(aiOnline && aiOutline) } })
              setData(payload.state)
              succeeded += 1
            } catch (err) { failures.push(`${file.name}：${err.message}`) }
          }
          if (succeeded) notify(`已导入 ${succeeded} 本教材${failures.length ? `，${failures.length} 个文件未导入` : ''}`)
          if (failures.length) setError(`${failures.join('；')}。`)
        } finally { setBusy(false); setPendingName(''); setProgress(null) }
      }
      const onDrop = (event) => { event.preventDefault(); event.stopPropagation(); setDragOver(false); if (!busy) importFiles(event.dataTransfer?.files) }
      const openPicker = () => { if (!busy) inputRef.current?.click() }
      const closeDelete = () => { if (!deleting) { setDeleteTarget(null); setDeleteError('') } }
      const confirmDelete = async () => {
        if (!deleteTarget || deleting) return
        setDeleting(true); setDeleteError('')
        try {
          const payload = await api('/materials/delete', { method: 'POST', body: { courseId: course.id, materialId: deleteTarget.id } })
          setData(payload.state); notify(`已移除《${deleteTarget.title}》`); setDeleteTarget(null)
        } catch (err) { setDeleteError(err.message) } finally { setDeleting(false) }
      }
      const closeOutline = () => { if (!outlining) { setOutlineTarget(null); setOutlineError('') } }
      const startOutline = (material) => {
        if (!aiOnline) { if (openAi) openAi(); return }
        setOutlineError(''); setOutlineTarget(material)
      }
      const confirmOutline = async () => {
        if (!outlineTarget || outlining) return
        if (!aiOnline) { setOutlineError('当前没有可用的 AI 模型，请先连接模型，或保留现有大纲。'); return }
        setOutlining(true); setOutlineError('')
        try {
          const payload = await api('/materials/outline', { method: 'POST', body: { courseId: course.id, materialId: outlineTarget.id } })
          setData(payload.state)
          notify(payload.outlineWarning || `已用 AI 重新识别《${outlineTarget.title}》的章节大纲`)
          setOutlineTarget(null)
        } catch (err) { setOutlineError(err.message) } finally { setOutlining(false) }
      }
      return h('div', null,
        h('div', { className: 'sc-section-head' },
          h('div', null, h('h2', null, '教材'), h('p', null, '一门课可以导入多本教材。导入时先识别章级大纲，后续的规划、出卷与答疑都从这里取依据。'))),
        h('input', { ref: inputRef, type: 'file', multiple: true, accept: supported, style: { display: 'none' }, tabIndex: -1, 'aria-hidden': 'true', onChange: (event) => { const files = Array.from(event.target.files || []); event.target.value = ''; if (files.length) importFiles(files) } }),
        h('div', { className: 'sc-materials-top' },
          h('button', {
            type: 'button', className: cx('sc-dropzone', dragOver && 'is-over'), disabled: busy, onClick: openPicker,
            onDragEnter: (event) => { event.preventDefault(); if (!busy) setDragOver(true) },
            onDragOver: (event) => { event.preventDefault(); event.dataTransfer.dropEffect = 'copy' },
            onDragLeave: (event) => { if (!event.currentTarget.contains(event.relatedTarget)) setDragOver(false) },
            onDrop,
          },
            h('span', { className: 'sc-drop-icon' }, busy ? h(Spinner, { size: 19 }) : h(Icon, { name: 'upload', size: 20 })),
            h('span', { className: 'sc-drop-copy' },
              h('strong', null, busy ? (aiOnline && aiOutline ? `AI 正在识别${pendingName ? `《${pendingName}》` : '教材'}的大纲…` : `正在解析${pendingName ? `《${pendingName}》` : '教材'}…`) : dragOver ? '松开鼠标，导入教材' : materials.length ? '继续添加教材' : '点击选择文件，或把教材拖到这里'),
              h('span', null, progress ? `正在处理第 ${progress.current} / ${progress.total} 个文件 · 请保持页面打开，长教材识别可能需要几分钟` : '支持 PDF（文字版）、DOCX、TXT、Markdown；单个文件不超过 20 MB'))),
          h('div', { className: 'sc-intro-note' },
            h('h3', null, h(Icon, { name: 'lightbulb', size: 16 }), '教材是这里所有生成的依据'),
            h('p', null, '选好教材范围后，规划、讲义、教案与试卷只依据该范围生成；答疑涉及教材时，会尽量附上可点击的原文出处。'),
            h('div', { className: 'sc-intro-tags' },
              h('span', null, h(Icon, { name: 'check', size: 11 }), 'AI 核对章节大纲'),
              h('span', null, h(Icon, { name: 'check', size: 11 }), '原文保存在本机'),
              h('span', null, h(Icon, { name: 'alert', size: 11 }), '扫描版 PDF 不做 OCR，需可选中文字')),
            h('label', { className: cx('sc-ai-outline-option', (!aiOnline || busy) && 'is-disabled'), title: aiOnline ? '由 AI 通读教材，定位真正的章标题与起止位置；失败时自动回退规则识别' : '连接模型后，可让 AI 在导入时识别章节大纲' },
              h('input', { type: 'checkbox', checked: Boolean(aiOnline && aiOutline), disabled: busy || !aiOnline, onChange: (event) => setAiOutline(event.target.checked), 'aria-label': '导入时使用 AI 识别章节大纲' }),
              h('span', { className: 'sc-ai-outline-option-copy' },
                h('b', null, h(Icon, { name: 'sparkles', size: 13 }), '导入时用 AI 识别章节大纲'),
                h('small', null, aiOnline ? '比规则识别更能分辨目录、页眉与正文标题；AI 不可用或输出无效时自动回退，不会丢失教材。' : '当前未连接可用模型：导入仍会按规则整理章节。') )),
              )),
        error ? h(Callout, { tone: 'error', icon: 'alert' }, h('span', null, error, ' ', h('button', { type: 'button', className: 'sc-btn sc-btn-sm sc-btn-ghost', style: { height: 24, padding: '0 6px', verticalAlign: 'middle' }, onClick: () => setError('') }, '知道了'))) : null,
        materials.length === 0 && !busy
          ? h('div', { className: 'sc-empty-shelf', style: { marginTop: 14 } },
            h('div', { className: 'sc-empty-art' }, h(Icon, { name: 'book', size: 25 })),
            h('h3', null, '还没有教材'),
            h('p', null, '选一本想学的书或手头的课件，从 PDF、DOCX、TXT、Markdown 中导入。扫描图片型 PDF 请先转成可复制文字的版本。'),
            h('button', { type: 'button', className: 'sc-btn sc-btn-primary', onClick: openPicker }, h(Icon, { name: 'upload', size: 15 }), '选择教材文件'))
          : null,
        busy ? h('div', { className: 'sc-import-progress', role: 'status' }, h(Spinner), `正在解析${pendingName ? `《${pendingName}》` : '教材'}，请不要关闭页面…`) : null,
        materials.length > 0 ? h('div', { style: { marginTop: 19 } },
          h('div', { className: 'sc-section-row', style: { margin: '0 0 10px' } },
            h('div', null, h('h2', { style: { fontSize: 15.5 } }, '已导入教材'), h('p', null, `共 ${materials.length} 本 · ${materials.reduce((sum, entry) => sum + (entry.chapterCount || 0), 0)} 个章节 · 约 ${fmtNum(materials.reduce((sum, entry) => sum + (entry.charCount || 0), 0))} 字`))),
          h('div', { className: 'sc-material-list' }, materials.map((material) => {
            const isCollapsed = collapsed.has(material.id)
            const isAiOutline = material.outlineSource === 'ai'
            const outlineStampTitle = isAiOutline
              ? `由 AI 通读教材并核对原文锚点${material.outlineModel ? `（${material.outlineModel}）` : ''}；仍建议导入后检查章节目录。`
              : '由本地规则识别章节。旧版导入或 AI 不可用时会使用这种方式，可在教材操作中让 AI 重新识别。'
            return h('article', { key: material.id, className: 'sc-material' },
              h('div', { className: 'sc-material-head' },
                h('div', { className: 'sc-format-tile', 'data-format': material.format || '', 'aria-hidden': 'true' }, fmtFormat(material.format)),
                h('div', { className: 'sc-material-info' },
                  h('h3', null, material.title),
                  h('p', { className: 'sc-material-file' }, `${material.filename || '导入文件'} · ${fmtSize(material.size)} · ${fmtDate(material.createdAt, false)}导入`),
                  h('div', { className: 'sc-material-stats' },
                    h('span', null, h(Icon, { name: 'layers', size: 12 }), `${material.chapterCount || material.chapters.length} 章`),
                    h('span', null, h(Icon, { name: 'fileText', size: 12 }), `${fmtNum(material.charCount)} 字`),
                    h('span', null, h(Icon, { name: 'clock', size: 12 }), `预计通读 ${fmtDuration(material.estimatedMinutes || 1)}`),
                    h('span', { className: cx('sc-outline-stamp', isAiOutline ? 'is-ai' : 'is-rules'), title: outlineStampTitle }, h(Icon, { name: isAiOutline ? 'sparkles' : 'layers', size: 11 }), isAiOutline ? 'AI 识别大纲' : '规则识别大纲'))),
                h('div', { className: 'sc-material-actions' },
                  h('button', {
                    type: 'button', className: 'sc-btn sc-btn-ghost sc-btn-sm', title: aiOnline ? '让 AI 重新通读教材、核对原文并重分章节' : '连接可用模型后，即可让 AI 重新识别章节大纲',
                    onClick: () => startOutline(material),
                  }, h(Icon, { name: 'sparkles', size: 13 }), aiOnline ? 'AI 重识别大纲' : '连接模型后重识别'),
                  h('button', { type: 'button', className: 'sc-btn sc-btn-ghost sc-btn-sm', 'aria-expanded': !isCollapsed, onClick: () => toggleCollapse(material.id) }, isCollapsed ? '展开章节' : '收起章节', h(Icon, { name: 'chevronDown', size: 13, style: { transform: isCollapsed ? 'rotate(-90deg)' : 'none', transition: 'transform .15s' } })),
                  h('button', { type: 'button', className: 'sc-btn sc-btn-danger-ghost sc-btn-sm', onClick: () => { setDeleteError(''); setDeleteTarget(material) } }, h(Icon, { name: 'trash', size: 13 }), '移除'))),
              material.outlineWarning ? h(Callout, { tone: 'warn', icon: 'alert', className: 'sc-outline-warning' }, material.outlineWarning) : null,
              isCollapsed ? null : h('div', { className: 'sc-material-chapters', style: material.chapters.length > 9 ? { maxHeight: 262, overflowY: 'auto' } : undefined },
                material.chapters.map((chapter, index) => h('div', { key: chapter.id, className: 'sc-chapter-row' },
                  h('span', { className: 'sc-chapter-name' }, h('span', { style: { color: 'var(--sc-text-3)', marginRight: 7, fontSize: 10.5, fontVariantNumeric: 'tabular-nums' } }, String(index + 1).padStart(2, '0')), chapter.title),
                  h('span', { className: 'sc-chapter-meta' }, `${fmtNum(chapter.charCount)} 字 · 约 ${chapter.estimatedMinutes} 分钟`)))))
          }))) : null,
        deleteTarget ? h(ConfirmModal, {
          title: '移除这本教材？', description: `《${deleteTarget.title}》将从这门课的教材库中删除。`, confirmLabel: deleting ? '正在移除…' : '确认移除', tone: 'danger', busy: deleting, onClose: closeDelete, onConfirm: confirmDelete,
        },
          h('p', { style: { margin: '0', fontSize: 12.5, lineHeight: 1.8, color: 'var(--sc-text-2)' } }, '已生成的规划、文档和试卷不会被删除；但它们不会再引用这本教材。如果之后重新生成内容，请重新选择范围。'),
          deleteError ? h(Callout, { tone: 'error', icon: 'alert', className: 'sc-notice-inline', style: { marginTop: 10 } }, deleteError) : null) : null,
        outlineTarget ? h(ConfirmModal, {
          title: '让 AI 重新识别章节大纲？',
          description: `将重新通读《${outlineTarget.title}》并替换当前 ${outlineTarget.chapterCount || outlineTarget.chapters.length} 个章节。`,
          confirmLabel: outlining ? 'AI 正在识别大纲…' : '开始重新识别', cancelLabel: '暂不重识别', busy: outlining, onClose: closeOutline, onConfirm: confirmOutline,
        },
          h('div', { className: 'sc-reoutline-copy' },
            h('p', null, '适合把误识别为章节的目录、页眉或页内标题重新归位。AI 会先核对原文锚点；若输出没有通过校验，现有大纲不会被改动。'),
            h('ul', null,
              h('li', null, '新大纲会重新编号。已有规划、讲义、教案与试卷保留原文，不会被自动改写。'),
              h('li', null, '旧答疑里的原文出处可能无法打开；重新提问即可获得新的出处。'),
              h('li', null, '重识别可能需要几十秒到几分钟，期间请不要关闭页面。'))),
          outlining ? h('div', { className: 'sc-outline-progress', role: 'status' }, h(Spinner), 'AI 正在通读教材并核对原文锚点，请保持页面打开。') : null,
          outlineError ? h(Callout, { tone: 'error', icon: 'alert', className: 'sc-notice-inline', style: { marginTop: 10 } }, outlineError) : null) : null)
    }

    /* -------------------- Shared artifact notes, actions, list strip -------------------- */
    function NotesPanel({ courseId, artifact, setData }) {
      const [text, setText] = useState(artifact.notes || '')
      const [status, setStatus] = useState('saved')
      const [error, setError] = useState('')
      const savedRef = useRef(artifact.notes || '')
      const textRef = useRef(text)
      const aliveRef = useRef(true)
      const chainRef = useRef(Promise.resolve())
      const queuedRef = useRef(null)
      textRef.current = text
      const persist = useCallback((value, force = false) => {
        if (value === savedRef.current) return
        if (!force && value === queuedRef.current) return
        queuedRef.current = value
        if (aliveRef.current) { setStatus('saving'); setError('') }
        chainRef.current = chainRef.current.catch(() => {}).then(async () => {
          if (value === savedRef.current) {
            if (aliveRef.current && textRef.current === value) setStatus('saved')
            return
          }
          try {
            const payload = await api('/notes/save', { method: 'POST', body: { courseId, id: artifact.id, notes: value } })
            savedRef.current = value
            setData(payload.state)
            if (aliveRef.current) {
              setStatus(textRef.current === value ? 'saved' : 'dirty')
              setError('')
            }
          } catch (err) {
            if (aliveRef.current) { setStatus('error'); setError(err.message) }
          }
        })
      }, [courseId, artifact.id, setData])
      useEffect(() => {
        if (text === savedRef.current) {
          if (status === 'dirty') setStatus('saved')
          return undefined
        }
        if (status !== 'saving') setStatus('dirty')
        const timer = window.setTimeout(() => persist(text), 700)
        return () => window.clearTimeout(timer)
      }, [text, persist])
      useEffect(() => {
        aliveRef.current = true
        return () => {
          aliveRef.current = false
          if (textRef.current !== savedRef.current) persist(textRef.current)
        }
      }, [persist])
      const statusText = status === 'saved' ? '已自动保存' : status === 'saving' ? '正在保存…' : status === 'dirty' ? '稍后自动保存' : '保存失败'
      const statusIcon = status === 'saved' ? 'checkCircle' : status === 'saving' ? 'refresh' : status === 'error' ? 'alert' : 'clock'
      return h('aside', { className: 'sc-notes', 'aria-label': '学习笔记' },
        h('div', { className: 'sc-notes-head' }, h(Icon, { name: 'edit', size: 14 }), '我的笔记'),
        h('p', { className: 'sc-notes-sub' }, '记下自己的理解、易错点或想追问的问题。随内容保存，重新生成也会保留。'),
        h('textarea', {
          value: text, maxLength: 50000, placeholder: '在这里写下你的笔记…', 'aria-label': '我的笔记', spellCheck: false,
          onChange: (event) => { setText(event.target.value); if (status === 'error') { setError(''); setStatus('dirty') } },
          onBlur: () => persist(textRef.current),
        }),
        h('div', { className: 'sc-notes-foot' },
          h('span', { className: cx('sc-notes-status', `is-${status}`), role: 'status' },
            status === 'saving' ? h(Spinner, { size: 10 }) : h(Icon, { name: statusIcon, size: 12 }), statusText),
          h('span', null, `${fmtNum(text.length)} 字`)),
        error ? h('div', { className: 'sc-notes-error', role: 'alert' }, error, h('button', { type: 'button', className: 'sc-btn sc-btn-sm sc-btn-ghost', style: { height: 22, padding: '0 5px', marginLeft: 4 }, onClick: () => persist(textRef.current, true) }, '重试')) : null)
    }

    function ArtifactActions({ artifact, courseId, setData, notify, onRegenerate, onDelete, done }) {
      const toggleDone = async () => {
        if (toggleDone.busy) return
        toggleDone.busy = true
        try {
          const payload = await api('/progress/set', { method: 'POST', body: { courseId, id: artifact.id, done: !done } })
          setData(payload.state)
          notify(!done ? '已标记为完成' : '已取消完成标记')
        } catch (err) { notify(err.message, 'error') } finally { toggleDone.busy = false }
      }
      return h('div', { style: { display: 'inline-flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' } },
        h('button', { type: 'button', className: cx('sc-btn sc-btn-sm', done ? 'sc-btn-soft is-done' : 'sc-btn-ghost'), 'aria-pressed': done, onClick: toggleDone, title: done ? '点击取消完成标记' : '标记这份内容已完成' },
          h(Icon, { name: done ? 'checkCircle' : 'circle', size: 14 }), done ? '已完成' : '标记完成'),
        h('button', { type: 'button', className: 'sc-btn sc-btn-ghost sc-btn-sm', onClick: onRegenerate, title: '调整设置后重新生成，会替换正文并保留笔记' }, h(Icon, { name: 'refresh', size: 13 }), '重新生成'),
        h('button', { type: 'button', className: 'sc-btn sc-btn-danger-ghost sc-btn-sm', onClick: onDelete, title: '删除这份内容' }, h(Icon, { name: 'trash', size: 13 }), '删除'))
    }

    function ArtifactStrip({ artifacts, selectedId, onSelect, icon }) {
      if (artifacts.length < 2) return null
      return h('div', { className: 'sc-piece-strip', role: 'tablist', 'aria-label': '已生成的内容' }, artifacts.map((artifact) => h('button', {
        key: artifact.id, type: 'button', role: 'tab', className: 'sc-piece', 'aria-selected': artifact.id === selectedId, onClick: () => onSelect(artifact.id), title: artifact.title,
      },
        h(Icon, { name: icon || 'fileText', size: 15 }),
        h('span', null, h('strong', null, artifact.title || '未命名'), h('small', null, `${fmtDate(artifact.updatedAt, false)}${progressDone(artifact.__course, artifact.id) ? ' · 已完成' : ''}`)))))
    }

    function ErrorLine({ message }) {
      if (!message) return null
      return h('p', { className: 'sc-error-text', role: 'alert' }, message)
    }

    /* -------------------------------- Plan workspace -------------------------------- */
    function PlanWorkspace({ course, focus, openArtifact, notify, setData, openAi, onPrint }) {
      const plans = useMemo(() => [...(course.plans || [])].sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))), [course.plans])
      const initialSelected = focus?.kind === 'plan' && plans.some((entry) => entry.id === focus.id) ? focus.id : plans[0]?.id || null
      const [selectedId, setSelectedId] = useState(initialSelected)
      const [scope, setScope] = useState(() => (course.materials || []).length ? allScope() : { all: false, items: [] })
      const [sessions, setSessions] = useState(() => Math.min(8, scopeSuggestion(course)))
      const [durationMinutes, setDurationMinutes] = useState(45)
      const [mode, setMode] = useState(course.mode === 'teach' ? 'teach' : 'study')
      const [replaceId, setReplaceId] = useState(null)
      const [replaceTitle, setReplaceTitle] = useState('')
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState('')
      const [deleteTarget, setDeleteTarget] = useState(null)
      const [deleting, setDeleting] = useState(false)
      const [deleteError, setDeleteError] = useState('')
      const formRef = useRef(null)
      const effectiveScope = useMemo(() => pruneScope(course, scope), [course, scope])
      const selected = plans.find((entry) => entry.id === selectedId) || null
      useEffect(() => {
        if (focus?.kind === 'plan' && plans.some((entry) => entry.id === focus.id)) setSelectedId(focus.id)
      }, [focus?.nonce])
      useEffect(() => {
        if (selectedId && !plans.some((entry) => entry.id === selectedId)) setSelectedId(plans[0]?.id || null)
        if (!selectedId && plans.length) setSelectedId(plans[0].id)
      }, [plans, selectedId])
      const cancelReplace = () => { setReplaceId(null); setReplaceTitle('') }
      const startReplace = (plan) => {
        setReplaceId(plan.id); setReplaceTitle(plan.title || '未命名规划')
        setSessions(Math.max(1, Math.min(12, plan.totalSessions || plan.sessions?.length || 4)))
        setDurationMinutes(Math.max(15, Math.min(180, plan.sessions?.[0]?.durationMinutes || 45)))
        setMode(plan.mode === 'teach' ? 'teach' : 'study')
        setError('')
        window.setTimeout(() => { if (formRef.current) formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, 30)
      }
      const submit = async () => {
        if (busy) return
        if (!scopeValid(course, effectiveScope)) { setError((course.materials || []).length ? '请先选择至少一章教材范围。' : '还没有教材，请先到“教材”页导入一本。'); return }
        const n = Math.round(Number(sessions))
        if (!Number.isInteger(n) || n < 1 || n > 12) { setError('课次数需要是 1 到 12 之间的整数。'); return }
        setBusy(true); setError('')
        try {
          const body = { courseId: course.id, scope: effectiveScope, sessions: n, durationMinutes, mode }
          if (replaceId) body.replaceId = replaceId
          const payload = await api('/plans/generate', { method: 'POST', body })
          setData(payload.state)
          setSelectedId(payload.artifact?.id || null)
          setReplaceId(null); setReplaceTitle('')
          notify(payload.artifact?.generator === 'local' ? '已用离线基础版整理出规划，请查看提示' : replaceId ? '规划已重新生成' : '规划已生成')
        } catch (err) { setError(err.message) } finally { setBusy(false) }
      }
      const closeDelete = () => { if (!deleting) { setDeleteTarget(null); setDeleteError('') } }
      const confirmDelete = async () => {
        if (!deleteTarget || deleting) return
        setDeleting(true); setDeleteError('')
        try {
          const payload = await api('/artifacts/delete', { method: 'POST', body: { courseId: course.id, kind: 'plan', id: deleteTarget.id } })
          setData(payload.state); notify('规划已删除'); setDeleteTarget(null)
          if (replaceId === deleteTarget.id) cancelReplace()
        } catch (err) { setDeleteError(err.message) } finally { setDeleting(false) }
      }
      const noMaterials = (course.materials || []).length === 0
      return h(React.Fragment, null,
        h('div', { className: 'sc-section-head' },
          h('div', null, h('h2', null, mode === 'teach' ? '教学规划' : '学习规划'), h('p', null, '选定教材范围与课次数，把内容组织成有顺序的课次或学习单元。生成后可逐项修改。'))),
        h('div', { className: 'sc-workbench' },
          h('div', { className: 'sc-form-panel', ref: formRef },
            h('h3', { className: 'sc-form-title' }, h(Icon, { name: 'compass', size: 16 }), replaceId ? '调整并重新生成' : '新建规划'),
            h('p', { className: 'sc-form-lead' }, '范围越小，单次安排越具体；范围较大时，系统会把内容分配到各次，而不是都堆在最后一次。'),
            noMaterials ? h(Callout, { tone: 'warn', icon: 'alert' }, '还没有教材，请先到“教材”页导入。') : null,
            replaceId ? h(Callout, { tone: 'warn', icon: 'refresh' },
              h('span', null, '将替换《', h('strong', null, replaceTitle), '》。原正文与份数会被新稿替换，', h('strong', null, '笔记会保留'), '。'),
              h('button', { type: 'button', className: 'sc-btn sc-btn-sm sc-btn-ghost', style: { marginTop: 4, display: 'flex' }, disabled: busy, onClick: cancelReplace }, '取消替换')) : null,
            h(Field, { label: '教材范围', hint: noMaterials ? undefined : '可跨教材勾选，也可以只选某一本的某一章。' },
              h(ScopePicker, { course, value: effectiveScope, onChange: setScope, disabled: busy })),
            h('div', { className: 'sc-field' },
              h('div', { className: 'sc-label' }, h('span', null, '规划用途')),
              h(Segmented, { label: '规划用途', block: true, disabled: busy, value: mode, onChange: setMode, options: [{ value: 'study', label: '自学规划' }, { value: 'teach', label: '教学规划' }] })),
            h(Field, { label: '分为几次', hint: mode === 'teach' ? '每一次对应一堂课，建议结合可用课时。' : '每一次是一个可完成的学习单元，可按自己的时间调整。' },
              h('div', { className: 'sc-inline-row' },
                h(Stepper, { value: sessions, onChange: setSessions, min: 1, max: 12, label: '课次数', disabled: busy }),
                h('span', { className: 'sc-hint', style: { margin: 0, flex: 1 } }, `共 ${sessions} 个${mode === 'teach' ? '课次' : '学习单元'} · 每次约 ${durationMinutes} 分钟`))),
            h('div', { className: 'sc-field' },
              h('div', { className: 'sc-label' }, h('span', null, '每次建议时长')),
              h(Segmented, { label: '每次建议时长', value: durationMinutes, disabled: busy, onChange: setDurationMinutes, options: [30, 45, 60, 90].map((value) => ({ value, label: `${value} 分钟` })) }),
              h('p', { className: 'sc-hint' }, '每份规划会按同样的建议时长安排；可在生成后的规划里查看各次时长。')),
            h('div', { className: 'sc-form-footer' },
              h('button', { type: 'button', className: 'sc-btn sc-btn-primary sc-btn-lg', disabled: busy || noMaterials || !scopeValid(course, effectiveScope), onClick: submit },
                busy ? h(Spinner) : h(Icon, { name: replaceId ? 'refresh' : 'sparkles', size: 16 }), busy ? (replaceId ? '正在重新生成…' : '正在组织规划…') : replaceId ? '重新生成并替换' : '生成规划'),
              h('p', { className: 'sc-hint', style: { textAlign: 'center', margin: 0 } }, '生成通常需要数十秒，请保持页面打开。')),
            h(ErrorLine, { message: error })),
          h('div', { className: 'sc-result-panel' },
            plans.length > 1 ? h(ArtifactStripWithCourse, { artifacts: plans, course, selectedId, onSelect: setSelectedId, icon: 'compass' }) : null,
            selected ? h(PlanViewer, {
              key: selected.id, plan: selected, courseId: course.id, setData, notify, openAi, onPrint,
              done: progressDone(course, selected.id), onRegenerate: () => startReplace(selected), onDelete: () => { setDeleteError(''); setDeleteTarget(selected) },
            }) : h('div', { className: 'sc-result-empty' },
              h('div', { className: 'sc-empty-icon' }, busy ? h(Spinner, { size: 21 }) : h(Icon, { name: 'compass', size: 23 })),
              h('h3', { style: { margin: 0, fontSize: 15, fontWeight: 650 } }, busy ? '正在组织规划…' : '生成第一份规划'),
              h('p', { style: { margin: '7px 0 0', fontSize: 12.5, lineHeight: 1.8, color: 'var(--sc-text-2)', maxWidth: 330 } }, busy ? '正在读取所选教材，安排顺序与重点，预计需要数十秒。' : '在左侧选好教材范围、课次数和每次时长，生成后可查看每次的目标、重点、难点、活动与检测。')))),
        deleteTarget ? h(ConfirmModal, {
          title: '删除这份规划？', description: `《${deleteTarget.title || '未命名规划'}》及其中记录的学习进度将被删除，笔记也会一并移除，且无法恢复。`, confirmLabel: deleting ? '正在删除…' : '确认删除', tone: 'danger', busy: deleting, onClose: closeDelete, onConfirm: confirmDelete,
        }, deleteError ? h(Callout, { tone: 'error', icon: 'alert' }, deleteError) : null) : null)
    }

    function ArtifactStripWithCourse({ artifacts, course, selectedId, onSelect, icon }) {
      if (artifacts.length < 2) return null
      return h('div', { className: 'sc-piece-strip', role: 'tablist', 'aria-label': '已生成的内容' }, artifacts.map((artifact) => h('button', {
        key: artifact.id, type: 'button', role: 'tab', className: 'sc-piece', 'aria-selected': artifact.id === selectedId, title: artifact.title, onClick: () => onSelect(artifact.id),
      },
        h(Icon, { name: icon || 'fileText', size: 15 }),
        h('span', null, h('strong', null, artifact.title || '未命名'), h('small', null, `${fmtDate(artifact.updatedAt, false)}${progressDone(course, artifact.id) ? ' · 已完成' : ''}`)))))
    }

    function InfoList({ title, icon, items, wide = false }) {
      if (!items || items.length === 0) return null
      return h('div', { className: cx('sc-info-block', wide && 'is-wide') },
        h('div', { className: 'sc-info-title' }, h(Icon, { name: icon, size: 12 }), title),
        h('ul', { className: 'sc-info-list' }, items.map((item, index) => h('li', { key: index }, item))))
    }
    function InfoText({ title, icon, text, wide = false }) {
      if (!text) return null
      return h('div', { className: cx('sc-info-block', wide && 'is-wide') },
        h('div', { className: 'sc-info-title' }, h(Icon, { name: icon, size: 12 }), title),
        h('p', { className: 'sc-info-text' }, text))
    }
    function TimeAllocation({ parts }) {
      const valid = (parts || []).filter((part) => part && part.phase && Number(part.percent) > 0)
      if (!valid.length) return null
      const total = valid.reduce((sum, part) => sum + Number(part.percent), 0)
      return h('div', { className: 'sc-info-block is-wide' },
        h('div', { className: 'sc-info-title' }, h(Icon, { name: 'clock', size: 12 }), '时间分配'),
        h('div', { className: 'sc-timebar', role: 'img', 'aria-label': valid.map((part) => `${part.phase} ${part.percent}%`).join('，') }, valid.map((part, index) => h('span', { key: index, className: 'sc-timebar-seg', style: { width: `${(Number(part.percent) / (total || 100)) * 100}%` }, title: `${part.phase} ${part.percent}%` }))),
        h('div', { className: 'sc-time-legend' }, valid.map((part, index) => h('span', { key: index }, h('i', { className: 'sc-time-dot' }), `${part.phase} ${part.percent}%`))))
    }

    function PlanViewer({ plan, courseId, setData, notify, openAi, done, onRegenerate, onDelete, onPrint }) {
      const teaching = plan.mode === 'teach'
      const [open, setOpen] = useState(() => new Set(plan.sessions?.[0]?.id ? [plan.sessions[0].id] : []))
      const [editing, setEditing] = useState(false)
      const allOpen = (plan.sessions || []).every((session) => open.has(session.id))
      const toggle = (id) => setOpen((current) => { const next = new Set(current); next.has(id) ? next.delete(id) : next.add(id); return next })
      const setAll = (value) => setOpen(value ? new Set((plan.sessions || []).map((session) => session.id)) : new Set())
      if (editing) return h(PlanEditor, { plan, courseId, setData, notify, onCancel: () => setEditing(false), onSaved: () => setEditing(false) })
      return h('div', { className: 'sc-artifact-layout' },
        h('div', { className: 'sc-artifact-main' },
          h('div', { className: 'sc-doc-head' },
            h('div', { className: 'sc-doc-title-row' },
              h('h2', null, plan.title || '未命名规划'),
              h(GeneratorBadge, { artifact: plan })),
            h('div', { className: 'sc-meta-line' },
              h('span', null, h(Icon, { name: 'layers', size: 12 }), `${plan.totalSessions || plan.sessions?.length || 0} 个课次`),
              h('span', { className: 'sc-meta-sep' }, '·'),
              h('span', null, h(Icon, { name: 'target', size: 12 }), plan.scopeLabel || '已选教材范围'),
              h('span', { className: 'sc-meta-sep' }, '·'),
              h('span', null, `更新于 ${fmtDate(plan.updatedAt)}`),
              plan.edited ? h('span', { className: 'sc-badge sc-badge-outline' }, '已手动修改') : null)),
            h('div', { style: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 4, marginTop: 5 } },
              h(ArtifactActions, { artifact: plan, courseId, setData, notify, done, onRegenerate, onDelete }),
              h('button', { type: 'button', className: 'sc-btn sc-btn-ghost sc-btn-sm', onClick: () => setEditing(true) }, h(Icon, { name: 'edit', size: 13 }), '编辑内容'),
              onPrint ? h('button', { type: 'button', className: 'sc-btn sc-btn-soft sc-btn-sm', onClick: () => onPrint(plan) }, h(Icon, { name: 'printer', size: 13 }), '打印 / 导出 PDF') : null)),
          h(NoticeBanner, { artifact: plan, onConfigure: openAi }),
          h('div', { className: 'sc-card' },
            h('div', { className: 'sc-plan-body' },
              plan.overview ? h('p', { className: 'sc-plan-overview' }, plan.overview) : null,
              h('div', { className: 'sc-plan-top' },
                h('p', null, `${teaching ? '点击课次查看教学安排' : '点击学习单元查看具体安排'}，每次时长约 ${fmtDuration(plan.sessions?.[0]?.durationMinutes || 45)}。`),
                (plan.sessions || []).length > 1 ? h('button', { type: 'button', className: 'sc-btn sc-btn-ghost sc-btn-sm', onClick: () => setAll(!allOpen) }, allOpen ? '全部收起' : '全部展开') : null),
              (plan.sessions || []).length === 0
                ? h('p', { className: 'sc-hint' }, '这份规划里还没有课次，可以点击“编辑内容”添加，或重新生成。')
                : (plan.sessions || []).map((session, index) => {
                  const isOpen = open.has(session.id)
                  return h('div', { key: session.id, className: cx('sc-session', isOpen && 'is-open') },
                    h('button', { type: 'button', className: 'sc-session-head', 'aria-expanded': isOpen, onClick: () => toggle(session.id) },
                      h('span', { className: 'sc-session-num' }, String(index + 1).padStart(2, '0')),
                      h('span', { className: 'sc-session-copy' }, h('h3', null, session.title || `第 ${index + 1} 次`), session.topic ? h('p', null, session.topic) : null),
                      h('span', { className: 'sc-session-right' }, `${session.durationMinutes || 45} 分钟`, h(Icon, { name: 'chevronDown', size: 15 }))),
                    isOpen ? h('div', { className: 'sc-session-body' },
                      h(TimeAllocation, { parts: session.timeAllocation }),
                      h('div', { className: 'sc-session-grid', style: { marginTop: session.timeAllocation?.length ? 12 : 10 } },
                        h(InfoList, { title: teaching ? '教学目标' : '学习目标', icon: 'target', items: session.objectives, wide: true }),
                        h(InfoList, { title: '重点', icon: 'lightbulb', items: session.keyPoints }),
                        h(InfoList, { title: '难点', icon: 'alert', items: session.difficulties }),
                        h(InfoList, { title: teaching ? '教学方法与活动' : '学习方式', icon: 'layers', items: session.methods, wide: true }),
                        h(InfoList, { title: teaching ? '教学准备' : '学习材料', icon: 'bookOpen', items: session.materials, wide: true }),
                        h(InfoText, { title: teaching ? '课后作业' : '练习任务', icon: 'edit', text: session.assignment }),
                        h(InfoText, { title: teaching ? '课堂检测' : '自检问题', icon: 'checkCircle', text: session.checkpoint }))) : null)
                }))),
        h(NotesPanel, { courseId, artifact: plan, setData }))
    }

    function splitLines(value) { return String(value || '').split('\n').map((line) => line.trim()).filter(Boolean) }
    function PlanEditor({ plan, courseId, setData, notify, onCancel, onSaved }) {
      const [draft, setDraft] = useState(() => ({
        title: plan.title || '', overview: plan.overview || '',
        sessions: (plan.sessions || []).map((session) => ({ ...session, __objectives: (session.objectives || []).join('\n'), __keyPoints: (session.keyPoints || []).join('\n'), __difficulties: (session.difficulties || []).join('\n'), __methods: (session.methods || []).join('\n'), __materials: (session.materials || []).join('\n') })),
      }))
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState('')
      const [openIds, setOpenIds] = useState(() => new Set(draft.sessions.map((session) => session.id)))
      const teaching = plan.mode === 'teach'
      const setField = (key, value) => setDraft((current) => ({ ...current, [key]: value }))
      const setSession = (id, key, value) => setDraft((current) => ({ ...current, sessions: current.sessions.map((session) => session.id === id ? { ...session, [key]: value } : session) }))
      const toggle = (id) => setOpenIds((current) => { const next = new Set(current); next.has(id) ? next.delete(id) : next.add(id); return next })
      const save = async () => {
        if (busy) return
        if (!draft.title.trim()) { setError('规划标题不能为空。'); return }
        const sessions = draft.sessions.map((session) => ({
          ...session,
          title: session.title, topic: session.topic || '', objectives: splitLines(session.__objectives), keyPoints: splitLines(session.__keyPoints), difficulties: splitLines(session.__difficulties), methods: splitLines(session.__methods), materials: splitLines(session.__materials), assignment: session.assignment || '', checkpoint: session.checkpoint || '',
        }))
        setBusy(true); setError('')
        try {
          const payload = await api('/artifacts/update', { method: 'POST', body: { courseId, kind: 'plan', id: plan.id, patch: { title: draft.title.trim(), overview: draft.overview.trim(), sessions } } })
          setData(payload.state); notify('规划修改已保存'); onSaved()
        } catch (err) { setError(err.message); setBusy(false) }
      }
      return h('div', { className: 'sc-editor' },
        h('h2', { className: 'sc-editor-title' }, '编辑规划'),
        h('p', { className: 'sc-editor-lead' }, '修改会直接覆盖保存。列表项每行一条；留空的项目不会显示。每次的时长可在对应课次中调整。'),
        error ? h(Callout, { tone: 'error', icon: 'alert' }, error) : null,
        h('div', { className: 'sc-editor-grid' },
          h(Field, { label: '规划标题' }, h('input', { className: 'sc-input', value: draft.title, maxLength: 90, disabled: busy, onChange: (event) => setField('title', event.target.value) })),
          h(Field, { label: '培养方向' }, h('input', { className: 'sc-input', value: `${plan.mode === 'teach' ? '教学' : '自学'} · ${draft.sessions.length} 个课次`, disabled: true })),
          h(Field, { label: '整体思路', className: 'is-full' }, h('textarea', { className: 'sc-textarea', rows: 3, value: draft.overview, maxLength: 1600, disabled: busy, onChange: (event) => setField('overview', event.target.value) }))),
        h('div', { className: 'sc-edit-section' },
          h('h4', null, '课次安排'),
          h('p', null, '各次的先后顺序保持不变；标题建议控制在 90 字以内，目标、重点等每行写一条。'),
          draft.sessions.map((session, index) => {
            const isOpen = openIds.has(session.id)
            return h('div', { key: session.id, className: 'sc-edit-session' },
              h('div', { className: 'sc-edit-session-head' },
                h('span', null, String(index + 1).padStart(2, '0')),
                h('button', { type: 'button', className: 'sc-btn sc-btn-ghost sc-btn-sm', style: { flex: 1, justifyContent: 'space-between', minWidth: 0 }, 'aria-expanded': isOpen, onClick: () => toggle(session.id) },
                  h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, session.title || `第 ${index + 1} 次`), h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 8, flex: '0 0 auto', fontWeight: 400, color: 'var(--sc-text-3)' } }, `${session.durationMinutes || 45} 分钟`, h(Icon, { name: 'chevronDown', size: 14, style: { transform: isOpen ? 'rotate(180deg)' : 'none' } })))),
              isOpen ? h('div', { style: { marginTop: 8 } },
                h('div', { className: 'sc-editor-grid' },
                  h(Field, { label: '课次标题' }, h('input', { className: 'sc-input', value: session.title || '', maxLength: 90, disabled: busy, onChange: (event) => setSession(session.id, 'title', event.target.value) })),
                  h(Field, { label: '主题', extra: h('small', null, `${(session.topic || '').length} / 120`) }, h('input', { className: 'sc-input', value: session.topic || '', maxLength: 120, disabled: busy, onChange: (event) => setSession(session.id, 'topic', event.target.value) })),
                  h(Field, { label: '时长（分钟）' }, h('div', { style: { display: 'flex', alignItems: 'center', gap: 9 } }, h(Stepper, { value: session.durationMinutes || 45, min: 5, max: 300, step: 5, label: '课次时长', disabled: busy, onChange: (value) => setSession(session.id, 'durationMinutes', value) }), h('span', { className: 'sc-hint', style: { margin: 0 } }, '5–300 分钟，通常与建议时长一致'))),
                  h(Field, { label: teaching ? '教学目标' : '学习目标', hint: '每行一条，建议写可检验的行为目标。' }, h('textarea', { className: 'sc-textarea', rows: 3, value: session.__objectives, disabled: busy, onChange: (event) => setSession(session.id, '__objectives', event.target.value) })),
                  h(Field, { label: '重点', hint: '每行一条。' }, h('textarea', { className: 'sc-textarea', rows: 3, value: session.__keyPoints, disabled: busy, onChange: (event) => setSession(session.id, '__keyPoints', event.target.value) })),
                  h(Field, { label: '难点', hint: '每行一条，可留空。' }, h('textarea', { className: 'sc-textarea', rows: 3, value: session.__difficulties, disabled: busy, onChange: (event) => setSession(session.id, '__difficulties', event.target.value) })),
                  h(Field, { label: teaching ? '教学方法与活动' : '学习方式', hint: '每行一条。' }, h('textarea', { className: 'sc-textarea', rows: 3, value: session.__methods, disabled: busy, onChange: (event) => setSession(session.id, '__methods', event.target.value) })),
                  h(Field, { label: teaching ? '教学准备' : '学习材料', hint: '每行一条，可留空。', className: 'is-full' }, h('textarea', { className: 'sc-textarea', rows: 2, value: session.__materials, disabled: busy, onChange: (event) => setSession(session.id, '__materials', event.target.value) })),
                  h(Field, { label: teaching ? '课后作业' : '练习任务' }, h('textarea', { className: 'sc-textarea', rows: 2, value: session.assignment || '', maxLength: 500, disabled: busy, onChange: (event) => setSession(session.id, 'assignment', event.target.value) })),
                  h(Field, { label: teaching ? '课堂检测' : '自检问题' }, h('textarea', { className: 'sc-textarea', rows: 2, value: session.checkpoint || '', maxLength: 500, disabled: busy, onChange: (event) => setSession(session.id, 'checkpoint', event.target.value) })))) : null)
          })),
        h('div', { className: 'sc-editor-actions' },
          h('button', { type: 'button', className: 'sc-btn sc-btn-primary', disabled: busy, onClick: save }, busy ? h(Spinner) : h(Icon, { name: 'check', size: 15 }), busy ? '正在保存…' : '保存修改'),
          h('button', { type: 'button', className: 'sc-btn sc-btn-secondary', disabled: busy, onClick: onCancel }, '取消')))
    }

    /* ------------------------------ Docs (guides & lessons) ------------------------------ */
    function DocKindLabel(artifact) { return artifact?.kind === 'lesson' ? '课堂教案' : '自学讲义' }
    function copyText(value) {
      if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(value).then(() => true).catch(() => false)
      try {
        const area = document.createElement('textarea'); area.value = value; area.setAttribute('readonly', ''); area.style.position = 'fixed'; area.style.opacity = '0'; document.body.appendChild(area); area.select()
        const ok = document.execCommand('copy'); document.body.removeChild(area); return Promise.resolve(ok)
      } catch { return Promise.resolve(false) }
    }

    function GuideEditor({ draft, busy, error, onCancel, onSave }) {
      const [title, setTitle] = useState(draft.title || '')
      const [content, setContent] = useState(draft.content || '')
      const [localError, setLocalError] = useState('')
      const submit = () => {
        if (busy) return
        if (!title.trim()) { setLocalError('标题不能为空。'); return }
        if (!content.trim()) { setLocalError('正文不能为空。'); return }
        if (content.length > 200000) { setLocalError('正文最多 200,000 字，请适当精简。'); return }
        setLocalError(''); onSave({ title: title.trim(), content })
      }
      return h('div', { className: 'sc-editor' },
        h('h2', { className: 'sc-editor-title' }, h(Icon, { name: 'edit', size: 17 }), `编辑${DocKindLabel(draft)}`),
        h('p', { className: 'sc-editor-lead' }, '支持 Markdown 写法，例如“## 小标题”“- 要点”“**重点**”。保存会直接更新当前内容，笔记不会受影响。'),
        error || localError ? h(Callout, { tone: 'error', icon: 'alert' }, error || localError) : null,
        h(Field, { label: '标题' }, h('input', { className: 'sc-input', value: title, maxLength: 90, disabled: busy, onChange: (event) => setTitle(event.target.value), 'aria-label': '内容标题' })),
        h(Field, { label: '正文', hint: '最多 200,000 字；原文可整段替换。', extra: h('small', null, `${fmtNum(content.length)} 字`) },
          h('textarea', { className: 'sc-textarea sc-doc-textarea', rows: 24, value: content, maxLength: 200000, disabled: busy, spellCheck: false, onChange: (event) => setContent(event.target.value), 'aria-label': '正文内容' })),
        h('div', { className: 'sc-editor-actions' },
          h('button', { type: 'button', className: 'sc-btn sc-btn-primary', disabled: busy, onClick: submit }, busy ? h(Spinner) : h(Icon, { name: 'check', size: 15 }), busy ? '正在保存…' : '保存修改'),
          h('button', { type: 'button', className: 'sc-btn sc-btn-secondary', disabled: busy, onClick: onCancel }, '取消')))
    }

    function GuideViewer({ draft, course, courseId, setData, notify, openAi, done, onRegenerate, onDelete, onPrint }) {
      const [editing, setEditing] = useState(false)
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState('')
      const [copied, setCopied] = useState(false)
      const save = async (patch) => {
        if (busy) return
        setBusy(true); setError('')
        try {
          const payload = await api('/artifacts/update', { method: 'POST', body: { courseId, kind: draft.kind, id: draft.id, patch } })
          setData(payload.state); notify(`${DocKindLabel(draft)}修改已保存`); setEditing(false)
        } catch (err) { setError(err.message) } finally { setBusy(false) }
      }
      const copy = async () => {
        const ok = await copyText(`${draft.title || ''}\n\n${draft.content || ''}`)
        if (ok) { setCopied(true); notify('已复制全文'); window.setTimeout(() => setCopied(false), 1800) } else notify('复制失败，请手动在编辑状态下全选复制。', 'error')
      }
      return h('div', { className: 'sc-artifact-layout' },
        h('div', { className: 'sc-artifact-main' },
          editing ? h(GuideEditor, { key: draft.id, draft, busy, error, onCancel: () => { setError(''); setEditing(false) }, onSave: save }) : h(React.Fragment, null,
            h('div', { className: 'sc-doc-head' },
              h('div', { className: 'sc-doc-title-row' }, h('h2', null, draft.title || '未命名内容'), h(GeneratorBadge, { artifact: draft }), h('span', { className: 'sc-badge sc-badge-outline' }, DocKindLabel(draft))),
              h('div', { className: 'sc-meta-line' },
                h('span', null, h(Icon, { name: 'clock', size: 12 }), `建议时长 ${fmtDuration(draft.durationMinutes || 45)}`),
                h('span', { className: 'sc-meta-sep' }, '·'), h('span', null, h(Icon, { name: 'target', size: 12 }), draft.scopeLabel || '已选教材范围'),
                h('span', { className: 'sc-meta-sep' }, '·'), h('span', null, `更新于 ${fmtDate(draft.updatedAt)}`),
                draft.edited ? h('span', { className: 'sc-badge sc-badge-outline' }, '已手动修改') : null),
              h('div', { style: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 4, marginTop: 5 } },
                h(ArtifactActions, { artifact: draft, courseId, setData, notify, done, onRegenerate, onDelete }),
                h('button', { type: 'button', className: 'sc-btn sc-btn-ghost sc-btn-sm', onClick: () => { setError(''); setEditing(true) } }, h(Icon, { name: 'edit', size: 13 }), '编辑正文'),
                h('button', { type: 'button', className: 'sc-btn sc-btn-ghost sc-btn-sm', onClick: copy }, h(Icon, { name: copied ? 'check' : 'copy', size: 13 }), copied ? '已复制' : '复制全文'),
                onPrint ? h('button', { type: 'button', className: 'sc-btn sc-btn-soft sc-btn-sm', onClick: () => onPrint(draft) }, h(Icon, { name: 'printer', size: 13 }), '打印 / 导出 PDF') : null)),
            h(NoticeBanner, { artifact: draft, onConfigure: openAi }),
            h('article', { className: 'sc-paper sc-guide-paper', 'aria-label': `${DocKindLabel(draft)}正文` },
              h('div', { className: 'sc-paper-kicker' }, h(Icon, { name: draft.kind === 'lesson' ? 'presentation' : 'bookOpen', size: 13 }), DocKindLabel(draft)),
              draft.content ? h(Markdown, { text: draft.content, course, allowCite: false }) : h('p', { className: 'sc-hint' }, '正文为空，点击“编辑正文”补充内容。')))),
        h(NotesPanel, { key: draft.id, courseId, artifact: draft, setData }))
    }

    function DocsWorkspace({ course, focus, openArtifact, notify, setData, openAi, onPrint }) {
      const docs = useMemo(() => [...(course.guides || [])].sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))), [course.guides])
      const initialSelected = focus?.kind === 'guide' || focus?.kind === 'lesson' ? (docs.some((entry) => entry.id === focus.id) ? focus.id : docs[0]?.id || null) : docs[0]?.id || null
      const [selectedId, setSelectedId] = useState(initialSelected)
      const [scope, setScope] = useState(() => (course.materials || []).length ? allScope() : { all: false, items: [] })
      const [kind, setKind] = useState(course.mode === 'teach' ? 'lesson' : 'guide')
      const [durationMinutes, setDurationMinutes] = useState(45)
      const [instructions, setInstructions] = useState('')
      const [replaceId, setReplaceId] = useState(null)
      const [replaceTitle, setReplaceTitle] = useState('')
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState('')
      const [deleteTarget, setDeleteTarget] = useState(null)
      const [deleting, setDeleting] = useState(false)
      const [deleteError, setDeleteError] = useState('')
      const formRef = useRef(null)
      const effectiveScope = useMemo(() => pruneScope(course, scope), [course, scope])
      const selected = docs.find((entry) => entry.id === selectedId) || null
      const noMaterials = (course.materials || []).length === 0
      useEffect(() => {
        if ((focus?.kind === 'guide' || focus?.kind === 'lesson') && docs.some((entry) => entry.id === focus.id)) setSelectedId(focus.id)
      }, [focus?.nonce])
      useEffect(() => {
        if (selectedId && !docs.some((entry) => entry.id === selectedId)) setSelectedId(docs[0]?.id || null)
        if (!selectedId && docs.length) setSelectedId(docs[0].id)
      }, [docs, selectedId])
      const cancelReplace = () => { setReplaceId(null); setReplaceTitle('') }
      const startReplace = (doc) => {
        setReplaceId(doc.id); setReplaceTitle(doc.title || '未命名内容'); setKind(doc.kind === 'lesson' ? 'lesson' : 'guide')
        setDurationMinutes(Math.max(5, Math.min(240, doc.durationMinutes || 45))); setError('')
        window.setTimeout(() => { if (formRef.current) formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, 30)
      }
      const submit = async () => {
        if (busy) return
        if (!scopeValid(course, effectiveScope)) { setError(noMaterials ? '还没有教材，请先到“教材”页导入一本。' : '请先选择至少一章教材范围。'); return }
        setBusy(true); setError('')
        try {
          const body = { courseId: course.id, scope: effectiveScope, kind, durationMinutes, instructions }
          if (replaceId) body.replaceId = replaceId
          const payload = await api('/guides/generate', { method: 'POST', body })
          setData(payload.state); setSelectedId(payload.artifact?.id || null); setReplaceId(null); setReplaceTitle(''); setInstructions('')
          notify(payload.artifact?.generator === 'local' ? '已用离线基础版生成提纲，请查看提示' : replaceId ? `${kind === 'lesson' ? '教案' : '讲义'}已重新生成` : `${kind === 'lesson' ? '教案' : '讲义'}已生成`)
        } catch (err) { setError(err.message) } finally { setBusy(false) }
      }
      const closeDelete = () => { if (!deleting) { setDeleteTarget(null); setDeleteError('') } }
      const confirmDelete = async () => {
        if (!deleteTarget || deleting) return
        setDeleting(true); setDeleteError('')
        try {
          const payload = await api('/artifacts/delete', { method: 'POST', body: { courseId: course.id, kind: deleteTarget.kind, id: deleteTarget.id } })
          setData(payload.state); notify(`${DocKindLabel(deleteTarget)}已删除`); setDeleteTarget(null)
          if (replaceId === deleteTarget.id) cancelReplace()
        } catch (err) { setDeleteError(err.message) } finally { setDeleting(false) }
      }
      return h(React.Fragment, null,
        h('div', { className: 'sc-section-head' },
          h('div', null, h('h2', null, '讲义与教案'), h('p', null, '把选定的教材内容整理成可阅读的讲义，或设计成一节有流程的课堂教案。生成后可继续编辑正文，也可以只重新生成一部分教材范围。'))),
        h('div', { className: 'sc-workbench' },
          h('div', { className: 'sc-form-panel', ref: formRef },
            h('h3', { className: 'sc-form-title' }, h(Icon, { name: 'notebook', size: 16 }), replaceId ? '调整并重新生成' : '生成新内容'),
            h('p', { className: 'sc-form-lead' }, '讲义侧重“讲清楚”，适合自学与复习；教案侧重“怎么教”，包含课堂流程、活动与检测。'),
            noMaterials ? h(Callout, { tone: 'warn', icon: 'alert' }, '还没有教材，请先到“教材”页导入。') : null,
            replaceId ? h(Callout, { tone: 'warn', icon: 'refresh' },
              h('span', null, '将替换《', h('strong', null, replaceTitle), '》的正文。', h('strong', null, '笔记会保留'), '，原内容无法恢复。'),
              h('button', { type: 'button', className: 'sc-btn sc-btn-sm sc-btn-ghost', style: { marginTop: 4, display: 'flex' }, disabled: busy, onClick: cancelReplace }, '取消替换')) : null,
            h(Field, { label: '教材范围', hint: noMaterials ? undefined : '选得越聚焦，讲得越深入；也可以一次选多章生成完整讲义。' }, h(ScopePicker, { course, value: effectiveScope, onChange: setScope, disabled: busy })),
            h('div', { className: 'sc-field' }, h('div', { className: 'sc-label' }, h('span', null, '生成类型')),
              h(Segmented, { label: '生成类型', block: true, value: kind, disabled: busy, onChange: setKind, options: [{ value: 'guide', label: '自学讲义', hint: '阅读与讲解' }, { value: 'lesson', label: '课堂教案', hint: '教学流程' }] })),
            h('div', { className: 'sc-field' }, h('div', { className: 'sc-label' }, h('span', null, kind === 'lesson' ? '本课建议时长' : '阅读建议时长')),
              h(Segmented, { label: '建议时长', value: durationMinutes, disabled: busy, onChange: setDurationMinutes, options: [30, 45, 60, 90].map((value) => ({ value, label: `${value} 分钟` })) })),
            h(Field, { label: '补充要求（可选）', htmlFor: 'sc-doc-instructions', extra: h('small', null, `${(instructions).length} / 500`), hint: '可以写你的侧重点或限制，例如“多举生活中的例子”“给零基础读者讲清楚”“安排一次小组讨论”。' },
              h('textarea', { id: 'sc-doc-instructions', className: 'sc-textarea', rows: 4, maxLength: 500, value: instructions, disabled: busy, placeholder: kind === 'lesson' ? '例如：学生基础一般，重点放在概念理解，安排一次课堂互动…' : '例如：用尽量直观的例子，每个概念配一个自测…' , onChange: (event) => setInstructions(event.target.value) })),
            h('div', { className: 'sc-form-footer' },
              h('button', { type: 'button', className: 'sc-btn sc-btn-primary sc-btn-lg', disabled: busy || noMaterials || !scopeValid(course, effectiveScope), onClick: submit },
                busy ? h(Spinner) : h(Icon, { name: 'sparkles', size: 16 }), busy ? `正在编写${kind === 'lesson' ? '教案' : '讲义'}…` : replaceId ? '重新生成并替换' : kind === 'lesson' ? '生成课堂教案' : '生成自学讲义'),
              h('p', { className: 'sc-hint', style: { textAlign: 'center', margin: 0 } }, '生成通常需要数十秒，请保持页面打开。')),
            h(ErrorLine, { message: error })),
          h('div', { className: 'sc-result-panel' },
            docs.length > 1 ? h(ArtifactStripWithCourse, { artifacts: docs, course, selectedId, onSelect: setSelectedId, icon: 'notebook' }) : null,
            selected ? h(GuideViewer, { key: selected.id, draft: selected, course, courseId: course.id, setData, notify, openAi, done: progressDone(course, selected.id), onRegenerate: () => startReplace(selected), onDelete: () => { setDeleteError(''); setDeleteTarget(selected) }, onPrint })
              : h('div', { className: 'sc-result-empty' },
                h('div', { className: 'sc-empty-icon' }, busy ? h(Spinner, { size: 21 }) : h(Icon, { name: 'notebook', size: 23 })),
                h('h3', { style: { margin: 0, fontSize: 15, fontWeight: 650 } }, busy ? '正在撰写内容…' : '还没有讲义或教案'),
                h('p', { style: { margin: '7px 0 0', fontSize: 12.5, lineHeight: 1.8, color: 'var(--sc-text-2)', maxWidth: 330 } }, busy ? '正在梳理所选教材的知识结构，组织讲解与活动，预计需要数十秒。' : '在左侧选择要覆盖的教材章节和内容类型。生成后可以阅读、编辑、标记完成，也可以在正文或笔记中向 AI 追问。')))), 
        deleteTarget ? h(ConfirmModal, {
          title: `删除这份${DocKindLabel(deleteTarget)}？`, description: `《${deleteTarget.title || '未命名内容'}》及其完成记录、笔记将被一并删除，且无法恢复。`, confirmLabel: deleting ? '正在删除…' : '确认删除', tone: 'danger', busy: deleting, onClose: closeDelete, onConfirm: confirmDelete,
        }, deleteError ? h(Callout, { tone: 'error', icon: 'alert' }, deleteError) : null) : null)
    }

    /* --------------------------------- Exams --------------------------------- */
    const EXAM_META = [
      { type: 'single', label: '单选题', short: '单选', count: 10, score: 4 },
      { type: 'multiple', label: '多选题', short: '多选', count: 2, score: 5 },
      { type: 'truefalse', label: '判断题', short: '判断', count: 0, score: 3 },
      { type: 'fill', label: '填空题', short: '填空', count: 3, score: 5 },
      { type: 'short', label: '简答题', short: '简答', count: 3, score: 5 },
      { type: 'essay', label: '论述题', short: '论述', count: 1, score: 20 },
    ]
    const EXAM_TYPE = Object.fromEntries(EXAM_META.map((entry) => [entry.type, entry]))
    const EXAM_DIFFICULTY = { basic: '基础巩固', medium: '综合运用', advanced: '迁移挑战' }
    const EXAM_DIFFICULTY_SHORT = { basic: '基础', medium: '中等', advanced: '提高' }
    const EXAM_TYPE_ORDER = { single: 0, multiple: 0, truefalse: 1, fill: 2, short: 3, essay: 4 }
    const OFFLINE_EXAM_TYPES = ['fill', 'short', 'essay']
    function defaultBlueprint(offline = false) {
      return Object.fromEntries(EXAM_META.map((entry) => {
        if (!offline) return [entry.type, { count: entry.count, score: entry.score }]
        if (entry.type === 'fill') return [entry.type, { count: 5, score: 4 }]
        if (entry.type === 'short') return [entry.type, { count: 2, score: 10 }]
        if (entry.type === 'essay') return [entry.type, { count: 1, score: 20 }]
        return [entry.type, { count: 0, score: entry.score }]
      }))
    }
    function blueprintStats(blueprint, meta = EXAM_META) {
      let questions = 0, score = 0
      for (const entry of meta) { const item = blueprint?.[entry.type] || { count: 0, score: 0 }; questions += Number(item.count) || 0; score += (Number(item.count) || 0) * (Number(item.score) || 0) }
      return { questions, score }
    }
    function nextOptionLabel(options) {
      const used = new Set((options || []).map((option) => option.label))
      for (const label of ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']) if (!used.has(label)) return label
      return 'H'
    }
    function examChoiceLabels(question) { return (question.options || []).map((option) => option.label).join(' / ') }

    function ExamPaper({ exam, courseTitle, showAnswers = false }) {
      let counter = 0
      const sections = (exam.sections || []).map((section) => ({ ...section, questions: (section.questions || []).map((question) => ({ ...question, __number: ++counter })) }))
      return h('article', { className: 'sc-paper sc-exam-paper', 'aria-label': '试卷正文' },
        h('div', { className: 'sc-exam-paper-top' }, h('span', null, courseTitle || '智能组卷'), h('span', null, '阶段检测')),
        h('h2', { className: 'sc-exam-paper-title' }, exam.title || '未命名试卷'),
        h('div', { className: 'sc-exam-exameta' },
          h('span', null, `建议时长：${fmtDuration(exam.durationMinutes || 45)}`), h('span', null, `满分：${exam.totalScore || 0} 分`), h('span', null, `共 ${exam.questionCount || counter} 题`)),
        exam.instructions ? h('p', { className: 'sc-exam-instructions' }, exam.instructions) : null,
        h('div', { className: 'sc-exam-fields' }, h('span', null, '姓名：'), h('span', null, '日期：'), h('span', null, '得分：')),
        sections.length === 0 ? h('p', { className: 'sc-hint' }, '试卷里还没有题目。') : sections.map((section, sectionIndex) => h('section', { key: section.id || sectionIndex, className: 'sc-exam-section' },
          h('h3', { className: 'sc-exam-section-title' }, section.title || `${EXAM_TYPE[section.type]?.label || '题目'}（共 ${section.questions.length} 题）`),
          h('ol', { className: 'sc-question-list' }, section.questions.map((question) => h('li', { key: question.id || question.__number, className: 'sc-question' },
            h('div', { className: 'sc-question-row' },
              h('span', { className: 'sc-q-num' }, `${question.__number}.`),
              h('div', { className: 'sc-q-main' },
                h('div', { className: 'sc-q-stem' }, question.stem || '（未填写题干）'),
                (question.options || []).length ? h('div', { className: 'sc-q-options' }, question.options.map((option, optionIndex) => h('div', { key: option.label || optionIndex, className: 'sc-q-option' }, h('span', { className: 'sc-q-option-label' }, `${option.label}.`), h('span', null, option.text)))) : null,
                showAnswers ? h('div', { className: 'sc-answer-box' },
                  h('div', { className: 'sc-answer-line' }, h('strong', null, '参考答案：'), h('span', { className: 'sc-answer-value' }, question.answer || '（未填写答案）')),
                  question.explanation ? h('div', { className: 'sc-answer-line' }, h('strong', null, '解析：'), h('span', { className: 'sc-answer-value' }, question.explanation)) : null) : null),
              h('span', { className: 'sc-q-score' }, `${Number(question.score) || 0} 分`)))))),
        h('p', { className: 'sc-exam-end' }, '— 试卷结束 —')))
    }

    function ExamViewer({ exam, courseId, courseTitle, setData, notify, openAi, done, onRegenerate, onDelete, onPrint }) {
      const [editing, setEditing] = useState(false)
      const [showAnswers, setShowAnswers] = useState(false)
      const [statusBusy, setStatusBusy] = useState(false)
      const [error, setError] = useState('')
      const setStatus = async (status) => {
        if (statusBusy) return
        setStatusBusy(true); setError('')
        try {
          const payload = await api('/artifacts/update', { method: 'POST', body: { courseId, kind: 'exam', id: exam.id, patch: { status } } })
          setData(payload.state); notify(status === 'final' ? '试卷已定稿' : '试卷已退回草稿，可继续修改')
        } catch (err) { setError(err.message) } finally { setStatusBusy(false) }
      }
      const final = exam.status === 'final'
      return h('div', { className: 'sc-artifact-layout' },
        h('div', { className: 'sc-artifact-main' },
          editing ? h(ExamEditor, { key: exam.id, exam, courseId, setData, notify, onCancel: () => setEditing(false) }) : h(React.Fragment, null,
            h('div', { className: 'sc-doc-head' },
              h('div', { className: 'sc-doc-title-row' },
                h('h2', null, exam.title || '未命名试卷'), h(GeneratorBadge, { artifact: exam }),
                h('span', { className: cx('sc-badge', final ? 'sc-badge-green' : 'sc-badge-outline') }, final ? '已定稿' : '草稿 · 待核对')),
              h('div', { className: 'sc-meta-line' },
                h('span', null, h(Icon, { name: 'clock', size: 12 }), `建议时长 ${fmtDuration(exam.durationMinutes || 45)}`), h('span', { className: 'sc-meta-sep' }, '·'),
                h('span', null, `${exam.questionCount || 0} 题 · 满分 ${exam.totalScore || 0} 分`), h('span', { className: 'sc-meta-sep' }, '·'),
                h('span', null, EXAM_DIFFICULTY[exam.difficulty] || '综合运用'), h('span', { className: 'sc-meta-sep' }, '·'),
                h('span', null, `更新于 ${fmtDate(exam.updatedAt)}`), exam.edited ? h('span', { className: 'sc-badge sc-badge-outline' }, '已手动修改') : null),
              h('div', { style: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 4, marginTop: 5 } },
                h(ArtifactActions, { artifact: exam, courseId, setData, notify, done, onRegenerate, onDelete }),
                h('button', { type: 'button', className: 'sc-btn sc-btn-ghost sc-btn-sm', onClick: () => { setError(''); setEditing(true) } }, h(Icon, { name: 'edit', size: 13 }), '编辑试卷'),
                h('button', { type: 'button', className: cx('sc-btn sc-btn-ghost sc-btn-sm', showAnswers && 'is-active'), 'aria-pressed': showAnswers, onClick: () => setShowAnswers((value) => !value) }, h(Icon, { name: showAnswers ? 'eyeOff' : 'eye', size: 13 }), showAnswers ? '隐藏答案' : '显示答案'),
                h('button', { type: 'button', className: 'sc-btn sc-btn-soft sc-btn-sm', onClick: () => onPrint(exam, showAnswers) }, h(Icon, { name: 'printer', size: 13 }), '打印 / 导出 PDF'))),
            error ? h(Callout, { tone: 'error', icon: 'alert' }, error) : null,
            h(NoticeBanner, { artifact: exam, onConfigure: openAi }),
            h('div', { className: 'sc-exam-statusbar' },
              h('span', { className: 'sc-exam-status-copy' }, final ? '这份试卷已定稿，可以直接打印。' : '试卷为草稿：请先核对题目与答案，确认后再定稿；修改保存后会回到草稿状态。'),
              final
                ? h('button', { type: 'button', className: 'sc-btn sc-btn-ghost sc-btn-sm', disabled: statusBusy, onClick: () => setStatus('draft') }, statusBusy ? h(Spinner, { size: 12 }) : h(Icon, { name: 'refresh', size: 13 }), '退回草稿')
                : h('button', { type: 'button', className: 'sc-btn sc-btn-primary sc-btn-sm', disabled: statusBusy, onClick: () => setStatus('final') }, statusBusy ? h(Spinner, { size: 12 }) : h(Icon, { name: 'checkCircle', size: 13 }), '核对无误，设为定稿')),
            h('div', { className: 'sc-paper-scroll' }, h(ExamPaper, { exam, courseTitle, showAnswers })))),
        h(NotesPanel, { key: exam.id, courseId, artifact: exam, setData }))
    }

    function ExamEditor({ exam, courseId, setData, notify, onCancel }) {
      const keyRef = useRef(0)
      const nextKey = () => `new_${++keyRef.current}`
      const [draft, setDraft] = useState(() => ({
        title: exam.title || '', instructions: exam.instructions || '', durationMinutes: Math.max(5, Math.min(300, exam.durationMinutes || 45)),
        sections: (exam.sections || []).map((section) => ({ type: section.type, title: section.title || '', questions: (section.questions || []).map((question) => ({
          __key: question.id || nextKey(), type: question.type, stem: question.stem || '', options: (question.options || []).map((option) => ({ label: option.label, text: option.text || '' })),
          answer: question.answer || '', explanation: question.explanation || '', score: Math.max(1, Math.min(20, Number(question.score) || 1)),
        })) }))
      }))
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState('')
      const totalQuestions = draft.sections.reduce((sum, section) => sum + section.questions.length, 0)
      const totalScore = draft.sections.reduce((sum, section) => sum + section.questions.reduce((inner, question) => inner + (Number(question.score) || 0), 0), 0)
      const updateDraft = (patch) => setDraft((current) => ({ ...current, ...patch }))
      const updateSection = (si, updater) => setDraft((current) => ({ ...current, sections: current.sections.map((section, index) => index === si ? updater(section) : section) }))
      const updateQuestion = (si, qi, updater) => updateSection(si, (section) => ({ ...section, questions: section.questions.map((question, index) => index === qi ? { ...question, ...(typeof updater === 'function' ? updater(question) : updater) } : question) }))
      const addQuestion = (si) => updateSection(si, (section) => {
        const type = section.type
        const options = type === 'single' || type === 'multiple'
          ? ['A', 'B', 'C', 'D'].map((label) => ({ label, text: '' }))
          : type === 'truefalse' ? [{ label: 'A', text: '正确' }, { label: 'B', text: '错误' }] : []
        return { ...section, questions: [...section.questions, { __key: `new_${Date.now()}_${keyRef.current++}`, type, stem: '', options, answer: '', explanation: '', score: EXAM_TYPE[type]?.score || 2 }] }
      })
      const moveQuestion = (si, qi, direction) => updateSection(si, (section) => {
        const target = qi + direction
        if (target < 0 || target >= section.questions.length) return section
        const questions = [...section.questions]; [questions[qi], questions[target]] = [questions[target], questions[qi]]
        return { ...section, questions }
      })
      const removeQuestion = (si, qi) => updateSection(si, (section) => ({ ...section, questions: section.questions.filter((_, index) => index !== qi) }))
      const save = async () => {
        if (busy) return
        const title = draft.title.trim()
        if (!title) { setError('试卷标题不能为空。'); return }
        if (title.length > 90) { setError('试卷标题最多 90 个字符。'); return }
        if (draft.instructions.trim().length > 600) { setError('考试说明最多 600 个字符。'); return }
        if (!Number.isInteger(Number(draft.durationMinutes)) || Number(draft.durationMinutes) < 5 || Number(draft.durationMinutes) > 300) { setError('建议时长需要是 5 到 300 分钟之间的整数。'); return }
        const sections = []
        let number = 0
        for (let si = 0; si < draft.sections.length; si += 1) {
          const section = draft.sections[si]
          if (section.questions.length > 20) { setError(`“${EXAM_TYPE[section.type]?.label || '题型'}”最多保留 20 道题。`); return }
          if (section.questions.length === 0) continue
          const questions = []
          for (const raw of section.questions) {
            number += 1
            const at = `第 ${number} 题（${EXAM_TYPE[raw.type]?.label || '题目'}）`
            const stem = raw.stem.trim()
            if (!stem) { setError(`${at}还没有填写题干。`); return }
            if (stem.length > 3000) { setError(`${at}的题干过长，最多 3,000 个字符。`); return }
            const options = (raw.options || []).map((option) => ({ label: option.label, text: String(option.text || '').trim() })).filter((option) => option.label || option.text)
            const answer = String(raw.answer || '').trim()
            const explanation = String(raw.explanation || '').trim()
            if (explanation.length > 2000) { setError(`${at}的解析过长，最多 2,000 个字符。`); return }
            const score = Number(raw.score)
            if (!Number.isInteger(score) || score < 1 || score > 20) { setError(`${at}的分值需要是 1 到 20 之间的整数。`); return }
            let finalAnswer = answer
            if (raw.type === 'single' || raw.type === 'multiple') {
              if (options.length < 2) { setError(`${at}至少需要两个选项，请保留并填写选项。`); return }
              if (options.length > 8) { setError(`${at}最多保留 8 个选项（A–H）。`); return }
              if (options.some((option) => !option.text)) { setError(`${at}还有空选项，请填写选项内容或删除该选项。`); return }
              if (options.some((option) => option.text.length > 500)) { setError(`${at}的选项内容最多 500 个字符。`); return }
              const labels = options.map((option) => option.label)
              if (!answer) { setError(`${at}还没有填写答案，请填写正确选项的字母。`); return }
              if (raw.type === 'single') {
                finalAnswer = answer.toUpperCase()
                if (!labels.includes(finalAnswer)) { setError(`${at}的答案“${answer}”不在现有选项中，可选 ${labels.join(' / ')}。`); return }
              } else {
                const parts = answer.toUpperCase().split(/[\s,，、;；和与及\/&]+/).map((part) => part.replace(/[^A-H]/g, '')).filter(Boolean)
                if (!parts.length || parts.some((part) => !labels.includes(part))) { setError(`${at}的答案“${answer}”包含不在现有选项中的字母，可选 ${labels.join(' / ')}。`); return }
                finalAnswer = Array.from(new Set(parts)).sort().join('、')
              }
            } else if (raw.type === 'truefalse') {
              if (answer !== '正确' && answer !== '错误') { setError(`${at}请选择“正确”或“错误”。`); return }
              finalAnswer = answer
            } else {
              if (!answer) { setError(`${at}还没有填写参考答案。`); return }
              const limit = raw.type === 'fill' ? 500 : 3000
              if (answer.length > limit) { setError(`${at}的参考答案最多 ${fmtNum(limit)} 个字符。`); return }
              finalAnswer = answer
            }
            questions.push({ type: raw.type, stem, options, answer: finalAnswer, explanation, score })
          }
          sections.push({ type: section.type, title: section.title || '', questions })
        }
        if (number === 0) { setError('试卷中至少要保留 1 道题；如需更换范围，请取消编辑后重新生成。'); return }
        if (number > 40) { setError('一套试卷最多 40 道题，请减少题目后再保存。'); return }
        setBusy(true); setError('')
        try {
          const payload = await api('/artifacts/update', { method: 'POST', body: { courseId, kind: 'exam', id: exam.id, patch: { title, instructions: draft.instructions.trim(), durationMinutes: Math.round(Number(draft.durationMinutes)), sections } } })
          setData(payload.state); notify('试卷修改已保存，已回到草稿状态'); onCancel()
        } catch (err) { setError(err.message) } finally { setBusy(false) }
      }
      let questionNumber = 0
      return h('div', { className: 'sc-editor sc-exam-editor' },
        h('h2', { className: 'sc-editor-title' }, h(Icon, { name: 'edit', size: 17 }), '编辑试卷'),
        h('p', { className: 'sc-editor-lead' }, '可以改题干、选项、答案、解析和分值，也可增删或调整题目顺序。保存后会替换原试卷并回到草稿状态，需重新核对定稿；笔记会保留。'),
        error ? h(Callout, { tone: 'error', icon: 'alert' }, error) : null,
        h('fieldset', { disabled: busy, className: 'sc-fieldset' },
          h('div', { className: 'sc-editor-grid' },
            h(Field, { label: '试卷标题', className: 'is-full' }, h('input', { className: 'sc-input', value: draft.title, maxLength: 90, disabled: busy, onChange: (event) => updateDraft({ title: event.target.value }) })),
            h(Field, { label: '建议时长（分钟）', hint: '5–300 分钟，可按 5 分钟步进或直接输入。' }, h(Stepper, { value: Number(draft.durationMinutes), min: 5, max: 300, step: 5, label: '建议时长', disabled: busy, onChange: (value) => updateDraft({ durationMinutes: value }) })),
            h(Field, { label: '考试说明', className: 'is-full', extra: h('small', null, `${draft.instructions.length} / 600`), hint: '显示在试卷开头，可留空使用默认说明。' }, h('textarea', { className: 'sc-textarea', rows: 2, maxLength: 600, value: draft.instructions, disabled: busy, onChange: (event) => updateDraft({ instructions: event.target.value }) }))),
          draft.sections.map((section, si) => h('div', { key: `${section.type}_${si}`, className: 'sc-edit-section' },
            h('div', { className: 'sc-edit-section-head' },
              h('div', null, h('h4', null, `${EXAM_TYPE[section.type]?.label || '题目'}`, h('span', { style: { fontWeight: 450, color: 'var(--sc-text-3)', marginLeft: 8, fontSize: 12 } }, `${section.questions.length} 题`)),
                section.type === 'single' || section.type === 'multiple' ? h('p', null, '选项至少 2 个、最多 8 个；答案填写选项字母。') : section.type === 'truefalse' ? h('p', null, '判断句只保留“正确 / 错误”两个选项。') : h('p', null, '参考答案用于核对与自测，简答与论述建议写清关键要点。')),
              h('button', { type: 'button', className: 'sc-btn sc-btn-soft sc-btn-sm', disabled: busy || totalQuestions >= 40 || section.questions.length >= 20, title: totalQuestions >= 40 ? '一套试卷最多 40 题' : section.questions.length >= 20 ? '每种题型最多保留 20 题' : '', onClick: () => addQuestion(si) }, h(Icon, { name: 'plus', size: 13 }), '添加一题')),
            section.questions.length === 0 ? h('p', { className: 'sc-edit-empty' }, '这一部分暂时没有题目，可点击“添加一题”；留空的部分不会出现在试卷中。') : null,
            section.questions.map((question, qi) => {
              questionNumber += 1
              const typeMeta = EXAM_TYPE[question.type] || { label: '题目' }
              return h('div', { key: question.__key, className: 'sc-edit-question' },
                h('div', { className: 'sc-edit-q-head' },
                  h('strong', { className: 'sc-edit-q-index' }, `第 ${questionNumber} 题`), h('span', { className: 'sc-badge sc-badge-outline' }, typeMeta.label),
                  h('span', { className: 'sc-edit-q-tools' },
                    h('button', { type: 'button', className: 'sc-icon-btn', 'aria-label': `上移第 ${questionNumber} 题`, title: '上移', disabled: busy || qi === 0, onClick: () => moveQuestion(si, qi, -1) }, h(Icon, { name: 'arrowUp', size: 14 })),
                    h('button', { type: 'button', className: 'sc-icon-btn', 'aria-label': `下移第 ${questionNumber} 题`, title: '下移', disabled: busy || qi === section.questions.length - 1, onClick: () => moveQuestion(si, qi, 1) }, h(Icon, { name: 'arrowDown', size: 14 })),
                    h('label', { className: 'sc-edit-score' }, '分值', h('input', { type: 'number', className: 'sc-input', min: 1, max: 20, step: 1, value: question.score, disabled: busy, 'aria-label': `第 ${questionNumber} 题分值`, onChange: (event) => { const value = Number(event.target.value); updateQuestion(si, qi, { score: Number.isFinite(value) ? Math.max(1, Math.min(20, Math.round(value))) : 1 }) } })),
                    h('button', { type: 'button', className: 'sc-btn sc-btn-danger-ghost sc-btn-sm', disabled: busy, onClick: () => removeQuestion(si, qi), 'aria-label': `删除第 ${questionNumber} 题`, title: '删除这道题（保存后生效）' }, h(Icon, { name: 'trash', size: 13 }), '删除'))),
                h(Field, { label: '题干' }, h('textarea', { className: 'sc-textarea', rows: 2, maxLength: 3000, value: question.stem, disabled: busy, placeholder: question.type === 'truefalse' ? '写出需要判断的陈述…' : '输入题目内容…', onChange: (event) => updateQuestion(si, qi, { stem: event.target.value }) })),
                question.type === 'single' || question.type === 'multiple' ? h('div', { className: 'sc-field' },
                  h('div', { className: 'sc-label' }, h('span', null, '选项'), h('small', null, `答案可选：${question.options.map((option) => option.label).join(' / ')}`)),
                  h('div', { className: 'sc-option-editor' }, question.options.map((option, oi) => h('div', { key: option.label, className: 'sc-option-edit-row' },
                    h('span', { className: 'sc-option-letter' }, option.label),
                    h('input', { className: 'sc-input', value: option.text, maxLength: 500, disabled: busy, placeholder: `选项 ${option.label} 的内容`, 'aria-label': `第 ${questionNumber} 题选项 ${option.label}`, onChange: (event) => updateQuestion(si, qi, (current) => ({ options: current.options.map((item) => item.label === option.label ? { ...item, text: event.target.value } : item) })) }),
                    h('button', { type: 'button', className: 'sc-icon-btn', disabled: busy || question.options.length <= 2, title: '删除这个选项', 'aria-label': `删除第 ${questionNumber} 题选项 ${option.label}`, onClick: () => updateQuestion(si, qi, (current) => ({ options: current.options.filter((item) => item.label !== option.label) })) }, h(Icon, { name: 'close', size: 14 })))),
                  h('button', { type: 'button', className: 'sc-btn sc-btn-ghost sc-btn-sm', style: { marginTop: 6 }, disabled: busy || question.options.length >= 8, onClick: () => updateQuestion(si, qi, (current) => ({ options: [...current.options, { label: nextOptionLabel(current.options), text: '' }] })) }, h(Icon, { name: 'plus', size: 13 }), '添加选项'))) : null,
                h('div', { className: 'sc-editor-grid' },
                  h(Field, { label: question.type === 'single' || question.type === 'multiple' ? '正确答案' : question.type === 'truefalse' ? '正确答案' : '参考答案', hint: question.type === 'single' ? '填写一个选项字母，例如 B。' : question.type === 'multiple' ? '填写所有正确选项，例如 A、C。' : question.type === 'truefalse' ? '选择“正确”或“错误”。' : null },
                    question.type === 'truefalse'
                      ? h('select', { className: 'sc-input sc-select', value: question.answer === '错误' ? '错误' : question.answer === '正确' ? '正确' : '', disabled: busy, 'aria-label': `第 ${questionNumber} 题答案`, onChange: (event) => updateQuestion(si, qi, { answer: event.target.value }) }, h('option', { value: '' }, '请选择'), h('option', { value: '正确' }, '正确'), h('option', { value: '错误' }, '错误'))
                      : question.type === 'fill' ? h('textarea', { className: 'sc-textarea', rows: 2, maxLength: 500, value: question.answer, disabled: busy, placeholder: '填写参考答案，多个空可用分号分隔', 'aria-label': `第 ${questionNumber} 题参考答案`, onChange: (event) => updateQuestion(si, qi, { answer: event.target.value }) })
                        : question.type === 'single' || question.type === 'multiple' ? h('input', { className: 'sc-input', value: question.answer, maxLength: 32, disabled: busy, placeholder: question.type === 'single' ? '例如 B' : '例如 A、C', 'aria-label': `第 ${questionNumber} 题答案`, onChange: (event) => updateQuestion(si, qi, { answer: event.target.value }) })
                          : h('textarea', { className: 'sc-textarea', rows: 3, maxLength: 3000, value: question.answer, disabled: busy, placeholder: '写出参考答案或评分要点', 'aria-label': `第 ${questionNumber} 题参考答案`, onChange: (event) => updateQuestion(si, qi, { answer: event.target.value }) })),
                  h(Field, { label: '解析（可选）', extra: h('small', null, `${question.explanation.length} / 2000`) }, h('textarea', { className: 'sc-textarea', rows: 3, maxLength: 2000, value: question.explanation, disabled: busy, placeholder: '说明为什么这样作答，便于复习', 'aria-label': `第 ${questionNumber} 题解析`, onChange: (event) => updateQuestion(si, qi, { explanation: event.target.value }) }))))
            }))
        )),
        h('div', { className: 'sc-editor-savebar' },
          h('span', { className: 'sc-editor-summary' }, `共 ${totalQuestions} 题 · 满分 ${totalScore} 分`),
          h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
            h('button', { type: 'button', className: 'sc-btn sc-btn-primary', disabled: busy, onClick: save }, busy ? h(Spinner) : h(Icon, { name: 'check', size: 15 }), busy ? '正在保存…' : '保存试卷修改'),
            h('button', { type: 'button', className: 'sc-btn sc-btn-secondary', disabled: busy, onClick: onCancel }, '取消'))))
    }

    function ExamWorkspace({ course, focus, notify, setData, openAi, onPrint, offline = false }) {
      const exams = useMemo(() => [...(course.exams || [])].sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))), [course.exams])
      const initialSelected = focus?.kind === 'exam' && exams.some((entry) => entry.id === focus.id) ? focus.id : exams[0]?.id || null
      const [selectedId, setSelectedId] = useState(initialSelected)
      const [scope, setScope] = useState(() => (course.materials || []).length ? allScope() : { all: false, items: [] })
      const [blueprint, setBlueprint] = useState(() => defaultBlueprint(offline))
      const [difficulty, setDifficulty] = useState('medium')
      const [durationMinutes, setDurationMinutes] = useState(45)
      const [instructions, setInstructions] = useState('')
      const [replaceId, setReplaceId] = useState(null)
      const [replaceTitle, setReplaceTitle] = useState('')
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState('')
      const [deleteTarget, setDeleteTarget] = useState(null)
      const [deleting, setDeleting] = useState(false)
      const [deleteError, setDeleteError] = useState('')
      const formRef = useRef(null)
      const effectiveScope = useMemo(() => pruneScope(course, scope), [course, scope])
      const selected = exams.find((entry) => entry.id === selectedId) || null
      const noMaterials = (course.materials || []).length === 0
      const stats = blueprintStats(blueprint)
      useEffect(() => {
        if (focus?.kind === 'exam' && exams.some((entry) => entry.id === focus.id)) setSelectedId(focus.id)
      }, [focus?.nonce])
      useEffect(() => {
        if (selectedId && !exams.some((entry) => entry.id === selectedId)) setSelectedId(exams[0]?.id || null)
        if (!selectedId && exams.length) setSelectedId(exams[0].id)
      }, [exams, selectedId])
      const updateBlueprint = (type, key, value) => setBlueprint((current) => ({ ...current, [type]: { ...current[type], [key]: value } }))
      const cancelReplace = () => { setReplaceId(null); setReplaceTitle('') }
      const startReplace = (exam) => {
        const next = {}
        for (const meta of EXAM_META) {
          const existing = (exam.blueprint || []).find((entry) => entry.type === meta.type)
          next[meta.type] = { count: offline && !OFFLINE_EXAM_TYPES.includes(meta.type) ? 0 : existing?.count ?? 0, score: existing?.score ?? meta.score }
        }
        setBlueprint(next); setDifficulty(['basic', 'medium', 'advanced'].includes(exam.difficulty) ? exam.difficulty : 'medium')
        setDurationMinutes(Math.max(5, Math.min(300, exam.durationMinutes || 45))); setInstructions('')
        setReplaceId(exam.id); setReplaceTitle(exam.title || '未命名试卷'); setError('')
        window.setTimeout(() => { if (formRef.current) formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, 30)
      }
      const submit = async () => {
        if (busy) return
        if (!scopeValid(course, effectiveScope)) { setError(noMaterials ? '还没有教材，请先到“教材”页导入一本。' : '请先选择至少一章教材范围。'); return }
        if (stats.questions < 1) { setError('至少给一种题型设置 1 道题。'); return }
        if (stats.questions > 40) { setError('一套试卷最多生成 40 道题，请减少题量。'); return }
        const rows = EXAM_META.map((meta) => ({ type: meta.type, count: blueprint[meta.type].count, score: blueprint[meta.type].score })).filter((entry) => entry.count > 0)
        if (rows.some((entry) => !Number.isInteger(entry.count) || entry.count > 20 || !Number.isInteger(entry.score) || entry.score < 1 || entry.score > 20)) { setError('题量需为 1–20 的整数，每题分值需为 1–20 的整数。'); return }
        setBusy(true); setError('')
        try {
          const body = { courseId: course.id, scope: effectiveScope, blueprint: rows, difficulty, durationMinutes, instructions }
          if (replaceId) body.replaceId = replaceId
          const payload = await api('/exams/generate', { method: 'POST', body })
          setData(payload.state); setSelectedId(payload.artifact?.id || null); setReplaceId(null); setReplaceTitle(''); setInstructions('')
          notify(payload.artifact?.generator === 'local' ? '已用离线基础版生成可自测的题目，请查看提示' : replaceId ? '试卷已重新生成，请核对后定稿' : '试卷已生成，请核对答案后定稿')
        } catch (err) { setError(err.message) } finally { setBusy(false) }
      }
      const closeDelete = () => { if (!deleting) { setDeleteTarget(null); setDeleteError('') } }
      const confirmDelete = async () => {
        if (!deleteTarget || deleting) return
        setDeleting(true); setDeleteError('')
        try {
          const payload = await api('/artifacts/delete', { method: 'POST', body: { courseId: course.id, kind: 'exam', id: deleteTarget.id } })
          setData(payload.state); notify('试卷已删除'); setDeleteTarget(null)
          if (replaceId === deleteTarget.id) cancelReplace()
        } catch (err) { setDeleteError(err.message) } finally { setDeleting(false) }
      }
      return h(React.Fragment, null,
        h('div', { className: 'sc-section-head' },
          h('div', null, h('h2', null, '自测与试卷'), h('p', null, '选定教材范围、题型和分值，生成可打印的试卷。生成后先核对答案与解析，再设为定稿。'))),
        h('div', { className: 'sc-workbench' },
          h('div', { className: 'sc-form-panel', ref: formRef },
            h('h3', { className: 'sc-form-title' }, h(Icon, { name: 'clipboard', size: 16 }), replaceId ? '调整并重新组卷' : '新建试卷'),
            h('p', { className: 'sc-form-lead' }, '范围决定考查内容，题型与分值决定试卷结构。只生成需要的题型即可，未设置题量的题型不会出现在试卷中。'),
            noMaterials ? h(Callout, { tone: 'warn', icon: 'alert' }, '还没有教材，请先到“教材”页导入。') : null,
            replaceId ? h(Callout, { tone: 'warn', icon: 'refresh' },
              h('span', null, '将替换《', h('strong', null, replaceTitle), '》。', h('strong', null, '笔记会保留'), '，试卷会重置为草稿并清空完成标记，需要重新核对定稿。'),
              h('button', { type: 'button', className: 'sc-btn sc-btn-sm sc-btn-ghost', style: { marginTop: 4, display: 'flex' }, disabled: busy, onClick: cancelReplace }, '取消替换')) : null,
            h(Field, { label: '出卷范围', hint: '建议选择本次学习中需要检测的章节；范围过大时题目会更分散。' }, h(ScopePicker, { course, value: effectiveScope, onChange: setScope, disabled: busy })),
            h('div', { className: 'sc-field' },
              h('div', { className: 'sc-label' }, h('span', null, '题型与分值'), h('small', null, '一套最多 40 题')),
              h('div', { className: 'sc-bp' },
                h('div', { className: 'sc-bp-head' }, h('span', null, '题型'), h('span', null, '题量'), h('span', null, '每题分值'), h('span', { style: { textAlign: 'right' } }, '小计')),
                EXAM_META.map((meta) => {
                  const item = blueprint[meta.type]
                  const available = !offline || OFFLINE_EXAM_TYPES.includes(meta.type)
                  const maxCount = Math.min(20, item.count + Math.max(0, 40 - stats.questions))
                  return h('div', { key: meta.type, className: cx('sc-bp-row', item.count === 0 && 'is-empty') },
                    h('span', { className: 'sc-bp-label', title: meta.label }, meta.label),
                    h(Stepper, { small: true, value: item.count, min: 0, max: maxCount, label: `${meta.label}题量`, disabled: busy || !available, onChange: (value) => updateBlueprint(meta.type, 'count', value) }),
                    h(Stepper, { small: true, value: item.score, min: 1, max: 20, label: `${meta.label}每题分值`, disabled: busy || !available, onChange: (value) => updateBlueprint(meta.type, 'score', value) }),
                    h('span', { className: 'sc-bp-sub' }, item.count > 0 ? `${item.count * item.score} 分` : '—'))
                }),
                h('div', { className: 'sc-bp-total' }, h('span', null, '合计'), h('strong', null, `${stats.questions} 题 · 满分 ${stats.score} 分`))),
              offline ? h('p', { className: 'sc-hint', style: { marginTop: 9 } }, h(Icon, { name: 'info', size: 12, style: { verticalAlign: '-2px', marginRight: 4 } }), '离线基础版只支持填空题、简答题和论述题，已按 8 题 · 60 分预置。配置 AI 模型后可启用单选、多选和判断题。') : null,
              stats.questions === 40 ? h('p', { className: 'sc-hint' }, '已达到一套试卷 40 题的上限。需要增加其他题型时，请先减少已有题量。') : stats.questions === 0 ? h('p', { className: 'sc-hint', style: { color: 'var(--sc-danger)' } }, '请至少设置 1 道题。') : null),
            h('div', { className: 'sc-field' }, h('div', { className: 'sc-label' }, h('span', null, '难度')),
              h(Segmented, { label: '试卷难度', block: true, value: difficulty, disabled: busy, onChange: setDifficulty, options: [{ value: 'basic', label: '基础', title: '侧重识记与基本理解' }, { value: 'medium', label: '中等', title: '侧重理解与常规应用' }, { value: 'advanced', label: '提高', title: '侧重综合运用与迁移' }] })),
            h('div', { className: 'sc-field' }, h('div', { className: 'sc-label' }, h('span', null, '建议时长')),
              h(Segmented, { label: '建议时长', block: true, value: durationMinutes, disabled: busy, onChange: setDurationMinutes, options: [30, 45, 60, 90, 120].map((value) => ({ value, label: `${value} 分`, title: `${value} 分钟` })) })),
            h(Field, { label: '补充要求（可选）', htmlFor: 'sc-exam-instructions', extra: h('small', null, `${instructions.length} / 500`), hint: '可以说明侧重点或题型风格，例如“多考概念辨析”“简答题侧重应用”。' },
              h('textarea', { id: 'sc-exam-instructions', className: 'sc-textarea', rows: 4, maxLength: 500, value: instructions, disabled: busy, placeholder: '例如：重点考查本章核心概念，计算题给出必要步骤分…（这里的说明用于生成；试卷开头的考试说明可生成后再编辑）', onChange: (event) => setInstructions(event.target.value) })),
            h('div', { className: 'sc-form-footer' },
              h('button', { type: 'button', className: 'sc-btn sc-btn-primary sc-btn-lg', disabled: busy || noMaterials || !scopeValid(course, effectiveScope) || stats.questions < 1, onClick: submit },
                busy ? h(Spinner) : h(Icon, { name: 'sparkles', size: 16 }), busy ? '正在出卷，请稍候…' : replaceId ? '重新生成并替换' : '生成试卷'),
              h('p', { className: 'sc-hint', style: { textAlign: 'center', margin: 0 } }, '题目较多的试卷需要更长时间，请保持页面打开。')),
            h(ErrorLine, { message: error })),
          h('div', { className: 'sc-result-panel' },
            exams.length > 1 ? h(ExamStrip, { exams, course, selectedId, onSelect: setSelectedId }) : null,
            selected ? h(ExamViewer, {
              key: selected.id, exam: selected, courseId: course.id, courseTitle: course.title, setData, notify, openAi,
              done: progressDone(course, selected.id), onRegenerate: () => startReplace(selected), onDelete: () => { setDeleteError(''); setDeleteTarget(selected) }, onPrint,
            }) : h('div', { className: 'sc-result-empty' },
              h('div', { className: 'sc-empty-icon' }, busy ? h(Spinner, { size: 21 }) : h(Icon, { name: 'clipboard', size: 23 })),
              h('h3', { style: { margin: 0, fontSize: 15, fontWeight: 650 } }, busy ? '正在命题与组卷…' : '生成第一份试卷'),
              h('p', { style: { margin: '7px 0 0', fontSize: 12.5, lineHeight: 1.8, color: 'var(--sc-text-2)', maxWidth: 330 } }, busy ? '正在阅读所选教材，按题型与分值命题并整理答案，预计需要数十秒。' : '在左侧选好范围、题型题量、分值和难度。生成后可查看答案与解析、编辑题目，并打印或导出 PDF。')))), 
        deleteTarget ? h(ConfirmModal, {
          title: '删除这份试卷？', description: `《${deleteTarget.title || '未命名试卷'}》及其完成标记、笔记将被一并删除，且无法恢复。`, confirmLabel: deleting ? '正在删除…' : '确认删除', tone: 'danger', busy: deleting, onClose: closeDelete, onConfirm: confirmDelete,
        }, deleteError ? h(Callout, { tone: 'error', icon: 'alert' }, deleteError) : null) : null)
    }

    function ExamStrip({ exams, course, selectedId, onSelect }) {
      return h('div', { className: 'sc-piece-strip', role: 'tablist', 'aria-label': '已生成的试卷' }, exams.map((exam) => h('button', {
        key: exam.id, type: 'button', role: 'tab', className: 'sc-piece', 'aria-selected': exam.id === selectedId, title: exam.title, onClick: () => onSelect(exam.id),
      }, h(Icon, { name: 'clipboard', size: 15 }),
      h('span', null, h('strong', null, exam.title || '未命名试卷'), h('small', null, `${exam.questionCount || 0} 题 · ${exam.totalScore || 0} 分 · ${exam.status === 'final' ? '已定稿' : '草稿'}${progressDone(course, exam.id) ? ' · 已完成' : ''}`)))))
    }

    /* --------------------------------- Chat ---------------------------------- */
    function ChatTab({ course, setTab, setData, notify, openAi, openArtifact }) {
      const materials = course.materials || []
      const storageKey = `sc.chat.${course.id}`
      const draftKey = `${storageKey}.draft`
      const initialRef = useRef(null)
      if (initialRef.current === null) {
        let saved = null
        try { saved = JSON.parse(window.sessionStorage.getItem(storageKey) || 'null') } catch { saved = null }
        initialRef.current = saved && typeof saved === 'object' ? saved : {}
      }
      const saved = initialRef.current
      const [mode, setMode] = useState(() => {
        if (saved.mode === 'general') return 'general'
        return materials.length > 0 ? 'textbook' : 'general'
      })
      const [scope, setScope] = useState(() => {
        if (saved.scope && typeof saved.scope === 'object') return pruneScope(course, saved.scope) || { all: false, items: [] }
        return materials.length > 0 ? allScope() : { all: false, items: [] }
      })
      const [scopeOpen, setScopeOpen] = useState(false)
      const [draft, setDraft] = useState(() => {
        try { return window.sessionStorage.getItem(draftKey) || '' } catch { return '' }
      })
      const [pending, setPending] = useState(null)
      const [error, setError] = useState('')
      const [clearOpen, setClearOpen] = useState(false)
      const [clearing, setClearing] = useState(false)
      const [clearError, setClearError] = useState('')
      const [source, setSource] = useState(null)
      const messagesRef = useRef(null)
      const areaRef = useRef(null)
      const sourceReq = useRef(0)
      const aliveRef = useRef(true)
      const messages = Array.isArray(course.chats) ? course.chats : []
      const effectiveScope = useMemo(() => pruneScope(course, scope), [course, scope])
      const scopeOk = scopeValid(course, effectiveScope)
      useEffect(() => {
        aliveRef.current = true
        return () => { aliveRef.current = false }
      }, [])
      useEffect(() => {
        try {
          if (draft) window.sessionStorage.setItem(draftKey, draft)
          else window.sessionStorage.removeItem(draftKey)
        } catch { /* drafts are a convenience; storage may be unavailable */ }
      }, [draft, draftKey])
      useEffect(() => {
        try {
          window.sessionStorage.setItem(storageKey, JSON.stringify({
            mode,
            scope: effectiveScope,
          }))
        } catch { /* ignore storage limits */ }
      }, [mode, effectiveScope, storageKey])
      useEffect(() => {
        const node = messagesRef.current
        if (node) node.scrollTop = node.scrollHeight
      }, [messages.length, pending])
      useEffect(() => {
        const area = areaRef.current
        if (!area) return
        area.style.height = 'auto'
        area.style.height = `${Math.min(136, Math.max(38, area.scrollHeight))}px`
      }, [draft])
      useEffect(() => {
        if (!materials.length && mode === 'textbook') { setMode('general'); setScopeOpen(false) }
      }, [materials.length, mode])
      const changeMode = (next) => {
        if (next === 'textbook' && !materials.length) {
          notify('还没有教材，请先到“教材”页导入，或使用开放提问。', 'info')
          return
        }
        setMode(next); setScopeOpen(next === 'textbook' ? scopeOpen : false); setError('')
      }
      const send = async (preset) => {
        if (pending) return
        const question = String(preset !== undefined ? preset : draft).trim()
        if (!question) { setError('请输入你想问的问题。'); return }
        if (question.length > 2000) { setError('问题最多 2,000 个字符，请精简后再问。'); return }
        if (mode === 'textbook') {
          if (!materials.length) { setError('还没有可以引用的教材，请先导入教材，或切换到开放提问。'); return }
          if (!scopeOk) { setError('请先选择要参考的教材或章节，再开始提问。'); setScopeOpen(true); return }
        }
        const sentMode = mode
        const sentScope = effectiveScope
        setError(''); setPending({ question, mode: sentMode, scopeLabel: sentMode === 'textbook' ? scopeSummary(course, sentScope) : '' })
        setDraft('')
        try {
          const body = { courseId: course.id, question, mode: sentMode }
          if (sentMode === 'textbook') body.scope = sentScope
          const payload = await api('/ask', { method: 'POST', body })
          if (!aliveRef.current) return
          setData(payload.state)
          if (payload.message?.generator === 'local') notify('没有可用的 AI 模型，已返回教材检索结果，请留意回答提示。', 'info')
        } catch (err) {
          if (!aliveRef.current) return
          setError(err.message)
          setDraft((current) => current || question)
        } finally {
          if (aliveRef.current) setPending(null)
        }
      }
      const openSource = async (citation) => {
        const request = ++sourceReq.current
        setSource({
          citation, loading: true, error: '',
          materialTitle: citation.materialTitle || '教材', chapterTitle: citation.chapterTitle || '章节',
          text: '',
        })
        if (!citation.materialId || !citation.chapterId) {
          setSource((current) => current && { ...current, loading: false, error: '这条引用缺少教材位置信息，暂时无法定位原文。' })
          return
        }
        try {
          const payload = await api('/materials/read', { method: 'POST', body: { courseId: course.id, materialId: citation.materialId, chapterId: citation.chapterId } })
          if (!aliveRef.current || request !== sourceReq.current) return
          setSource({
            citation, loading: false, error: '',
            materialTitle: payload.material?.title || citation.materialTitle || '教材',
            chapterTitle: payload.chapter?.title || citation.chapterTitle || '章节',
            text: payload.chapter?.text || '',
          })
        } catch (err) {
          if (!aliveRef.current || request !== sourceReq.current) return
          setSource((current) => current && { ...current, loading: false, error: err.message })
        }
      }
      const closeSource = () => { sourceReq.current += 1; setSource(null) }
      const closeClear = () => { if (!clearing) { setClearOpen(false); setClearError('') } }
      const confirmClear = async () => {
        if (clearing) return
        setClearing(true); setClearError('')
        try {
          const payload = await api('/chats/clear', { method: 'POST', body: { courseId: course.id } })
          if (!aliveRef.current) return
          setData(payload.state); setClearOpen(false); setError(''); notify('本课程的对话记录已清空')
        } catch (err) {
          if (aliveRef.current) setClearError(err.message)
        } finally {
          if (aliveRef.current) setClearing(false)
        }
      }
      const focusScopeChapter = useMemo(() => {
        const items = scopeItems(course, effectiveScope)
        if (!items.length) return ''
        const item = items[0]
        const material = materials.find((entry) => entry.id === item.materialId)
        const chapter = material?.chapters?.find((entry) => entry.id === item.chapterId)
        return chapter?.title || ''
      }, [course, effectiveScope, materials])
      const suggestions = mode === 'textbook'
        ? [
          focusChapterTitle(focusScopeChapter, '请用自己的话梳理所选范围的核心内容'),
          '这部分里有哪些容易混淆的概念？请结合教材帮我区分。',
          '请用生活化的例子解释所选范围的难点，并标明教材出处。',
        ]
        : ['如何用费曼学习法检验自己是否真正理解了一个概念？', '帮我设计一个每周复盘的学习方法。', '学习时容易拖延，有什么可执行的小策略？']
      const canSend = !pending && draft.trim().length > 0
      return h(React.Fragment, null,
        h('div', { className: 'sc-chat-shell', role: 'region', 'aria-label': '课程答疑' },
          h('div', { className: 'sc-chat-head' },
            h('div', { className: 'sc-chat-heading' },
              h('h2', null, h(Icon, { name: 'message', size: 17 }), '课程答疑'),
              h('p', null, mode === 'textbook' ? '只依据所选教材回答，结论带有可回看的出处。' : '开放提问，不检索教材；适合问方法、背景与延伸知识。')),
            h('div', { className: 'sc-chat-head-actions' },
              mode === 'textbook' ? h('button', {
                type: 'button', className: 'sc-scope-chip', 'aria-expanded': scopeOpen, 'aria-controls': 'sc-chat-scope-panel',
                title: '调整本次问答参考的教材范围', onClick: () => setScopeOpen((open) => !open),
              }, h(Icon, { name: 'bookOpen', size: 14 }), h('span', null, scopeSummary(course, effectiveScope)), h(Icon, { name: 'chevronDown', size: 13 })) : null,
              h('button', { type: 'button', className: 'sc-btn sc-btn-ghost sc-btn-sm', disabled: messages.length === 0 || Boolean(pending), title: '清空这门课的全部问答记录', onClick: () => { setClearError(''); setClearOpen(true) } }, h(Icon, { name: 'trash', size: 13 }), '清空'))),
          mode === 'textbook' && scopeOpen ? h('div', { className: 'sc-chat-scope', id: 'sc-chat-scope-panel' },
            h(ScopePicker, { course, value: effectiveScope, onChange: setScope, disabled: Boolean(pending), compact: true }),
            h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginTop: 8, flexWrap: 'wrap' } },
              h('span', { style: { fontSize: 11, color: 'var(--sc-text-3)' } }, '范围越小，检索越聚焦；问题与所选内容无关时，AI 会直接说明没找到依据。'),
              h('button', { type: 'button', className: 'sc-btn sc-btn-ghost sc-btn-sm', onClick: () => setScopeOpen(false) }, '完成'))) : null,
          h('div', { className: 'sc-chat-messages', ref: messagesRef, role: 'log', 'aria-live': 'polite', 'aria-label': '对话记录' },
            messages.length === 0 && !pending ? h('div', { className: 'sc-chat-empty' },
              h('div', { className: 'sc-chat-empty-art' }, h(Icon, { name: mode === 'textbook' ? 'bookOpen' : 'sparkles', size: 26 })),
              h('h3', null, mode === 'textbook' ? '哪一句没读懂，就从这里问起' : '问一个教材之外的问题'),
              h('p', null, mode === 'textbook'
                ? (materials.length ? '回答会先检索你选定的教材章节，再引用原文。点击回答里的编号或来源，可回到原章节核对上下文。' : '还没有教材。先导入 PDF、Word、TXT 或 Markdown，或切到“开放提问”直接问。')
                : '开放提问不会引用教材，也不会把通用知识说成教材结论。回答仍会保存在这门课的对话记录中。'),
              h('div', { className: 'sc-suggestions' }, suggestions.map((text) => h('button', { key: text, type: 'button', className: 'sc-suggestion', disabled: mode === 'textbook' && !scopeOk, onClick: () => send(text) }, text)))) : null,
            messages.map((message) => h(ChatMessage, { key: message.id || `${message.createdAt}-${message.role}`, message, onCite: openSource })),
            pending ? h(React.Fragment, null,
              h('div', { className: 'sc-msg is-user' }, h('div', { className: 'sc-msg-main' }, h('div', { className: 'sc-msg-bubble' }, pending.question))),
              h('div', { className: 'sc-msg is-assistant' },
                h('div', { className: 'sc-msg-avatar', 'aria-hidden': 'true' }, h(Icon, { name: 'sparkles', size: 15 })),
                h('div', { className: 'sc-msg-main' },
                  h('div', { className: 'sc-msg-bubble' }, h('span', { className: 'sc-typing', role: 'status' }, h('span', { className: 'sc-typing-dots', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), pending.mode === 'textbook' ? '正在检索教材并组织回答…' : '正在思考…')),
                  h('div', { className: 'sc-msg-meta' }, h('span', null, pending.mode === 'textbook' ? `教材问答 · ${pending.scopeLabel}` : '开放提问'))))) : null),
          error ? h('div', { className: 'sc-chat-composer', style: { paddingTop: 0, borderTop: 0, paddingBottom: 4 } },
            h(Callout, { tone: 'error', icon: 'alert', className: 'sc-chat-error' },
              h('span', null, error, ' '),
              draft.trim() ? h('button', { type: 'button', className: 'sc-btn sc-btn-danger-ghost sc-btn-sm', disabled: Boolean(pending), onClick: () => send() }, '重试') : null)) : null,
          h('div', { className: 'sc-chat-composer' },
            h('div', { className: 'sc-mode-cards', style: { marginBottom: 9, marginTop: 0 } },
              h('button', { type: 'button', className: 'sc-mode-card', 'aria-pressed': mode === 'textbook', disabled: Boolean(pending) || !materials.length, title: materials.length ? '' : '请先导入教材', onClick: () => changeMode('textbook') },
                h('div', { className: 'sc-mode-card-top' }, h(Icon, { name: 'library', size: 15 }), h('span', { className: 'sc-mode-radio' }, h(Icon, { name: 'check', size: 10 }))),
                h('b', null, '教材问答'), h('span', null, materials.length ? '依据所选章节回答，回答带出处' : '导入教材后可用')),
              h('button', { type: 'button', className: 'sc-mode-card', 'aria-pressed': mode === 'general', disabled: Boolean(pending), onClick: () => changeMode('general') },
                h('div', { className: 'sc-mode-card-top' }, h(Icon, { name: 'sparkles', size: 15 }), h('span', { className: 'sc-mode-radio' }, h(Icon, { name: 'check', size: 10 }))),
                h('b', null, '开放提问'), h('span', null, '不引用教材，适合问方法、背景与延伸知识'))),
            h('div', { className: 'sc-composer-box' },
              h('textarea', {
                ref: areaRef, rows: 1, value: draft, maxLength: 2000, 'aria-label': '输入你的问题',
                placeholder: mode === 'textbook' ? (scopeOk ? '就所选教材提问，Enter 发送，Shift + Enter 换行…' : '请先在上方选择教材范围…') : '输入一个通用问题，Enter 发送，Shift + Enter 换行…',
                onChange: (event) => { setDraft(event.target.value); if (error) setError('') },
                onKeyDown: (event) => {
                  if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent?.isComposing && event.keyCode !== 229) {
                    event.preventDefault()
                    if (canSend) send()
                  }
                },
              }),
              h('button', { type: 'button', className: 'sc-composer-send', 'aria-label': pending ? '正在等待回答' : '发送问题', title: pending ? '正在等待回答…' : '发送（Enter）', disabled: !canSend, onClick: () => send() },
                pending ? h(Spinner) : h(Icon, { name: 'send', size: 16 }))),
            h('div', { className: 'sc-composer-foot' },
              h('span', null, pending ? '回答生成中，可以继续输入下一个问题。' : 'AI 可能出错，请用原文出处核对重要结论。'),
              h('span', { style: { whiteSpace: 'nowrap', flex: '0 0 auto' } }, `${fmtNum(draft.length)} / 2,000`)),
            h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 4, fontSize: 10.5, color: 'var(--sc-text-3)' } },
              h('span', null, course.mode === 'teach' ? '备课时可直接问教材依据或设计追问。' : '复习时把回答中的引用与原章节对照，理解更牢。'),
              h('button', { type: 'button', className: 'sc-btn sc-btn-ghost sc-btn-sm', style: { height: 24, fontSize: 10.5, padding: '0 6px' }, disabled: Boolean(pending) || !materials.length, onClick: () => setTab('materials') }, '管理教材')))),
        clearOpen ? h(ConfirmModal, {
          title: '清空全部对话？', description: '这门课中保存的提问、回答和引用记录都会被移除，且无法恢复。已生成的规划、教案、讲义和试卷不受影响。',
          confirmLabel: clearing ? '正在清空…' : '清空对话', tone: 'danger', busy: clearing, onClose: closeClear, onConfirm: confirmClear,
        }, clearError ? h(Callout, { tone: 'error', icon: 'alert' }, clearError) : null) : null,
        source ? h(Modal, {
          title: '教材原文', description: `${source.materialTitle} · ${source.chapterTitle}`, width: 780, onClose: closeSource,
          footer: [h('span', { key: 'note', className: 'is-start', style: { fontSize: 11, color: 'var(--sc-text-3)' } }, '黄色标记为回答引用的原文片段'), h('button', { key: 'close', type: 'button', className: 'sc-btn sc-btn-secondary', onClick: closeSource }, '关闭')],
        },
          source.loading ? h('div', { style: { display: 'flex', alignItems: 'center', gap: 9, padding: '20px 0', color: 'var(--sc-text-2)', fontSize: 13 } }, h(Spinner), '正在读取教材原文…')
            : source.error ? h(Callout, { tone: 'error', icon: 'alert' }, source.error)
              : h(React.Fragment, null,
                h(Callout, { tone: 'info', icon: 'bookOpen', style: { marginBottom: 12 } }, '下面是引用所在的完整章节。AI 回答可能有概括或偏差，请以原文为准。'),
                h('div', { className: 'sc-source-text' }, highlightSource(source.text, source.citation.quote)),
                source.text && source.citation.quote && source.text.indexOf(source.citation.quote) < 0 ? h('p', { className: 'sc-hint', style: { marginTop: 10 } }, '引用片段可能经过空白整理，未能在原文中精确标出；你仍可在这里阅读完整章节并自行核对。') : null)) : null)
    }

    function focusChapterTitle(chapterTitle, fallback) {
      const title = String(chapterTitle || '').trim()
      if (!title) return fallback
      return `「${title.length > 34 ? `${title.slice(0, 34)}…` : title}」这部分，请帮我梳理重点。`
    }

    function highlightSource(text, quote) {
      const source = String(text || '')
      const needle = typeof quote === 'string' ? quote : ''
      const index = needle ? source.indexOf(needle) : -1
      if (index < 0) return source
      return h(React.Fragment, null,
        source.slice(0, index),
        h('mark', { className: 'sc-source-hit' }, source.slice(index, index + needle.length)),
        source.slice(index + needle.length))
    }

    function ChatMessage({ message, onCite }) {
      const [copied, setCopied] = useState(false)
      const isUser = message.role === 'user'
      if (isUser) return h('div', { className: 'sc-msg is-user' }, h('div', { className: 'sc-msg-main' }, h('div', { className: 'sc-msg-bubble' }, message.content)))
      const citations = Array.isArray(message.citations) ? message.citations : []
      const generator = message.generator === 'ai' ? 'AI 生成' : message.generator === 'local' ? (message.mode === 'general' ? '离线提示' : '教材检索') : 'AI 回答'
      const copy = async () => {
        const ok = await copyText(message.content || '')
        if (ok) { setCopied(true); window.setTimeout(() => setCopied(false), 1600) }
      }
      return h('div', { className: 'sc-msg is-assistant' },
        h('div', { className: 'sc-msg-avatar', 'aria-hidden': 'true' }, h(Icon, { name: 'sparkles', size: 15 })),
        h('div', { className: 'sc-msg-main' },
          h('div', { className: 'sc-msg-bubble' }, h(Markdown, { text: message.content || '', citations, onCite })),
          citations.length ? h('div', { className: 'sc-citations', 'aria-label': '引用来源' }, citations.map((citation, index) => h('button', {
            key: `${citation.ref}-${index}`, type: 'button', className: 'sc-citation-chip', title: `查看原文：${citation.materialTitle || ''} · ${citation.chapterTitle || ''}`,
            onClick: () => onCite(citation),
          }, h('b', null, citation.ref ?? index + 1), h('span', null, `${citation.materialTitle || '教材'} · ${citation.chapterTitle || '原文'}`), h(Icon, { name: 'chevronRight', size: 11 })))) : null,
          message.notice ? h('div', { className: 'sc-msg-notice', role: 'note' }, h(Icon, { name: 'alert', size: 12 }), h('span', null, message.notice)) : null,
          h('div', { className: 'sc-msg-meta' },
            h('span', null, generator), message.model ? h('span', { title: message.model }, `· ${String(message.model).split('/').pop()}`) : null,
            message.mode === 'general' ? h('span', null, '· 开放提问') : message.scopeLabel ? h('span', { title: message.scopeLabel }, `· ${message.scopeLabel}`) : null,
            message.createdAt ? h('span', null, `· ${fmtDate(message.createdAt)}`) : null,
            h('button', { type: 'button', className: 'sc-btn sc-btn-ghost sc-btn-sm', style: { height: 22, padding: '0 6px', fontSize: 10.5, marginLeft: 2 }, title: '复制这条回答', onClick: copy }, h(Icon, { name: copied ? 'check' : 'copy', size: 11 }), copied ? '已复制' : '复制'))))
    }

    /* --------------------------------- Notes --------------------------------- */
    function buildNotesMarkdown(course) {
      const noted = dedupeArtifacts(course).filter((artifact) => String(artifact.notes || '').trim())
      const lines = [
        `# ${course.title || '未命名课程'} · 课程笔记`,
        '',
        `> 共 ${noted.length} 份内容的笔记 · 导出于 ${fmtDate(new Date().toISOString())}`,
        '',
      ]
      for (const artifact of noted) {
        lines.push(`## ${artifact.title || '未命名内容'}`, '', `*${kindLabel(artifact.kind)} · 最近更新 ${fmtDate(artifact.updatedAt)}*`, '', String(artifact.notes || '').trim(), '')
      }
      lines.push('---', '', '笔记由 dsh-smart-course 导出；内容随原始资料保存，重新生成不会覆盖。')
      return `${lines.join('\n')}\n`
    }

    function NotesTab({ course, openArtifact, setTab, notify }) {
      const [copied, setCopied] = useState('')
      const noted = useMemo(() => dedupeArtifacts(course).filter((artifact) => String(artifact.notes || '').trim()), [course])
      const all = useMemo(() => dedupeArtifacts(course), [course])
      const flash = (key) => { setCopied(key); window.setTimeout(() => setCopied((current) => current === key ? '' : current), 1800) }
      const copyAll = async () => {
        if (!noted.length) return
        const ok = await copyText(buildNotesMarkdown(course))
        if (ok) { flash('all'); notify('全部笔记已复制为 Markdown 文本') } else notify('复制失败，请检查剪贴板权限，或改用导出文件。', 'error')
      }
      const exportAll = () => {
        if (!noted.length) return
        try {
          const markdown = buildNotesMarkdown(course)
          const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' })
          const url = URL.createObjectURL(blob)
          const link = document.createElement('a')
          const safeTitle = String(course.title || '课程').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').trim().slice(0, 50) || '课程'
          link.href = url; link.download = `${safeTitle}-笔记.md`; link.style.display = 'none'
          document.body.appendChild(link); link.click(); link.remove()
          window.setTimeout(() => URL.revokeObjectURL(url), 1500)
          notify('已导出全部笔记为 Markdown 文件')
        } catch (err) { notify(`导出失败：${err.message || '浏览器不支持文件导出'}`, 'error') }
      }
      return h(React.Fragment, null,
        h('div', { className: 'sc-section-head' },
          h('div', null, h('h2', null, '我的笔记'), h('p', null, '把各份内容里的心得、易错点和疑问集中在这里。笔记随对应内容自动保存，重新生成不会丢失。')),
          h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 8 } },
            h('button', { type: 'button', className: 'sc-btn sc-btn-secondary sc-btn-sm', disabled: !noted.length, onClick: copyAll }, h(Icon, { name: copied === 'all' ? 'check' : 'copy', size: 13 }), copied === 'all' ? '已复制' : '复制全部'),
            h('button', { type: 'button', className: 'sc-btn sc-btn-primary sc-btn-sm', disabled: !noted.length, onClick: exportAll }, h(Icon, { name: 'arrowDown', size: 13 }), '导出 Markdown'))),
        noted.length === 0 ? h('div', { className: 'sc-empty-shelf' },
          h('div', { className: 'sc-empty-art' }, h(Icon, { name: 'notebook', size: 25 })),
          h('h3', null, '还没有写下笔记'),
          h('p', null, all.length ? '打开任意一份规划、教案、讲义或试卷，在右侧的“我的笔记”里写下自己的理解。保存后，这里会按内容汇总，方便集中回顾与导出。' : '生成第一份规划、讲义或试卷后，就可以在它的右侧随时记笔记。也可以先去“答疑”把没读懂的问题问清楚。'),
          h('div', { style: { display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8 } },
            all.length ? h('button', { type: 'button', className: 'sc-btn sc-btn-primary', onClick: () => openArtifact(all[0].kind, all[0].id) }, h(Icon, { name: 'edit', size: 15 }), '打开最近一份内容')
              : h('button', { type: 'button', className: 'sc-btn sc-btn-primary', onClick: () => setTab('docs') }, h(Icon, { name: 'notebook', size: 15 }), '去生成学习内容'),
            h('button', { type: 'button', className: 'sc-btn sc-btn-secondary', onClick: () => setTab('chat') }, h(Icon, { name: 'message', size: 15 }), '去答疑')),
        ) : h(React.Fragment, null,
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 11, color: 'var(--sc-text-3)', fontSize: 11.5 } },
            h(Icon, { name: 'notebook', size: 13 }), `共 ${noted.length} 份内容写了笔记 · 合计 ${fmtNum(noted.reduce((sum, artifact) => sum + String(artifact.notes || '').length, 0))} 字 · 打开对应内容即可修改原文`),
          h('div', { className: 'sc-notes-tab-list' }, noted.map((artifact) => h(NoteCard, { key: artifact.id, artifact, openArtifact })))
        ),
        h('p', { className: 'sc-hint', style: { marginTop: 14, display: 'flex', alignItems: 'center', gap: 5 } }, h(Icon, { name: 'info', size: 12 }), '导出的 Markdown 包含课程名、内容标题、类型、更新时间和完整笔记，不包括教材原文。'))
    }

    function NoteCard({ artifact, openArtifact }) {
      const [expanded, setExpanded] = useState(false)
      const text = String(artifact.notes || '')
      const limit = 360
      const long = text.length > limit
      const shown = expanded || !long ? text : `${text.slice(0, limit).trimEnd()}…`
      const icon = artifact.kind === 'plan' ? 'compass' : artifact.kind === 'exam' ? 'clipboard' : artifact.kind === 'lesson' ? 'layout' : 'lightbulb'
      return h('article', { className: 'sc-note-card' },
        h('div', { className: 'sc-note-head' },
          h('div', { style: { minWidth: 0 } },
            h('span', { className: 'sc-badge sc-badge-outline', style: { display: 'inline-flex', alignItems: 'center', gap: 4 } }, h(Icon, { name: icon, size: 11 }), kindLabel(artifact.kind)),
            h('h3', null, artifact.title || '未命名内容')),
          h('span', { className: 'sc-hint', style: { whiteSpace: 'nowrap', flex: '0 0 auto', marginTop: 3 } }, `${fmtNum(text.length)} 字`)),
        h('p', { className: 'sc-note-text' }, shown),
        h('div', { className: 'sc-note-foot' },
          h('span', null, `${fmtDate(artifact.updatedAt)} 更新` + (artifact.scopeLabel ? ` · ${artifact.scopeLabel}` : '')),
          h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 6 } },
            long ? h('button', { type: 'button', className: 'sc-btn sc-btn-ghost sc-btn-sm', 'aria-expanded': expanded, onClick: () => setExpanded((value) => !value) }, expanded ? '收起' : '展开全文', h(Icon, { name: expanded ? 'chevronDown' : 'chevronRight', size: 12 })) : null,
            h('button', { type: 'button', className: 'sc-btn sc-btn-soft sc-btn-sm', title: '打开对应内容查看完整文档或试卷，并编辑笔记', onClick: () => openArtifact(artifact.kind, artifact.id) }, '打开内容', h(Icon, { name: 'arrowRight', size: 12 })))))
    }

    /* ------------------------------- Printing -------------------------------- */
    function printTextBlock(title, text) {
      const value = String(text || '').trim()
      if (!value) return null
      return h('div', { className: 'sc-print-plan-block' }, h('h4', null, title), h('p', null, value))
    }

    function printListBlock(title, items) {
      const list = (Array.isArray(items) ? items : []).map((entry) => String(entry || '').trim()).filter(Boolean)
      if (!list.length) return null
      return h('div', { className: 'sc-print-plan-block' }, h('h4', null, title), h('ul', null, list.map((entry, index) => h('li', { key: index }, entry))))
    }

    function PrintOverlay({ print, course, onClose }) {
      const [showAnswers, setShowAnswers] = useState(Boolean(print.showAnswers))
      useEffect(() => {
        const previous = document.activeElement
        const oldOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        const handle = (event) => {
          if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onClose() }
        }
        document.addEventListener('keydown', handle)
        return () => {
          document.removeEventListener('keydown', handle)
          document.body.style.overflow = oldOverflow
          if (previous && typeof previous.focus === 'function' && document.contains(previous)) {
            try { previous.focus({ preventScroll: true }) } catch { /* best effort */ }
          }
        }
      }, [onClose])
      const item = print.item
      let label = '试卷'
      let paper = null
      if (print.kind === 'exam') {
        label = '试卷'
        paper = h(ExamPaper, { exam: item, courseTitle: course.title, showAnswers })
      } else if (print.kind === 'plan') {
        label = item.mode === 'teach' ? '教学规划' : '学习规划'
        const sessions = Array.isArray(item.sessions) ? item.sessions : []
        const teaching = item.mode === 'teach'
        paper = h('article', { className: 'sc-print-paper' },
          h('div', { className: 'sc-print-doc-kicker' }, `${course.title} · ${label} · 知课`),
          h('h2', { className: 'sc-print-doc-title' }, item.title || '未命名规划'),
          h('div', { className: 'sc-print-doc-meta' },
            `${sessions.length} 个${teaching ? '课次' : '学习单元'}${item.scopeLabel ? ` · ${item.scopeLabel}` : ''}`),
          item.overview ? h('p', { className: 'sc-print-plan-overview' }, item.overview) : null,
          sessions.length
            ? h('div', { className: 'sc-print-plan-sessions' }, sessions.map((session, index) => h('section', { key: session.id || index, className: 'sc-print-plan-session' },
              h('div', { className: 'sc-print-plan-session-head' },
                h('span', null, String(index + 1).padStart(2, '0')),
                h('div', null, h('h3', null, session.title || `第 ${index + 1} 次`), session.topic ? h('p', null, session.topic) : null),
                h('span', null, `${session.durationMinutes || item.durationMinutes || 45} 分钟`)),
              h(TimeAllocation, { parts: session.timeAllocation }),
              printListBlock(teaching ? '教学目标' : '学习目标', session.objectives),
              printListBlock('重点', session.keyPoints),
              printListBlock('难点', session.difficulties),
              printListBlock(teaching ? '教学方法与活动' : '学习方式', session.methods),
              printListBlock(teaching ? '教学准备' : '学习材料', session.materials),
              printTextBlock(teaching ? '课后作业' : '练习任务', session.assignment),
              printTextBlock(teaching ? '课堂检测' : '自检问题', session.checkpoint))))
            : h('p', { className: 'sc-hint' }, '这份规划里还没有课次。'))
      } else {
        label = DocKindLabel(item)
        paper = h('article', { className: 'sc-print-paper' },
          h('div', { className: 'sc-print-doc-kicker' }, `${course.title} · ${label} · 知课`),
          h('h2', { className: 'sc-print-doc-title' }, item.title || '未命名内容'),
          h('div', { className: 'sc-print-doc-meta' }, [
            item.durationMinutes ? `建议时长 ${fmtDuration(item.durationMinutes)}` : '',
            item.scopeLabel || '',
            item.updatedAt ? `更新于 ${fmtDate(item.updatedAt)}` : '',
          ].filter(Boolean).join(' · ')),
          item.content
            ? h('div', { className: 'sc-doc-body' }, h(Markdown, { text: item.content, course, allowCite: false }))
            : h('p', { className: 'sc-hint' }, '正文为空。'))
      }
      return ReactDOM.createPortal(h('div', { className: 'sc-print-overlay', role: 'dialog', 'aria-modal': 'true', 'aria-label': `打印预览：${item.title || label}` },
        h('div', { className: 'sc-print-bar' },
          h('div', { className: 'sc-print-bar-title' }, h(Icon, { name: 'printer', size: 16 }), h('span', null, `打印预览 · ${item.title || label}`)),
          h('div', { className: 'sc-print-bar-actions' },
            print.kind === 'exam' ? h('button', { type: 'button', className: 'sc-btn sc-btn-ghost sc-btn-sm', 'aria-pressed': showAnswers, onClick: () => setShowAnswers((value) => !value) },
              h(Icon, { name: showAnswers ? 'eyeOff' : 'eye', size: 13 }), showAnswers ? '隐藏参考答案' : '包含参考答案') : null,
            h('button', { type: 'button', className: 'sc-btn sc-btn-secondary sc-btn-sm', onClick: onClose }, h(Icon, { name: 'arrowLeft', size: 13 }), '返回'),
            h('button', { type: 'button', className: 'sc-btn sc-btn-primary sc-btn-sm', onClick: () => window.print() }, h(Icon, { name: 'printer', size: 13 }), '打印 / 导出 PDF'))),
        h('div', { className: 'sc-print-stage' }, paper)), document.body)
    }

    /* ------------------------------ Application ------------------------------ */
    const HOME_ROUTE = { view: 'home', courseId: null, tab: 'overview', focus: null }
    const PANEL_ID = 'smart-course'

    class ErrorBoundary extends React.Component {
      constructor(props) {
        super(props)
        this.state = { error: null, attempt: 0 }
      }
      static getDerivedStateFromError(error) {
        return { error }
      }
      componentDidCatch(error) {
        try { console.error('[dsh-smart-course] 界面渲染失败', error) } catch { /* logging is best effort */ }
      }
      retry = () => {
        this.setState((current) => ({ error: null, attempt: current.attempt + 1 }))
      }
      render() {
        if (this.state.error) {
          return h('div', { className: 'sc-page' },
            h('div', { className: 'sc-loading', role: 'alert' },
              h('div', { className: 'sc-empty-icon', style: { color: 'var(--sc-red)' } }, h(Icon, { name: 'alert', size: 23 })),
              h('h2', { style: { margin: 0, fontSize: 18 } }, '这一段内容暂时打不开'),
              h('p', { style: { margin: 0, maxWidth: 460, textAlign: 'center', fontSize: 13, lineHeight: 1.8, color: 'var(--sc-text-2)' } }, '你的教材和已生成内容仍保存在本机。可以先返回首页，或重试打开这一段。'),
              h('p', { style: { margin: 0, maxWidth: 460, textAlign: 'center', fontSize: 11.5, lineHeight: 1.7, color: 'var(--sc-text-3)' } }, String(this.state.error?.message || this.state.error || '未知界面错误')),
              h('div', { style: { display: 'flex', gap: 8 } },
                h('button', { type: 'button', className: 'sc-btn sc-btn-primary', onClick: this.retry }, h(Icon, { name: 'refresh', size: 14 }), '重试'),
                this.props.onHome ? h('button', { type: 'button', className: 'sc-btn sc-btn-secondary', onClick: this.props.onHome }, '返回首页') : null)))
        }
        return h(React.Fragment, { key: this.state.attempt }, this.props.children)
      }
    }

    function PanelIcon(props) {
      const size = Number.isFinite(props?.size) ? props.size : 20
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true', focusable: 'false',
        style: { display: 'block', flex: 'none', opacity: props?.active === false ? 0.78 : 1 },
      },
        h('path', { d: 'M12 6.2C10.4 4.8 8.3 4 5.8 4H3.5v13.2h2.3c2.5 0 4.6.8 6.2 2.2 1.6-1.4 3.7-2.2 6.2-2.2h2.3V4h-2.3C15.7 4 13.6 4.8 12 6.2Z', stroke: 'currentColor', strokeWidth: 1.8, strokeLinejoin: 'round' }),
        h('path', { d: 'M12 6.2v13.2', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' }),
        h('path', { d: 'm18.3 1.9.55 1.45 1.45.55-1.45.55-.55 1.45-.55-1.45-1.45-.55 1.45-.55z', fill: 'currentColor', opacity: 0.88 }))
    }

    function AppRoot() {
      const [state, setState] = useState(null)
      const [loading, setLoading] = useState(true)
      const [loadError, setLoadError] = useState('')
      const [route, setRoute] = useState(HOME_ROUTE)
      const [toast, setToast] = useState(null)
      const [aiOpen, setAiOpen] = useState(false)
      const [courseDialog, setCourseDialog] = useState(null)
      const [deleteCourse, setDeleteCourse] = useState(null)
      const [deletingCourse, setDeletingCourse] = useState(false)
      const [deleteError, setDeleteError] = useState('')
      const [printState, setPrintState] = useState(null)
      const toastTimer = useRef(null)
      const focusNonce = useRef(0)
      const load = useCallback(async () => {
        setLoading(true); setLoadError('')
        try {
          const payload = await api('/state')
          if (!payload || !Array.isArray(payload.courses)) throw new Error('插件返回了无法识别的数据。')
          setState(payload)
        } catch (error) {
          setLoadError(error?.message || '加载失败，请稍后重试。')
        } finally { setLoading(false) }
      }, [])
      useEffect(() => { load() }, [load])
      useEffect(() => () => window.clearTimeout(toastTimer.current), [])
      const notify = useCallback((message, kind = 'success') => {
        if (!message) return
        window.clearTimeout(toastTimer.current)
        setToast({ message, kind })
        toastTimer.current = window.setTimeout(() => setToast(null), kind === 'error' ? 4600 : 3000)
      }, [])
      const applyState = useCallback((next) => {
        if (next && Array.isArray(next.courses)) setState(next)
      }, [])
      const courses = state?.courses || []
      const course = route.view === 'course' ? courses.find((entry) => entry.id === route.courseId) || null : null
      useEffect(() => {
        if (state && route.view === 'course' && !course) setRoute(HOME_ROUTE)
      }, [state, route.view, route.courseId, course])
      const openCourse = useCallback((courseId, tab = 'overview') => {
        setPrintState(null)
        setRoute({ view: 'course', courseId, tab, focus: null })
      }, [])
      const setTab = useCallback((tab) => {
        setRoute((current) => ({ ...current, tab, focus: null }))
      }, [])
      const openArtifact = useCallback((kind, id) => {
        focusNonce.current += 1
        setRoute((current) => ({ ...current, tab: artifactTab(kind), focus: { kind, id, nonce: focusNonce.current } }))
      }, [])
      const openPrint = useCallback((kind, item, answers) => {
        if (!item) return
        setPrintState({ kind, item, showAnswers: typeof answers === 'boolean' ? answers : false })
      }, [])
      const closePrint = useCallback(() => setPrintState(null), [])
      const openCourseDelete = useCallback((target) => { setDeleteError(''); setDeleteCourse(target) }, [])
      const confirmCourseDelete = async () => {
        if (!deleteCourse || deletingCourse) return
        setDeletingCourse(true); setDeleteError('')
        try {
          const payload = await api('/courses/delete', { method: 'POST', body: { courseId: deleteCourse.id } })
          setState(payload.state)
          if (route.courseId === deleteCourse.id) setRoute(HOME_ROUTE)
          setDeleteCourse(null)
          notify('课程已删除')
        } catch (error) { setDeleteError(error?.message || '删除失败，请重试。') } finally { setDeletingCourse(false) }
      }
      const retry = () => { load() }
      let page
      if (loading && !state) {
        page = h('div', { className: 'sc-page' }, h('div', { className: 'sc-loading', role: 'status' },
          h('div', { className: 'sc-loading-mark' }, h(Icon, { name: 'bookOpen', size: 23 })),
          h('p', { style: { margin: 0, fontSize: 13 } }, '正在打开知课…')))
      } else if (loadError && !state) {
        page = h('div', { className: 'sc-page' }, h('div', { className: 'sc-loading', role: 'alert' },
          h('div', { className: 'sc-empty-icon', style: { color: 'var(--sc-red)' } }, h(Icon, { name: 'alert', size: 23 })),
          h('h2', { style: { margin: 0, fontSize: 18 } }, '暂时打不开知课'),
          h('p', { style: { margin: 0, maxWidth: 430, textAlign: 'center', fontSize: 13, lineHeight: 1.8, color: 'var(--sc-text-2)' } }, loadError),
          h('button', { type: 'button', className: 'sc-btn sc-btn-primary', onClick: retry }, h(Icon, { name: 'refresh', size: 14 }), '重新加载')))
      } else if (state && route.view === 'course' && course) {
        page = h('main', { className: 'sc-page' }, h(CourseWorkspace, {
          key: course.id, course, tab: route.tab, setTab, focus: route.focus, openArtifact,
          onBack: () => setRoute(HOME_ROUTE), openEdit: () => setCourseDialog({ course }),
          openDelete: () => openCourseDelete(course), notify, setData: applyState,
          openAi: () => setAiOpen(true), onPrint: openPrint,
          aiOnline: Boolean(state.settings?.ai?.available && state.settings?.ai?.selected),
        }))
      } else if (state) {
        page = h(HomeView, {
          courses, goCourse: openCourse, openCourseCreate: () => setCourseDialog({ course: null }),
          openCourseDelete,
        })
      } else {
        page = h('div', { className: 'sc-page' }, h('div', { className: 'sc-loading' }, h('p', null, '正在准备课程工作台…')))
      }
      return h('div', { className: 'sc-root' },
        h(Topbar, { ai: state?.settings?.ai, onHome: () => setRoute(HOME_ROUTE), onAi: () => { if (state) setAiOpen(true) } }),
        h(ErrorBoundary, { key: route.view === 'course' ? `${route.view}:${route.courseId}:${route.tab}` : route.view, onHome: () => setRoute(HOME_ROUTE) }, page),
        courseDialog ? h(CourseEditor, {
          course: courseDialog.course, notify, onClose: () => setCourseDialog(null),
          onUpdated: (next) => { applyState(next); setCourseDialog(null) },
          onCreated: (next, courseId) => {
            applyState(next); setCourseDialog(null)
            if (courseId) openCourse(courseId, 'materials')
          },
        }) : null,
        deleteCourse ? h(ConfirmModal, {
          title: '删除这门课程？',
          description: `《${deleteCourse.title || '未命名课程'}》中的教材、规划、教案、试卷、答疑记录和笔记都会被永久删除，无法恢复。`,
          confirmLabel: deletingCourse ? '正在删除…' : '确认删除', tone: 'danger', busy: deletingCourse,
          onClose: () => { if (!deletingCourse) setDeleteCourse(null) }, onConfirm: confirmCourseDelete,
        }, deleteError ? h(Callout, { tone: 'error', icon: 'alert' }, deleteError) : null) : null,
        aiOpen && state ? h(AISettingsModal, {
          ai: state.settings?.ai || {}, onClose: () => setAiOpen(false),
          onState: applyState, notify,
        }) : null,
        printState && course ? h(PrintOverlay, { key: `${printState.kind}:${printState.item.id}`, print: printState, course, onClose: closePrint }) : null,
        toast ? h('div', {
          className: cx('sc-toast', toast.kind === 'error' && 'is-error', toast.kind === 'success' && 'is-success'),
          role: toast.kind === 'error' ? 'alert' : 'status', 'aria-live': toast.kind === 'error' ? 'assertive' : 'polite',
        },
          h(Icon, { name: toast.kind === 'error' ? 'alert' : toast.kind === 'info' ? 'info' : 'checkCircle', size: 15 }),
          h('span', null, toast.message)) : null)
    }

    function apply(ctx) {
      ctx.effect(() => {
        const disposers = []
        const keep = (disposer) => { if (typeof disposer === 'function') disposers.push(disposer) }
        const style = document.createElement('style')
        style.id = 'dsh-smart-course-style'
        style.textContent = CSS
        document.head.appendChild(style)
        keep(ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: PANEL_ID, order: 24, label: '知课 · 智能课程',
        }, PanelIcon)))
        keep(ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ID }, AppRoot)))
        return () => {
          for (let index = disposers.length - 1; index >= 0; index -= 1) {
            try { disposers[index]() } catch { /* one failing disposer must not block the others */ }
          }
          if (style.parentNode) style.parentNode.removeChild(style)
        }
      }, 'dsh-smart-course: panel and page')
    }

    return { inject: ['slots'], apply }
  },
})
