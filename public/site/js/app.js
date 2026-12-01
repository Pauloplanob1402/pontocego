/* PONTO CEGO — APP: rota por "#", eventos e formulário. Não tem conteúdo; só liga dados (data.js) a componentes (components.js). */
(function () {
  var D = window.PONTO_CEGO, UI = window.PC_UI, $ = function (s) { return document.querySelector(s); };
  var app = $("#app"), tt;

  function route() {
    var h = location.hash.replace("#", "") || "hoje", m;
    if (h === "hoje") return { k: "hoje" };
    if ((m = /^edicao-(\d+)$/.exec(h))) return { k: "edicao", id: m[1] };
    if ((m = /^tema-([a-z]+)$/.exec(h))) return { k: "tema", id: m[1] };
    return { k: ["arquivo", "sobre", "assinar"].indexOf(h) > -1 ? h : "hoje" };
  }
  function view(r) {
    var latest = UI.published()[0], ed;
    if (r.k === "hoje") ed = latest; else if (r.k === "edicao") { ed = UI.find(r.id); if (!ed || ed.status !== "publicada") ed = latest; }
    if (ed) return { html: UI.edition(ed), ed: ed, title: ed.angulo.titulo };
    if (r.k === "arquivo") return { html: UI.archive(), title: "Arquivo" };
    if (r.k === "tema") return { html: UI.archive(r.id), title: UI.tema(r.id) };
    if (r.k === "assinar") return { html: UI.subscribePage(), title: "Assinar" };
    return { html: UI.about(), title: "Sobre" };
  }
  function render(focus) {
    var r = route(), v = view(r), latest = UI.published()[0], edId = (v.ed || latest).id;
    $("#masthead").innerHTML = UI.masthead(r.k === "edicao" ? "hoje" : r.k, edId);
    app.innerHTML = '<div class="view">' + v.html + "</div>";
    $("#footer").innerHTML = UI.footer();
    document.title = v.title + " · " + D.site.nome;
    if (focus) { window.scrollTo(0, 0); var h = app.querySelector("h1"); if (h) h.focus({ preventScroll: true }); }
  }
  function permalink(b) { var s = b.closest("[data-ed]"); return D.site.url + "/#" + (s ? "edicao-" + s.dataset.ed : "hoje"); }
  function toast(t) { var el = $("#toast"); el.textContent = t; el.hidden = false; clearTimeout(tt); tt = setTimeout(function () { el.hidden = true; }, 2600); }
  function copy(text, msg) {
    var done = function () { toast(msg || "Copiado."); };
    try { navigator.clipboard.writeText(text).then(done, fallback); } catch (e) { fallback(); }
    function fallback() { var ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); done(); } catch (e) { toast("Selecione o texto e copie."); } ta.remove(); }
  }

  window.addEventListener("hashchange", function () { UI.state.menu = false; render(true); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && UI.state.menu) { UI.state.menu = false; render(false); } });
  document.addEventListener("click", function (e) {
    if (UI.state.menu && !e.target.closest(".dd")) { UI.state.menu = false; render(false); }
    var b = e.target.closest("[data-act]"); if (!b) return; var a = b.dataset.act;
    if (a === "menu") { UI.state.menu = !UI.state.menu; render(false); }
    else if (a === "open") { location.hash = "edicao-" + b.dataset.id; }
    else if (a === "copy") { copy("“" + b.dataset.text + "” — " + D.site.nome + " · " + D.site.dominio, "Trecho copiado."); }
    else if (a === "link") { copy(permalink(b), "Link copiado."); }
    else if (a === "wa") { window.open("https://wa.me/?text=" + encodeURIComponent("“" + b.dataset.text + "” — " + D.site.nome + " · " + permalink(b)), "_blank", "noopener"); }
  });
  document.addEventListener("submit", function (e) {
    var f = e.target; if (f.dataset.form !== "subscribe") return; e.preventDefault();
    var email = f.elements.email.value.trim(), err = f.querySelector(".err");
    if (!/^\S+@\S+\.\S+$/.test(email)) { err.textContent = "Confira o e-mail. Ele precisa ter um @ e um ponto."; err.hidden = false; f.elements.email.focus(); return; }
    var finish = function () { UI.state.subscribed = true; UI.state.email = email; render(false); toast("Você está na lista."); };
    var live = /^https?:$/.test(location.protocol) && D.site.subscribeEndpoint;   // abrindo o arquivo direto no computador: só simula
    if (!live) return finish();
    fetch(D.site.subscribeEndpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: email, website: f.elements.website ? f.elements.website.value : "" }) })
      .then(function (r) { if (!r.ok) throw 0; finish(); })
      .catch(function () { err.textContent = "Não foi possível agora. Tente de novo em instantes."; err.hidden = false; });
  });
  render(false);
  // Edições realmente enviadas (do painel): entram no arquivo assim que carregam.
  if (/^https?:$/.test(location.protocol)) {
    fetch("/api/editions").then(function (r) { return r.ok ? r.json() : { editions: [] }; }).then(function (j) {
      UI.db = j.editions || [];
      if (UI.db.length && route().k === "arquivo") render(false);
    }).catch(function () {});
  }
})();
