// Plotlist link pages (u/ profile, t/ title, r/ shared review, i/ invite). On an iPhone the link opens the
// app or its App Clip; this page is for everyone else. It shows only what the link's owner shared, using the
// same signed-out server calls as the App Clip. Everything from the server is set as text, never as HTML.
(function () {
  var SUPABASE = "https://ompxzxabtdqgdkjahydi.supabase.co";
  var KEY = "sb_publishable_-hMJ37IRZRjBmYlWBKWsgA_wU_KbstK";   // publishable: identifies the project only
  var GET = "https://testflight.apple.com/join/F8fg2Dct";
  var kind = document.body.getAttribute("data-kind");
  var q = new URLSearchParams(location.search);
  var box = document.getElementById("card");

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function rpc(name, args) {
    return fetch(SUPABASE + "/rest/v1/rpc/" + name, {
      method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify(args)
    }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  function catalog(id) {   // "tmdb:movie:550" → TMDB details through Plotlist's server
    var p = (id || "").split(":");
    if (p.length !== 3 || p[0] !== "tmdb" || !/^(movie|tv)$/.test(p[1]) || !/^\d+$/.test(p[2])) return Promise.resolve(null);
    return fetch(SUPABASE + "/functions/v1/catalog/" + p[1] + "/" + p[2], { headers: { apikey: KEY } })
      .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  function avatar(person) {
    var a = el("div", "avatar");
    if (person.avatar) {
      var img = el("img"); img.alt = ""; img.src = SUPABASE + "/storage/v1/object/public/avatars/" + encodeURI(person.avatar); a.appendChild(img);
    } else { a.textContent = (person.username || "?").charAt(0).toUpperCase(); }
    return a;
  }
  function personCard(person, note) {
    var c = el("section", "card center");
    c.appendChild(avatar(person));
    c.appendChild(el("h1", null, "@" + person.username));
    if (person.display_name) c.appendChild(el("div", "sub", person.display_name));
    if (note) c.appendChild(el("p", null, note));
    return c;
  }
  function titleCard(t, kindName) {
    var c = el("section", "card title");
    if (t.poster_path) { var img = el("img", "poster"); img.alt = ""; img.src = "https://image.tmdb.org/t/p/w342" + t.poster_path; c.appendChild(img); }
    var col = el("div");
    col.appendChild(el("h2", null, t.title || t.name || ""));
    var date = t.release_date || t.first_air_date || "";
    col.appendChild(el("div", "sub", (date ? date.slice(0, 4) + " · " : "") + (kindName === "tv" ? "TV show" : "Movie")));
    if (t.overview) col.appendChild(el("p", "overview", t.overview));
    c.appendChild(col);
    return c;
  }
  function stars(v) { var s = ""; for (var i = 1; i <= 5; i++) s += v >= i ? "★" : (v >= i - 0.5 ? "⯪" : "☆"); return s; }
  function reviewCard(r) {
    var c = el("section", "card");
    var head = el("div", "who");
    head.appendChild(avatar(r));
    var name = el("div"); name.appendChild(el("strong", null, "@" + r.username));
    if (r.at) name.appendChild(el("div", "sub", new Date(r.at).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })));
    head.appendChild(name);
    if (r.stars != null) head.appendChild(el("span", "stars", stars(Number(r.stars))));
    c.appendChild(head);
    var body = el("p", "body");
    var parts = String(r.body).split("||");
    var hidden = [];
    parts.forEach(function (part, i) {
      if (r.spoilers || i % 2 === 1) { var s = el("span", "spoiler", part); hidden.push(s); body.appendChild(s); }
      else body.appendChild(document.createTextNode(part));
    });
    c.appendChild(body);
    if (hidden.length) {
      var hint = el("div", "sub", "Spoiler — tap to show");
      c.appendChild(hint);
      body.addEventListener("click", function () { hidden.forEach(function (s) { s.classList.toggle("shown"); }); hint.remove(); });
    }
    return c;
  }
  function show(nodes, msg) {
    box.textContent = "";
    nodes.forEach(function (n) { if (n) box.appendChild(n); });
    if (msg) box.appendChild(el("p", "msg", msg));
    var get = el("a", "button", "Get Plotlist"); get.href = GET; box.appendChild(get);
    box.appendChild(el("p", "fine", "Plotlist is in beta on TestFlight for iPhone. On an iPhone with Plotlist, this link opens the app."));
  }
  function fail(msg) { show([], msg); }

  var arg = kind === "t" ? q.get("id") : (kind === "u" ? (q.get("n") || "").replace(/^@/, "") : q.get("k"));
  if (!arg) { fail("This link is missing something. Ask for it again."); return; }
  if (kind === "u") {
    rpc("profile_card", { username: arg }).then(function (p) {
      p ? show([personCard(p, "Get Plotlist to add @" + p.username + " as a friend and see what they're watching.")]) : fail("No one on Plotlist has that name.");
    }).catch(function () { fail("Couldn't reach Plotlist. Try again in a moment."); });
  } else if (kind === "i") {
    rpc("invite_card", { token: arg }).then(function (p) {
      p ? show([personCard(p, "@" + p.username + " invited you to Plotlist. Open this link on your iPhone after installing it, and you'll be friends.")])
        : fail("This invite doesn't work any more. Ask for a new one.");
    }).catch(function () { fail("Couldn't reach Plotlist. Try again in a moment."); });
  } else if (kind === "r") {
    rpc("review_card", { token: arg }).then(function (r) {
      if (!r) { fail("This review isn't shared any more."); return; }
      catalog(r.title_id).then(function (t) { show([t ? titleCard(t, r.title_id.split(":")[1]) : null, reviewCard(r)]); });
    }).catch(function () { fail("Couldn't reach Plotlist. Try again in a moment."); });
  } else if (kind === "t") {
    catalog(arg).then(function (t) {
      t ? show([titleCard(t, arg.split(":")[1])], "Log it, rate it, rank it, and see which friends watched it, in Plotlist.") : fail("Couldn't find that title.");
    });
  }
})();
