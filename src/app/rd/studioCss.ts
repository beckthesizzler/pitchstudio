import { COND, INTER, MONO } from "./tokens"

/* The studio around the page: the editor (image 03) and the Report and Design home (images 00, 01, 02). */

export const EDITOR_CSS = `
.rde { position: fixed; inset: 0; display: grid; grid-template-columns: 280px 1fr auto; grid-template-rows: 60px 1fr; background: #1b1c20; color: #f2f2f4; font-family: ${INTER}; }
.rde button { font-family: ${INTER}; }
.rde-top { grid-column: 1 / -1; display: flex; align-items: center; gap: 10px; padding: 0 24px; background: #111215; border-bottom: 1px solid rgba(255,255,255,0.06); }
.rde-top .back { background: none; border: 0; color: #9a9ba3; font-size: 15px; cursor: pointer; padding: 0 14px 0 0; }
.rde-top .back:hover { color: #fff; }
.rde-top .title { font-size: 15px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 420px; }
.rde-top .saved { font-size: 13px; font-weight: 600; color: #d8f34a; margin-left: 14px; white-space: nowrap; }
.rde-top .saved.saving { color: #9a9ba3; } .rde-top .saved.error { color: #ff8a80; }
.rde-top .grow { flex: 1; }
.rde-top .lbl { color: #9a9ba3; font-size: 14px; margin-right: 4px; }
.rde-top .round { width: 32px; height: 32px; border-radius: 50%; border: 0; background: #24252b; color: #fff; font-size: 17px; cursor: pointer; }
.rde-top .round:hover { background: #33343b; }
.rde-top .sw { display: flex; } .rde-top .sw i { width: 22px; height: 22px; border-radius: 50%; border: 2px solid #111215; margin-left: -4px; box-shadow: 0 0 0 1px rgba(255,255,255,0.15); }
.rde-top .sw i:first-child { margin-left: 0; box-shadow: 0 0 0 2px #fff; }
.rde-top .pill { height: 34px; border-radius: 99px; border: 0; background: #24252b; color: #fff; font-size: 14px; font-weight: 600; padding: 0 14px; cursor: pointer; white-space: nowrap; margin-left: 6px; }
.rde-top .pill:hover { background: #33343b; }
.rde-top .post { height: 36px; border-radius: 99px; border: 0; background: #d8f34a; color: #0e0f12; font-size: 15px; font-weight: 700; padding: 0 26px; cursor: pointer; margin-left: 8px; }
.rde-top .mode { position: relative; }
.rde-top .menu { position: absolute; top: 40px; left: 6px; background: #16171b; border: 1px solid rgba(255,255,255,0.1); border-radius: 10px; padding: 6px; z-index: 50; min-width: 200px; box-shadow: 0 12px 30px rgba(0,0,0,0.5); }
.rde-top .menu button { display: block; width: 100%; text-align: left; background: none; border: 0; color: #fff; padding: 8px 10px; border-radius: 7px; font-size: 14px; cursor: pointer; }
.rde-top .menu button:hover { background: #24252b; } .rde-top .menu button.on { color: #d8f34a; }
.rde-left { background: #16171b; border-right: 1px solid rgba(255,255,255,0.06); padding: 18px 20px; overflow-y: auto; }
.rde-left .tabs { display: flex; gap: 6px; margin-bottom: 18px; }
.rde-left .tabs button { height: 32px; border-radius: 99px; border: 0; background: #24252b; color: #e8e8ec; font-size: 14px; font-weight: 600; padding: 0 12px; cursor: pointer; white-space: nowrap; }
.rde-left .tabs button.on { background: #d8f34a; color: #0e0f12; }
.rde-left .forms { display: flex; gap: 6px; margin-bottom: 22px; }
.rde-left .forms button { height: 32px; border-radius: 99px; border: 0; background: #24252b; color: #e8e8ec; font-size: 13px; font-weight: 600; padding: 0 12px; cursor: pointer; white-space: nowrap; }
.rde-left .forms button.on { background: #3d4219; color: #d8f34a; }
.rde-left .forms select { height: 32px; width: 36px; border-radius: 99px; border: 0; background: #24252b; color: #e8e8ec; font: 600 13px ${INTER}; padding: 0 8px; appearance: none; text-align: center; cursor: pointer; }
.rde-left .forms select.on { background: #3d4219; color: #d8f34a; width: 64px; }
.rde-left .sh { display: flex; justify-content: space-between; align-items: center; font: 500 11px ${MONO}; letter-spacing: 1.8px; color: #8b8c94; margin: 6px 0 10px; }
.rde-left .sh button { background: none; border: 0; color: #d8f34a; font: 600 12px ${INTER}; cursor: pointer; letter-spacing: 0; }
.rde-left .man { display: flex; align-items: center; gap: 12px; height: 31px; cursor: grab; border-radius: 6px; padding: 0 4px; margin: 0 -4px; }
.rde-left .man:hover { background: #22232a; }
.rde-left .man i { width: 26px; height: 26px; border-radius: 50%; border: 2px solid #3b6cf0; box-sizing: border-box; flex: none; }
.rde-left .man i.gk { background: #e8b21a; border-color: #b8860b; }
.rde-left .man .pos { font: 500 11px ${MONO}; color: #8b8c94; width: 20px; }
.rde-left .man .nm { font-size: 15px; font-weight: 500; flex: 1; }
.rde-left .man.out { opacity: 0.35; cursor: not-allowed; } .rde-left .man .o { font: 500 11px ${MONO}; color: #8b8c94; }
.rde-hint { font-size: 12.5px; color: #8b8c94; line-height: 1.45; margin: 16px 0 0; }
.rde-empty { font-size: 13px; color: #8b8c94; line-height: 1.5; }
.rde-left .up { width: 100%; height: 38px; border-radius: 10px; border: 1px dashed rgba(255,255,255,0.25); background: none; color: #fff; font-size: 14px; font-weight: 600; cursor: pointer; margin-bottom: 18px; }
.rde-left .up:hover { border-color: #d8f34a; color: #d8f34a; }
.rde-left .shots .grid, .rde-modal .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.shot { background: #24252b; border: 0; border-radius: 8px; padding: 0; overflow: hidden; cursor: grab; text-align: left; color: #ddd; }
.shot img, .shot > span { display: block; width: 100%; aspect-ratio: 16/9; object-fit: cover; background: #2c2d33; }
.shot em { display: block; font-style: normal; font-size: 11.5px; padding: 6px 8px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rde-left .shapes .grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; }
.rde-left .shapes button { height: 64px; border-radius: 10px; border: 0; background: #24252b; color: #fff; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px; }
.rde-left .shapes button b { font-size: 18px; } .rde-left .shapes button span { font-size: 12px; color: #c9c9cf; }
.rde-left .shapes button:hover { background: #2f3037; }
.rde-canvas { position: relative; overflow: hidden; display: flex; align-items: flex-start; justify-content: center; padding-top: 40px; }
.rde-pagewrap { transform-origin: top center; box-shadow: 0 18px 50px rgba(0,0,0,0.45); }
.rde-pages { position: absolute; left: 50%; bottom: 16px; transform: translateX(-50%); display: flex; gap: 4px; padding: 4px; background: #1a1b20; border: 1px solid #2a2b31; border-radius: 99px; z-index: 5; }
.rde-pages button { display: inline-flex; align-items: center; gap: 8px; border: 0; background: transparent; color: #a9abb3; font: 600 13px Inter, system-ui, sans-serif; padding: 7px 14px 7px 8px; border-radius: 99px; cursor: pointer; white-space: nowrap; }
.rde-pages button b { width: 20px; height: 20px; border-radius: 50%; background: #2a2b31; color: #fff; font-size: 11px; display: inline-flex; align-items: center; justify-content: center; }
.rde-pages button:hover { color: #fff; }
.rde-pages button.on { background: #f4f4f1; color: #111216; }
.rde-pages button.on b { background: #111216; color: #d8f34a; }
.rde-pages ~ .rde-back { bottom: 70px; }
.rde-top .pill.make { background: #2d2e35; border-color: #d8f34a; color: #d8f34a; }
.rde-back { position: absolute; left: 50%; bottom: 18px; transform: translateX(-50%); background: #24252b; color: #fff; border: 0; border-radius: 99px; padding: 8px 16px; font-size: 13px; font-weight: 600; cursor: pointer; }
.rde-tip { position: absolute; left: 50%; bottom: 18px; transform: translateX(-50%); display: flex; align-items: center; gap: 14px; z-index: 40; }
.rde-tip span { background: #d8f34a; color: #0e0f12; font-size: 14px; font-weight: 600; padding: 11px 15px; border-radius: 10px; max-width: 360px; line-height: 1.35; box-shadow: 0 10px 30px rgba(0,0,0,0.4); }
.rde-tip button { white-space: nowrap; background: #24252b; color: #c9c9cf; border: 0; border-radius: 99px; padding: 8px 13px; font-size: 13px; cursor: pointer; }
.rde-right { width: 380px; background: #1b1c20; padding: 28px 24px; overflow-y: auto; border-left: 1px solid rgba(255,255,255,0.05); }
.rde-right .guide { background: #232429; border-radius: 12px; padding: 20px 20px 18px; }
.rde-right .gh { display: flex; justify-content: space-between; align-items: center; font: 500 11px ${MONO}; letter-spacing: 1.8px; color: #d8f34a; }
.rde-right .gh button { background: none; border: 0; color: #8b8c94; font: 500 13px ${INTER}; cursor: pointer; letter-spacing: 0; }
.rde-right .gq { font-size: 16px; font-weight: 700; line-height: 1.4; margin: 14px 0 0; text-wrap: balance; }
.rde-right .gq.dim { color: #9a9ba3; font-weight: 500; font-size: 14px; }
.rde-right blockquote { margin: 14px 0 0; border-left: 3px solid #a50044; padding: 2px 0 2px 13px; color: #c9c9cf; font-size: 14px; line-height: 1.5; }
.rde-right blockquote i { color: #f2f2f4; }
.rde-right .moves { margin-top: 28px; }
.rde-right .moves h5 { font: 500 11px ${MONO}; letter-spacing: 1.8px; color: #8b8c94; margin: 0 0 10px; }
.rde-right .moves p { font-size: 13.5px; color: #c9c9cf; margin: 0 0 7px; line-height: 1.4; } .rde-right .moves b { color: #fff; }
.rde-guidetab { position: fixed; right: 0; top: 50%; transform: translateY(-50%); writing-mode: vertical-rl; background: #24252b; color: #d8f34a; border: 0; border-radius: 8px 0 0 8px; padding: 14px 8px; font: 600 12px ${INTER}; cursor: pointer; letter-spacing: 1px; }
.rde-modal { position: fixed; inset: 0; background: rgba(0,0,0,0.62); display: flex; align-items: center; justify-content: center; z-index: 100; }
.rde-modal .box { width: 460px; max-height: 80vh; overflow-y: auto; background: #16171b; border-radius: 16px; padding: 22px 24px; box-shadow: 0 30px 80px rgba(0,0,0,0.6); border: 1px solid rgba(255,255,255,0.07); }
.rde-modal .bh { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
.rde-modal .bh b { font-size: 18px; } .rde-modal .bh button { background: none; border: 0; color: #9a9ba3; font-size: 14px; cursor: pointer; }
.rde-modal .up { width: 100%; height: 40px; border-radius: 10px; border: 1px dashed rgba(255,255,255,0.25); background: none; color: #fff; font-size: 14px; font-weight: 600; cursor: pointer; margin-bottom: 16px; }
.rde-modal .sh { font: 500 11px ${MONO}; letter-spacing: 1.8px; color: #8b8c94; margin-bottom: 10px; }
.rde-modal .check { list-style: none; padding: 0; margin: 0 0 18px; }
.rde-modal .check li { display: flex; align-items: center; gap: 12px; padding: 11px 0; border-bottom: 1px solid rgba(255,255,255,0.07); font-size: 15px; }
.rde-modal .check i { width: 22px; height: 22px; border-radius: 50%; background: #d8f34a; color: #0e0f12; display: inline-flex; align-items: center; justify-content: center; font-style: normal; font-weight: 800; font-size: 12px; flex: none; }
.rde-modal .check li.no i { background: #ff7a45; color: #fff; }
.rde-modal .check li span { flex: 1; }
.rde-modal .check li button { background: #24252b; color: #fff; border: 0; border-radius: 99px; padding: 5px 12px; font-size: 13px; font-weight: 600; cursor: pointer; }
.rde-modal h5 { font-size: 14px; font-weight: 700; margin: 0 0 10px; }
.rde-modal .fmts { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px; }
.rde-modal .fmts button { height: 34px; border-radius: 99px; border: 0; background: #24252b; color: #fff; font-size: 14px; font-weight: 600; padding: 0 14px; cursor: pointer; }
.rde-modal .fmts button.on { background: #d8f34a; color: #0e0f12; }
.rde-modal .mw { display: flex; align-items: center; gap: 9px; font-size: 14px; color: #c9c9cf; margin-bottom: 18px; cursor: pointer; }
.rde-modal .mw input { accent-color: #d8f34a; width: 16px; height: 16px; }
.rde-modal .go { width: 100%; height: 44px; border-radius: 99px; border: 0; background: #d8f34a; color: #0e0f12; font-size: 16px; font-weight: 700; cursor: pointer; }
.rde-modal .go:disabled { opacity: 0.6; }
.rde-modal .note { font-size: 12.5px; color: #8b8c94; text-align: center; margin: 10px 0 0; }
.rde-modal .err { color: #ff8a80; font-size: 13px; }
.rde-offscreen { position: fixed; left: -100000px; top: 0; pointer-events: none; }
.rde-offscreen .rd-page { margin-bottom: 40px; }
`

