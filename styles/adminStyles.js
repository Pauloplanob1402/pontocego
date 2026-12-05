// CSS do painel (/admin). Fica aqui, e não em _app.js, para NÃO pesar nas páginas públicas.
// AdminLayout injeta este texto numa tag <style>. Edite o CSS normalmente, dentro do String.raw.
// (não use crases nem ${ ... } dentro do CSS)
export const adminCss = String.raw`/* PAINEL ADMIN — usa as cores do site (globals.css). Todas as classes começam com adm-/admin- para não colidir com o site público. */
.admin-shell{display:grid;grid-template-columns:230px 1fr;min-height:100vh;background:var(--paper);font-family:var(--sans)}
.admin-sidebar{background:var(--ink);color:#fff;padding:22px 16px;display:flex;flex-direction:column;gap:18px;position:sticky;top:0;height:100vh}
.adm-brand{font:900 24px var(--serif);color:#fff;letter-spacing:.01em}
.adm-brand small{display:block;font:600 10px var(--sans);letter-spacing:.16em;text-transform:uppercase;color:#bdb7a6;margin-top:2px}
.admin-sidebar nav{display:flex;flex-direction:column;gap:2px;flex:1}
.admin-sidebar nav a{color:#e9e4d6;text-decoration:none;padding:9px 12px;border-radius:3px;font-size:.93rem}
.admin-sidebar nav a:hover{background:#2a2a28}
.admin-sidebar nav a.active{background:var(--terra);color:#fff;font-weight:600}
.admin-sidebar-foot{border-top:1px solid #3a3a37;padding-top:14px;display:flex;flex-direction:column;gap:10px}
.admin-user{font-size:.82rem;color:#bdb7a6;word-break:break-all}
.admin-main{padding:26px 32px 60px;min-width:0}
.admin-topbar{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-bottom:22px;flex-wrap:wrap}
.admin-title{font:700 1.7rem var(--serif);margin:0}
.admin-btn{display:inline-block;background:var(--terra);color:#fff;border:1px solid var(--terra);padding:9px 16px;border-radius:2px;font:600 .88rem var(--sans);cursor:pointer;text-decoration:none;line-height:1.3}
.admin-btn:hover{background:var(--terra-dk)}
.admin-btn:disabled{opacity:.55;cursor:not-allowed}
.admin-btn.secondary{background:transparent;color:var(--ink);border-color:var(--ink-2)}
.admin-btn.secondary:hover{background:var(--paper-2)}
.admin-sidebar .admin-btn.secondary{color:#fff;border-color:#6a675e}
.admin-sidebar .admin-btn.secondary:hover{background:#2a2a28}
.admin-btn.danger{background:transparent;color:#9b1c1c;border-color:#9b1c1c}
.admin-btn.danger:hover{background:#fbeaea}
.admin-btn.sm{padding:5px 10px;font-size:.8rem}
.admin-alert{background:var(--paper-2);border:1px solid var(--rule);border-left:4px solid var(--navy);padding:11px 14px;margin:0 0 16px;font-size:.92rem}
.admin-alert.error{border-left-color:#9b1c1c;background:#fbeaea}
.admin-alert.ok{border-left-color:#2f6b3a;background:#eaf5ec}
.admin-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:14px;margin-bottom:26px}
.admin-stat{background:#fff;border:1px solid var(--rule);padding:16px 18px}
.admin-stat b{display:block;font:700 2rem var(--serif);color:var(--navy)}
.admin-stat span{font-size:.82rem;color:var(--ink-2)}
.admin-panel{background:#fff;border:1px solid var(--rule);padding:20px 22px;margin-bottom:22px}
.admin-panel h2{font:700 1.15rem var(--serif);margin:0 0 12px;border:0;padding:0}
.admin-toolbar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:14px}
.admin-toolbar input,.admin-toolbar select{padding:8px 10px;border:1px solid var(--rule);background:#fff;font:inherit;font-size:.9rem;border-radius:2px}
.admin-table-wrap{background:#fff;border:1px solid var(--rule);overflow-x:auto}
.admin-table{width:100%;border-collapse:collapse;font-size:.9rem}
.admin-table th{text-align:left;font:700 .72rem var(--sans);letter-spacing:.1em;text-transform:uppercase;color:var(--ink-2);padding:11px 12px;border-bottom:2px solid var(--ink);white-space:nowrap}
.admin-table td{padding:10px 12px;border-bottom:1px solid var(--rule);vertical-align:top}
.admin-table td.strong{font-weight:600}
.admin-table tr:last-child td{border-bottom:0}
.adm-actions{display:flex;gap:6px;flex-wrap:wrap}
.adm-badge{display:inline-block;padding:2px 8px;border-radius:99px;font:600 .72rem var(--sans);background:var(--paper-2);color:var(--ink-2);border:1px solid var(--rule);white-space:nowrap}
.adm-badge.ok{background:#eaf5ec;color:#2f6b3a;border-color:#bfdcc4}
.adm-badge.warn{background:#fff4e0;color:#8a5a00;border-color:#f0d9a8}
.adm-badge.bad{background:#fbeaea;color:#9b1c1c;border-color:#efc4c4}
.adm-badge.blue{background:#e8eef7;color:var(--navy);border-color:#c5d2e6}
.form-field{margin-bottom:14px}
.form-field label,.adm-label{display:block;font:600 .82rem var(--sans);margin-bottom:5px;color:var(--ink)}
.form-field input,.form-field textarea,.form-field select,.adm-in{width:100%;padding:9px 11px;border:1px solid #bdb7a6;background:#fff;font:inherit;font-size:.95rem;border-radius:2px;color:var(--ink)}
.form-field textarea{min-height:90px;resize:vertical;line-height:1.5}
.form-field .hint{font-size:.78rem;color:var(--ink-2);margin-top:4px}
.adm-grid2{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.adm-grid3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px}
.login-box{max-width:400px;margin:9vh auto;background:#fff;border:1px solid var(--rule);padding:30px 28px}
.login-box .adm-brand{color:var(--ink);margin-bottom:22px}
.login-box h1{font:700 1.3rem var(--serif);margin:0 0 18px}
.login-box a{color:var(--terra)}
/* Editor */
.adm-editor{display:grid;grid-template-columns:minmax(0,1fr) 290px;gap:22px;align-items:start}
.adm-side{position:sticky;top:16px;display:flex;flex-direction:column;gap:14px}
.adm-sec{background:#fff;border:1px solid var(--rule);border-top:3px solid var(--navy);padding:18px 20px;margin-bottom:18px}
.adm-sec>h2{font:700 1.1rem var(--serif);margin:0 0 4px;border:0;padding:0}
.adm-sec>.sub{font-size:.82rem;color:var(--ink-2);margin:0 0 14px}
.adm-block{display:grid;grid-template-columns:130px 1fr auto;gap:8px;align-items:start;margin-bottom:10px}
.adm-block select{padding:8px;border:1px solid #bdb7a6;background:#fff;font:inherit;font-size:.85rem}
.adm-block textarea{width:100%;min-height:80px;padding:9px 11px;border:1px solid #bdb7a6;font:inherit;font-size:.95rem;line-height:1.5;resize:vertical}
.adm-block .adm-actions{flex-direction:column}
.adm-note{border:1px dashed #bdb7a6;padding:12px 14px;margin-bottom:12px;background:var(--paper)}
.adm-chk{display:flex;flex-wrap:wrap;gap:6px 14px}
.adm-chk label{display:flex;gap:6px;align-items:center;font-size:.88rem;font-weight:400;margin:0}
.adm-chk input{width:auto}
.adm-modal{position:fixed;inset:0;background:rgba(20,20,19,.6);z-index:50;display:flex;align-items:center;justify-content:center;padding:20px}
.adm-modal>div{background:#fff;width:min(680px,100%);height:min(88vh,900px);display:flex;flex-direction:column}
.adm-modal header{display:flex;justify-content:space-between;align-items:center;padding:10px 14px;border-bottom:1px solid var(--rule)}
.adm-modal iframe{flex:1;border:0;width:100%}
@media (max-width:900px){
  .admin-shell{grid-template-columns:1fr}
  .admin-sidebar{position:static;height:auto;flex-direction:row;flex-wrap:wrap;align-items:center}
  .admin-sidebar nav{flex-direction:row;flex-wrap:wrap;flex:1 1 100%;order:3}
  .admin-sidebar-foot{border:0;padding:0;flex-direction:row;align-items:center;margin-left:auto}
  .admin-main{padding:18px 14px 50px}
  .adm-editor{grid-template-columns:1fr}.adm-side{position:static}
  .adm-grid2,.adm-grid3{grid-template-columns:1fr}
  .adm-block{grid-template-columns:1fr}
  /* tabelas viram cartões no celular */
  .admin-table thead{display:none}
  .admin-table tr{display:block;border-bottom:2px solid var(--rule);padding:6px 0}
  .admin-table td{display:flex;justify-content:space-between;gap:12px;border:0;padding:5px 12px}
  .admin-table td::before{content:attr(data-label);font:700 .7rem var(--sans);letter-spacing:.08em;text-transform:uppercase;color:var(--ink-2);flex:0 0 38%}
}

/* Colar edição inteira */
.adm-paste{background:#fff;border:1px solid var(--rule);border-top:3px solid var(--navy);padding:14px 20px;margin-bottom:18px}
.adm-paste>summary{font:700 1.1rem var(--serif);cursor:pointer}
.adm-paste>.sub{font-size:.85rem;color:var(--ink-2);margin:10px 0 12px}
.adm-paste-box{width:100%;min-height:260px;font:.9rem/1.5 ui-monospace,Menlo,Consolas,monospace;padding:12px;border:1px solid var(--rule);background:var(--paper);margin-bottom:12px;resize:vertical;box-sizing:border-box}
.adm-summary dl{display:grid;grid-template-columns:140px 1fr;gap:8px 14px;margin:0;font-size:.9rem}
.adm-summary dt{font-weight:700}
.adm-summary dd{margin:0;color:var(--ink-2);overflow-wrap:anywhere}
.adm-summary em{color:#a33}

/* Editor livre */
.lv-toolbar{display:flex;flex-wrap:wrap;gap:6px;padding:10px;border:1px solid var(--rule);border-bottom:0;background:var(--paper-2);position:sticky;top:0;z-index:5}
.lv-toolbar button{font:600 .8rem var(--sans);background:#fff;border:1px solid var(--rule);padding:6px 10px;cursor:pointer;border-radius:2px}
.lv-toolbar button:hover{border-color:var(--ink)}
.lv-editor{min-height:420px;padding:22px 24px;border:1px solid var(--rule);background:#fff;font:18px/1.75 Georgia,serif;margin-bottom:18px;outline:none}
.lv-editor:focus{border-color:var(--ink)}
.lv-editor:empty:before{content:attr(data-placeholder);color:#9a968a;pointer-events:none}
.lv-editor p{margin:0 0 1.2em}
.lv-editor h2{font:700 1.7rem/1.2 Georgia,serif;margin:1.6em 0 .5em;padding-top:.5em;border-top:3px solid var(--ink)}
.lv-editor h3{font:700 1.25rem/1.25 Georgia,serif;color:#B84A27;margin:1.4em 0 .4em}
.lv-editor blockquote{margin:1.6em 0;padding:.8em 0;border-top:2px solid var(--ink);border-bottom:2px solid var(--ink);text-align:center;font-style:italic;font-weight:700;font-size:1.35rem}
.lv-editor blockquote p{margin:0}
.lv-editor .box{background:var(--paper-2);border-left:6px solid #B84A27;padding:.8em 1.1em;margin:1.4em 0;font:16px/1.6 Helvetica,Arial,sans-serif}
.lv-editor a{color:#B84A27}
.lv-editor hr{border:0;text-align:center;margin:1.6em 0}
.lv-editor hr::before{content:"• • •";color:#B84A27;letter-spacing:.5em}
`;
