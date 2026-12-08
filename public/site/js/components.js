/* PONTO CEGO — COMPONENTES
   Cada componente é uma função que recebe dados e devolve HTML (texto). Nenhum acessa o endereço ou o DOM:
   quem decide o que mostrar é o app.js. Dados vêm de data.js. */
(function () {
  var D = window.PONTO_CEGO, UI = (window.PC_UI = { state: { subscribed: false, email: "", menu: false } }), n = 0;
  var esc = function (t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); };
  var dt = function (iso, o) { return new Date(iso + "T12:00:00").toLocaleDateString("pt-BR", o); };
  UI.esc = esc;
  UI.longDate = function (iso) { return dt(iso, { weekday: "long", day: "numeric", month: "long", year: "numeric" }); };
  UI.shortDate = function (iso) { return dt(iso, { day: "numeric", month: "short" }).replace(".", ""); };
  UI.tema = function (id) { return (D.temas.filter(function (t) { return t.id === id; })[0] || {}).nome || id; };
  UI.published = function () { return D.editions.filter(function (e) { return e.status === "publicada"; }).sort(function (a, b) { return a.id < b.id ? 1 : -1; }); };
  UI.find = function (id) { return D.editions.filter(function (e) { return e.id === id; })[0]; };

  /* ---------- masthead ---------- */
  UI.masthead = function (cur, edId) {
    var a = function (h, t, k) { return '<a href="#' + h + '"' + (cur === k ? ' aria-current="page"' : "") + ">" + t + "</a>"; };
    var temas = '<div class="dd"><button data-act="menu" aria-expanded="' + UI.state.menu + '" aria-haspopup="true"' + (cur === "tema" ? ' aria-current="page"' : "") + ">Temas ▾</button>" +
      (UI.state.menu ? '<div class="menu">' + D.temas.map(function (t) { return '<a href="#tema-' + t.id + '">' + t.nome + "</a>"; }).join("") + "</div>" : "") + "</div>";
    return '<div class="wrap"><div class="topbar"><span>' + esc(new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })) + '</span><span class="mid">Edição nº ' + esc(edId) + '</span><a class="btn sm" href="#assinar">Assinar</a></div>' +
      '<header class="brand"><a class="logo" href="#hoje" aria-label="' + esc(D.site.nome) + ', edição de hoje">' + esc(D.site.nome) + '</a><p class="tagline">' + esc(D.site.tagline) + "</p></header>" +
      '<nav class="nav" aria-label="Principal">' + a("hoje", "Edição de hoje", "hoje") + a("arquivo", "Arquivo", "arquivo") + temas + a("sobre", "Sobre", "sobre") + "</nav></div>";
  };

  /* ---------- assinatura ---------- */
  UI.subscribe = function (variant) {
    var s = UI.state, id = "em" + (++n);
    if (s.subscribed) return '<section class="subbox ok ' + variant + '" aria-live="polite"><span class="kicker">Tudo certo</span><h2>Você está na lista</h2><p class="lead">' + (D.site.duploOptin ? "Enviamos um e-mail de confirmação para " + esc(s.email) + ". Abra e clique no link para ativar a assinatura." : "Confirmamos " + esc(s.email) + ". A próxima edição chega amanhã de manhã.") + "</p></section>";
    return '<section class="subbox ' + variant + '" aria-labelledby="' + id + 'h"><span class="kicker">Newsletter diária</span><h2 id="' + id + 'h">Receba o Ponto Cego todas as manhãs</h2><p class="lead">O detalhe psicológico por trás do que está nas notícias, num e-mail que você lê em cinco minutos.</p>' +
      '<form class="subform" data-form="subscribe" novalidate><label class="sr" for="' + id + '">Seu e-mail</label><input id="' + id + '" name="email" type="email" inputmode="email" autocomplete="email" placeholder="voce@exemplo.com" required><input class="hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><button class="btn" type="submit">Quero receber</button><p class="err" role="alert" hidden></p></form>' +
      '<ul class="promise">' + D.site.promessa.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + '</ul><p class="dom">Enviado por ' + esc(D.site.emailEdicao) + ". Adicione o endereço aos seus contatos para a edição não cair no spam.</p></section>";
  };

  /* ---------- seções da edição ---------- */
  UI.editionHead = function (e) {
    return '<div class="edhead"><span><b>Edição nº ' + esc(e.id) + "</b></span><span>" + esc(UI.longDate(e.date)) + "</span><span>" + e.readMin + " min de leitura</span>" + (e.piloto ? '<span class="pilot">Edição piloto · conteúdo ilustrativo</span>' : "") + "</div>";
  };
  UI.espelho = function (e) {
    return '<section class="espelho" aria-label="Espelho do Dia"><span class="kicker">Espelho do Dia</span><p>' + esc(e.espelho.texto) + '</p><p class="sub">' + esc(e.espelho.sub) + "</p></section>";
  };
  UI.angulo = function (e) {
    var a = e.angulo, body = a.corpo.map(function (b) {
      if (b.t === "h") return "<h3>" + esc(b.x) + "</h3>";
      if (b.t === "quote") return '<blockquote class="pull"><p>“' + esc(b.x) + '”</p><div class="acts"><button class="link" data-act="copy" data-text="' + esc(b.x) + '">Copiar trecho</button><button class="link" data-act="wa" data-text="' + esc(b.x) + '">Enviar no WhatsApp</button></div></blockquote>';
      return "<p>" + esc(b.x) + "</p>";
    }).join("");
    return '<article class="story" data-ed="' + esc(e.id) + '"><span class="kicker">O Ponto Cego · ' + esc(a.tag) + "</span><h1 tabindex=\"-1\">" + esc(a.titulo) + '</h1><p class="dek">' + esc(a.dek) + '</p><div class="byline">Por ' + esc(a.autor) + " · " + e.readMin + ' min</div><div class="body">' + body + "</div>" +
      '<div class="key"><span class="pb-label">A ideia-chave</span><p class="q">' + esc(a.ideiaChave) + '</p><div class="acts"><button class="ghost" data-act="copy" data-text="' + esc(a.ideiaChave) + '">Copiar a ideia</button><button class="ghost" data-act="wa" data-text="' + esc(a.ideiaChave) + '">Enviar no WhatsApp</button><button class="link" data-act="link">Copiar link da edição</button></div><p class="dom">Ponto Cego · ' + esc(D.site.dominio) + '</p></div>' +
      '<div class="take"><span class="kicker">Para aplicar agora</span><p>' + esc(a.paraLevar) + '</p></div><details class="src"><summary>Fontes e contexto</summary><ul>' + a.fontes.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + "</ul></details></article>";
  };
  UI.radar = function (e) {
    return '<section class="radar" aria-label="No Radar"><span class="kicker">No Radar</span><h2>Três notas, três pontos cegos</h2>' + e.radar.map(function (r) {
      return '<div class="note"><span class="tag">' + esc(r.tag) + "</span><h3>" + esc(r.titulo) + "</h3><p>" + esc(r.texto) + '</p>' + (r.pontoCego ? '<p class="pb"><span class="pb-label">Ponto cego</span><br>' + esc(r.pontoCego) + "</p>" : "") + "</div>";
    }).join("") + "</section>";
  };
  UI.fora = function (e) {
    var f = e.foraDeSerie;
    return '<section class="fora" aria-label="O desfecho do Ponto Cego"><div class="wrap"><div class="grid"><div><div class="big">' + esc(f.numero) + '</div><p class="biglabel">' + esc(f.legenda) + '</p></div><div><span class="kicker">O desfecho do Ponto Cego</span><h2>' + esc(f.titulo) + "</h2><p>" + esc(f.texto) + '</p><p class="talk">' + esc(f.conversa) + '</p><p class="fonte">Fonte: ' + esc(f.fonte) + "</p></div></div></div></section>";
  };
  UI.pausa = function (e) {
    var p = e.pausa, i = p.indicacao;
    return '<section class="pausa" aria-label="A Pausa"><span class="kicker">A Pausa</span><h2>Respire antes de fechar</h2><p>' + esc(p.texto) + '</p><div class="rec"><span class="kicker">' + esc(i.tipo) + "</span><h3>" + esc(i.titulo) + '</h3><span class="muted">' + esc(i.autor) + "</span><p>" + esc(i.porque) + '</p></div><div class="reply"><p>' + esc(p.pergunta) + '</p><a class="ghost" style="text-decoration:none;display:inline-block" href="mailto:' + esc(D.site.emailResposta) + "?subject=" + encodeURIComponent("Re: Ponto Cego nº " + e.id) + '">Responder esta edição</a></div></section>';
  };
  UI.edition = function (e) {
    return UI.editionHead(e) + UI.espelho(e) + '<div class="cols"><div>' + UI.angulo(e) + UI.subscribe("inline") + '</div><aside>' + UI.radar(e) + "</aside></div>" + UI.fora(e) + '<div class="wrap">' + UI.pausa(e) + UI.subscribe("final") + "</div>";
  };

  /* ---------- arquivo e temas ---------- */
  UI.card = function (e) {
    var soon = e.status !== "publicada", tags = e.tags.slice(0, 2).map(function (t) { return '<span class="tag">' + esc(UI.tema(t)) + "</span>"; }).join(" ");
    var inner = '<div class="meta">' + tags + "<span>nº " + esc(e.id) + " · " + esc(UI.shortDate(e.date)) + " · " + e.readMin + ' min</span></div><h3>' + esc(e.title) + '</h3><p class="pb"><span class="pb-label">O ponto cego</span><br>' + esc(e.pontoCego) + "</p>" + (soon ? '<span class="muted" style="font-size:.78rem">Em breve · pauta de exemplo</span>' : '<span class="link">Ler a edição</span>');
    return soon ? '<div class="card soon">' + inner + "</div>" : '<button class="card" data-act="open" data-id="' + esc(e.id) + '">' + inner + "</button>";
  };
  UI.archive = function (temaId) {
    var list = D.editions.slice().sort(function (a, b) { return a.id < b.id ? 1 : -1; }).filter(function (e) { return !temaId || e.tags.indexOf(temaId) > -1; });
    var chips = '<div class="chips" role="group" aria-label="Filtrar por tema"><a class="chip" style="text-decoration:none" href="#arquivo" aria-pressed="' + !temaId + '">Todos</a>' + D.temas.map(function (t) { return '<a class="chip" style="text-decoration:none" href="#tema-' + t.id + '" aria-pressed="' + (temaId === t.id) + '">' + t.nome + "</a>"; }).join("") + "</div>";
    return '<div class="wrap"><div class="pagehead"><span class="kicker">' + (temaId ? "Tema" : "Arquivo") + "</span><h1 tabindex=\"-1\">" + (temaId ? esc(UI.tema(temaId)) : "Edições anteriores") + '</h1><p class="muted">' + (temaId ? "Tudo o que o Ponto Cego já olhou por este ângulo." : "Uma ideia por dia. Para cada edição, o ponto cego em uma frase.") + "</p></div>" + chips + (list.length ? '<div class="cards">' + list.map(UI.card).join("") + "</div>" : '<p class="muted" style="text-align:center">Ainda não há edições neste tema.</p>') + "</div>";
  };

  /* ---------- assinar e sobre ---------- */
  UI.subscribePage = function () {
    return '<div class="wrap"><div class="pagehead"><span class="kicker">Assinar</span><h1 tabindex="-1">Um ponto cego a menos, todos os dias</h1><p class="muted">' + esc(D.site.taglineAlt) + '</p></div><div style="max-width:44rem;margin:0 auto">' + UI.subscribe("final") + '</div><div class="about" style="margin-top:44px"><h2 style="border:0;margin:0;padding:0">O que chega na sua caixa de entrada</h2><ul class="send">' + D.secoes.map(function (s) { return "<li><b>" + esc(s.nome) + "</b><br>" + esc(s.texto) + "</li>"; }).join("") + '</ul><p><a href="#hoje">Ver a edição piloto</a></p></div></div>';
  };
  UI.about = function () {
    var pr = [["Simples", "Uma tese clara por história. Hierarquia limpa, leitura escaneável, sem poluição."], ["Inesperado", "Abrimos uma lacuna de curiosidade e a fechamos com um ângulo que a primeira leitura não mostra."], ["Concreto", "Cenas, objetos, números e exemplos vivos no lugar de abstrações vazias."], ["Credível", "Contexto, bastidores e fontes citadas, sem economês nem psicologês de enfeite."], ["Emocional e útil", "Admiração, surpresa ou empatia, sem cinismo, e uma ideia que você queira encaminhar."], ["História e ritual", "Notícia como história humana, no ritmo de uma pausa do dia, com convite à resposta."]];
    return '<div class="wrap"><div class="pagehead"><span class="kicker">Sobre</span><h1 tabindex="-1">Sobre o Ponto Cego</h1></div><div class="about"><p>O Ponto Cego é uma newsletter diária sobre política, tecnologia, comportamento, cultura e mundo, escrita com um olhar psicológico. Em cada edição procuramos o que as pessoas costumam ignorar na superfície das notícias: vieses, incentivos invisíveis, medos, o desejo de pertencer, mecanismos de poder e atritos humanos.</p><h2>Por que o nome</h2><p>O ponto cego é a região que o olho não enxerga e que o cérebro preenche sem avisar. Nas notícias é igual: existe sempre algo parado no canto da cena enquanto todo mundo olha para o mesmo lugar.</p><h2>Como escrevemos</h2><ol>' + pr.map(function (p) { return "<li><b>" + p[0] + ".</b> " + p[1] + "</li>"; }).join("") + '</ol><h2>O que chega todo dia</h2><ul class="send">' + D.secoes.map(function (s) { return "<li><b>" + esc(s.nome) + "</b><br>" + esc(s.texto) + "</li>"; }).join("") + '</ul><h2>De onde vem a inspiração</h2><p>Nos inspiramos em autores que sabem transformar ideias em histórias que ficam, como Malcolm Gladwell e Stephen Covey, e em outros que escrevem com a mesma clareza e curiosidade. Mas a inspiração maior vem de quem nos lê: leitores que acompanham o nosso trabalho, respondem às edições e mandam as perguntas que ainda não tínhamos feito.</p><h2>Compromisso com a verdade</h2><p>Citamos as fontes, separamos fato de interpretação e corrigimos erros de forma visível.</p><h2>Contato</h2><p>Sugestões, dúvidas e correções: <a href="mailto:' + esc(D.site.emailContato) + '">' + esc(D.site.emailContato) + '</a>. A edição diária sai de ' + esc(D.site.emailEdicao) + '. Ponto Cego em <b>' + esc(D.site.dominio) + '</b>.</p></div>' + UI.subscribe("final") + "</div>";
  };
  UI.footer = function () {
    return '<div class="wrap"><div class="f"><div><a class="logo" href="#hoje">' + esc(D.site.nome) + '</a><p style="margin-top:8px;max-width:24rem">' + esc(D.site.tagline) + '</p></div><nav aria-label="Rodapé"><a href="#hoje">Edição de hoje</a><a href="#arquivo">Arquivo</a><a href="#sobre">Sobre</a><a href="#assinar">Assinar</a></nav></div><div class="fbase"><span>© ' + new Date().getFullYear() + " " + esc(D.site.nome) + " · " + esc(D.site.dominio) + '</span><span><a href="mailto:' + esc(D.site.emailContato) + '">' + esc(D.site.emailContato) + "</a></span></div></div>";
  };

  /* ---------- edições enviadas de verdade (vêm de /api/editions) ---------- */
  UI.db = [];
  UI._archive = UI.archive;
  UI.archive = function (temaId) {
    var html = UI._archive(temaId);
    if (temaId || !UI.db.length) return html;
    var cards = UI.db.map(function (e) {
      var d = e.sent_at ? new Date(e.sent_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" }) : "";
      return '<a class="card" style="text-decoration:none;display:block;color:inherit" href="/edicoes/' + esc(e.id) + '"><div class="meta"><span>' + esc(d) + "</span></div><h3>" + esc(e.title) + "</h3>" + (e.preheader ? '<p class="pb">' + esc(e.preheader) + "</p>" : "") + '<span class="link">Ler a edição</span></a>';
    }).join("");
    var block = '<h2 style="margin:8px 0 14px;font-size:1.15rem">Edições enviadas</h2><div class="cards" style="margin-bottom:32px">' + cards + "</div>";
    return html.replace('<div class="cards', block + '<h2 style="margin:8px 0 14px;font-size:1.15rem">Pautas de exemplo</h2><div class="cards');
  };
})();