export const HOME_CSS = `
.rdh { min-height: 100vh; background: #0e0f12; color: #f2f2f4; font-family: ${INTER}; }
.rdh button { font-family: ${INTER}; }
.rdh-top { display: flex; align-items: center; gap: 14px; height: 90px; padding: 0 56px; max-width: 1420px; margin: 0 auto; box-sizing: border-box; }
.rdh-top .logo { display: flex; align-items: center; gap: 14px; background: none; border: 0; cursor: pointer; color: #fff; padding: 0; }
.rdh-top .logo i { width: 36px; height: 36px; border-radius: 9px; background: #d8f34a; color: #0e0f12; font: 800 15px ${COND}; display: inline-flex; align-items: center; justify-content: center; font-style: normal; }
.rdh-top .logo b { font: 800 28px ${COND}; letter-spacing: 0.2px; }
.rdh-top .grow { flex: 1; }
.rdh-search { position: relative; }
.rdh-search input { width: 292px; height: 42px; border-radius: 99px; border: 1px solid rgba(255,255,255,0.18); background: transparent; color: #fff; padding: 0 18px; font: 400 15px ${INTER}; outline: none; box-sizing: border-box; }
.rdh-search input:focus { border-color: #d8f34a; }
.rdh-search .kbd { position: absolute; right: 14px; top: 12px; font: 500 11px ${MONO}; color: #6b6c74; pointer-events: none; }
.rdh-search .drop { position: absolute; top: 48px; left: 0; right: 0; background: #16171b; border: 1px solid rgba(255,255,255,0.1); border-radius: 14px; padding: 6px; z-index: 60; box-shadow: 0 16px 40px rgba(0,0,0,0.55); width: 380px; }
.rdh-search .drop button.r { display: flex; align-items: center; gap: 12px; width: 100%; background: none; border: 0; color: #fff; padding: 8px; border-radius: 9px; cursor: pointer; text-align: left; }
.rdh-search .drop button.r.on, .rdh-search .drop button.r:hover { background: #24252b; }
.rdh-search .drop .th { width: 40px; height: 50px; border-radius: 4px; overflow: hidden; flex: none; background: #24252b; }
.rdh-search .drop .tx { flex: 1; min-width: 0; } .rdh-search .drop .tx b { display: block; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rdh-search .drop .tx span { font-size: 12px; color: #8b8c94; }
.rdh-search .drop .all { display: block; width: 100%; background: none; border: 0; border-top: 1px solid rgba(255,255,255,0.08); color: #d8f34a; font-size: 13px; font-weight: 600; padding: 10px 8px 6px; text-align: left; cursor: pointer; margin-top: 4px; }
.rdh-search .drop .none { font-size: 13px; color: #8b8c94; padding: 10px; }
.rdh-lib { height: 42px; border-radius: 99px; border: 1px solid rgba(255,255,255,0.18); background: transparent; color: #fff; font: 600 15px ${INTER}; padding: 0 16px; cursor: pointer; }
.rdh-subrow { display: flex; align-items: baseline; justify-content: space-between; gap: 24px; }
.rdh-alltpl { background: none; border: 0; color: #d8f34a; font: 600 15px ${INTER}; cursor: pointer; padding: 0; white-space: nowrap; }
.rdh-alltpl:hover { text-decoration: underline; text-underline-offset: 3px; }
.rdh-lib span { color: #8b8c94; font-weight: 500; margin-left: 6px; }
.rdh-av { width: 40px; height: 40px; border-radius: 50%; background: #a50044; color: #fff; font: 800 14px ${INTER}; display: inline-flex; align-items: center; justify-content: center; border: 0; cursor: pointer; }
.rdh-wrap { max-width: 1420px; margin: 0 auto; padding: 0 44px 0 64px; box-sizing: border-box; }
.rdh-date { font: 500 13px ${MONO}; letter-spacing: 2.6px; color: #9a9ba3; margin-top: 8px; }
.rdh-hi { font: 800 56px/1 ${COND}; letter-spacing: 0.3px; margin: 6px 0 0; text-transform: uppercase; }
.rdh-sub { font-size: 18px; color: #b6b7bd; margin: 12px 0 0; }
.rdh-grid { display: grid; grid-template-columns: 1fr 436px; gap: 40px; margin-top: 22px; }
.rdh-spot { position: relative; height: 450px; border-radius: 22px; background: radial-gradient(120% 140% at 60% 0%, #2a2b30 0%, #1a1b1f 55%, #151619 100%); overflow: hidden; }
.rdh-spot .txt { position: absolute; left: 40px; top: 44px; width: 320px; }
.rdh-spot .k { font: 500 13px ${MONO}; letter-spacing: 2.6px; color: #d8f34a; }
.rdh-spot h2 { font: 800 44px/0.95 ${COND}; margin: 18px 0 0; text-wrap: balance; }
.rdh-spot .meta { font-size: 15px; color: #9a9ba3; margin-top: 18px; }
.rdh-spot .acts { display: flex; gap: 10px; margin-top: 26px; }
.rdh-btn { height: 46px; border-radius: 99px; border: 0; background: #d8f34a; color: #0e0f12; font: 700 16px ${INTER}; padding: 0 22px; cursor: pointer; }
.rdh-btn.ghost { background: transparent; color: #fff; border: 1px solid rgba(255,255,255,0.25); font-weight: 600; }
.rdh-spot .dots { position: absolute; left: 40px; bottom: 70px; display: flex; gap: 6px; }
.rdh-spot .dots button { width: 8px; height: 8px; border-radius: 99px; border: 0; background: #6b6c74; cursor: pointer; padding: 0; }
.rdh-spot .dots button.on { width: 22px; background: #d8f34a; }
.rdh-spot .arr { position: absolute; top: 200px; width: 40px; height: 40px; border-radius: 50%; border: 0; background: #2a2b31; color: #fff; font-size: 18px; cursor: pointer; z-index: 3; }
.rdh-spot .arr:hover { background: #3a3b42; }
.rdh-spot .stage { position: absolute; left: 420px; right: 60px; top: 34px; bottom: 34px; display: flex; align-items: center; justify-content: center; }
.rdh-spot .stage > div { box-shadow: 0 24px 50px rgba(0,0,0,0.5); border-radius: 3px; overflow: hidden; cursor: pointer; }
.rdh-l5h { display: flex; justify-content: space-between; align-items: baseline; margin: 34px 0 14px; }
.rdh-l5h span { font: 500 13px ${MONO}; letter-spacing: 2.6px; color: #9a9ba3; }
.rdh-l5h button { background: none; border: 0; color: #fff; font: 600 15px ${INTER}; cursor: pointer; }
.rdh-l5 { display: grid; grid-template-columns: repeat(5, 1fr); gap: 16px; }
.rdh-card { background: #1a1b1f; border: 2px solid transparent; border-radius: 10px; overflow: hidden; cursor: pointer; padding: 0; text-align: left; color: #fff; }
.rdh-card.on { border-color: #d8f34a; box-shadow: 0 0 0 2px #0e0f12, 0 0 0 4px #d8f34a; }
.rdh-card .st { display: flex; justify-content: space-between; align-items: center; height: 32px; padding: 0 10px; font: 800 16px ${COND}; letter-spacing: 0.4px; text-transform: uppercase; white-space: nowrap; overflow: hidden; }
.rdh-card .st span { overflow: hidden; text-overflow: ellipsis; }
.rdh-card .ty { font: 500 11px ${MONO}; letter-spacing: 1.4px; color: #d8f34a; padding: 12px 10px 0; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rdh-card .ago { font-size: 13px; color: #9a9ba3; padding: 4px 10px 12px; }
.rdh-start { font: 500 13px ${MONO}; letter-spacing: 2.6px; color: #9a9ba3; margin: 0 0 14px; display: flex; justify-content: space-between; align-items: baseline; }
.rdh-start .rdh-alltpl { font: 600 14px ${INTER}; letter-spacing: 0; }
.rdh-doors { display: flex; flex-direction: column; gap: 12px; }
.rdh-door { position: relative; box-sizing: border-box; height: 206px; border-radius: 18px; overflow: hidden; cursor: pointer; border: 0; text-align: left; padding: 22px 26px; color: #fff; }
.rdh-door h3 { font: 800 50px/1 ${COND}; margin: 0; letter-spacing: 0.4px; }
.rdh-door b { display: block; font-size: 19px; margin-top: 14px; font-weight: 700; }
.rdh-door span.c { display: block; font-size: 15px; margin-top: 6px; opacity: 0.78; }
.rdh-door .go { position: absolute; left: 26px; bottom: 22px; width: 38px; height: 38px; border-radius: 50%; background: rgba(255,255,255,0.22); display: inline-flex; align-items: center; justify-content: center; font-size: 16px; }
.rdh-door.idea { color: #0e0f12; } .rdh-door.idea .go { background: rgba(0,0,0,0.14); }
.rdh-door .th { position: absolute; right: -16px; top: 34px; width: 206px; height: 200px; }
.rdh-door .th > div { position: absolute; box-shadow: 0 10px 24px rgba(0,0,0,0.35); border-radius: 2px; overflow: hidden; }
.rdh-door:hover .th > div:first-child { transform: rotate(-3deg) translateY(-6px); }
.rdh-door .th > div { transition: transform .25s ease; }
.rdh-doors3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-top: 36px; }
.rdh-door.big { height: 470px; padding: 30px 30px; }
.rdh-door.big h3 { font-size: 64px; } .rdh-door.big b { font-size: 21px; margin-top: 22px; } .rdh-door.big span.c { font-size: 15px; }
.rdh-door.big .ex { position: absolute; left: 30px; top: 170px; font: 500 12px ${MONO}; letter-spacing: 2.4px; background: #0e0f12; color: #d8f34a; padding: 5px 8px; border-radius: 3px; }
.rdh-door.big .th { right: 8px; top: 168px; width: 228px; height: 290px; }
.rdh-door.big .go2 { position: absolute; left: 30px; bottom: 28px; z-index: 3; }
.rdh-or { display: flex; align-items: center; gap: 10px; margin-top: 32px; }
.rdh-or > span { font: 500 13px ${MONO}; letter-spacing: 2.6px; color: #9a9ba3; margin-right: 6px; }
.rdh-chip { height: 40px; border-radius: 99px; border: 1px solid rgba(255,255,255,0.2); background: transparent; color: #fff; font: 600 15px ${INTER}; padding: 0 16px; cursor: pointer; }
.rdh-chip:hover { border-color: #d8f34a; }
.rdh-how { margin-left: auto; display: flex; align-items: center; gap: 10px; height: 40px; border-radius: 99px; border: 0; background: #1d1e23; color: #fff; font: 600 15px ${INTER}; padding: 0 16px 0 6px; cursor: pointer; }
.rdh-how i { width: 28px; height: 28px; border-radius: 50%; background: #d8f34a; color: #0e0f12; display: inline-flex; align-items: center; justify-content: center; font-style: normal; font-size: 11px; }
.rdh-blank { background: none; border: 0; color: #9a9ba3; font: 600 14px ${INTER}; cursor: pointer; margin-top: 12px; padding: 0; }
.rdh-blank:hover { color: #fff; }
.sd-back { display: inline-flex; align-items: center; gap: 6px; border: none; background: none; color: #a5a9b1; font: 500 16px ${INTER}; cursor: pointer; padding: 6px 0; } .sd-back:hover { color: #fff; }
.rdh-toast { position: fixed; left: 50%; bottom: 28px; transform: translateX(-50%); background: #24252b; color: #fff; font-size: 14px; font-weight: 600; padding: 11px 18px; border-radius: 99px; box-shadow: 0 12px 30px rgba(0,0,0,0.45); z-index: 120; }
.rdh-err { color: #ff8a80; font-size: 14px; margin-top: 12px; } .rdh-err button { background: none; border: 0; color: #d8f34a; font-weight: 600; cursor: pointer; }
.rdh-video { aspect-ratio: 16/9; border-radius: 12px; background: #0e0f12; border: 1px dashed rgba(255,255,255,0.18); display: flex; align-items: center; justify-content: center; color: #9a9ba3; font-size: 14px; text-align: center; padding: 20px; }
.rdh-door .th.soon, .rdp .tile .soon { display: flex; align-items: center; justify-content: center; color: inherit; opacity: 0.7; font-size: 13px; font-weight: 600; text-align: center; }
.rdh-door .th.soon { border: 1.5px dashed currentColor; border-radius: 10px; width: 132px; height: 112px; right: 24px; top: 70px; padding: 10px; box-sizing: border-box; }
.rdh-door.big .th.soon { width: 210px; height: 230px; top: 196px; right: 30px; }
.rdp .tile:disabled { cursor: default; opacity: 0.7; } .rdp .tile:disabled:hover { border-color: transparent; }
.rdh-loading { height: 100vh; }
/* Pick */
.rdp { max-width: 1180px; margin: 0 auto; padding: 10px 44px 60px 64px; box-sizing: border-box; }
.rdp .door { display: inline-block; font: 800 46px/1 ${COND}; margin: 18px 0 0; }
.rdp .q { font-size: 24px; font-weight: 700; margin: 14px 0 0; }
.rdp .cols { display: grid; grid-template-columns: 440px 1fr; gap: 48px; margin-top: 26px; }
.rdp input.find { width: 100%; height: 50px; border-radius: 99px; border: 1px solid rgba(255,255,255,0.25); background: transparent; color: #fff; padding: 0 20px; font: 400 17px ${INTER}; outline: none; box-sizing: border-box; }
.rdp input.find:focus { border-color: #d8f34a; }
.rdp .fx { margin-top: 12px; display: flex; flex-direction: column; gap: 8px; }
.rdp .fx button { display: flex; align-items: center; justify-content: space-between; background: #1d1e23; border: 2px solid transparent; border-radius: 12px; padding: 12px 16px; color: #fff; cursor: pointer; text-align: left; }
.rdp .fx button.on { border-color: #d8f34a; background: #23251c; }
.rdp .fx b { display: block; font-size: 16px; } .rdp .fx span { font-size: 13px; color: #9a9ba3; } .rdp .fx em { font: 500 11px ${MONO}; letter-spacing: 1.6px; color: #9a9ba3; font-style: normal; }
.rdp .fx em.next { color: #d8f34a; }
.rdp .src { font-size: 12.5px; color: #8b8c94; margin-top: 10px; }
.rdp .then { font-size: 16px; font-weight: 700; margin: 0 0 12px; }
.rdp .tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 14px; }
.rdp .tile { background: #1a1b1f; border: 2px solid transparent; border-radius: 12px; padding: 12px; cursor: pointer; color: #fff; text-align: left; display: flex; flex-direction: column; gap: 10px; }
.rdp .tile.own .pv { border: 2px dashed rgba(255,255,255,0.22); background: transparent; box-sizing: border-box; } .rdp .tile.own .plus { font: 300 64px/1 ${INTER}; color: #d8f34a; }
.rdp .tile:hover, .rdp .tile.on { border-color: #d8f34a; }
.rdp .tile .pv { height: 200px; display: flex; align-items: center; justify-content: center; overflow: hidden; border-radius: 4px; background: #121316; }
.rdp .tile .nm { display: flex; justify-content: space-between; align-items: baseline; font-size: 15px; font-weight: 700; }
.rdp .tile .nm span { font: 500 11px ${MONO}; color: #d8f34a; font-weight: 500; }
.rdp .tile .own { height: 200px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; border: 1.5px dashed rgba(255,255,255,0.22); border-radius: 4px; color: #9a9ba3; font-size: 14px; }
.rdp .tile .own b { font-size: 30px; color: #d8f34a; }
.rdp .row2 { display: flex; gap: 10px; margin-top: 12px; flex-wrap: wrap; }
.rdp .intent { display: flex; flex-direction: column; gap: 8px; margin-top: 4px; }
.rdp .intent button { background: #1d1e23; border: 2px solid transparent; border-radius: 12px; padding: 14px 16px; color: #fff; cursor: pointer; text-align: left; font-size: 16px; font-weight: 600; display: flex; justify-content: space-between; }
.rdp .intent button span { font: 500 12px ${MONO}; color: #9a9ba3; }
.rdp .intent button.on { border-color: #d8f34a; }
.rdp .pform { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 12px; }
.rdp .pform input { height: 42px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.18); background: transparent; color: #fff; padding: 0 12px; font: 400 15px ${INTER}; outline: none; }
.rdp .pform input:focus { border-color: #d8f34a; }
.rdp .go { margin-top: 18px; }
`
