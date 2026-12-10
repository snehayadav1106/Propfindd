let L = [], F = { t: "", l: "", b: "" }, lbI = [], lbN = 0, state = "Loading…";

function setup() {
  $("#ft").innerHTML = opts(TYPES.map(t => t[0]).concat("Just Exploring"), "Select property type");
  $("#fl").innerHTML = opts(AREAS, "Any area");
  $("#st").innerHTML = opts(TYPES.map(t => t[0]), "All types");
  $("#sl").innerHTML = opts(AREAS, "All areas");
  $("#types").innerHTML = TYPES.map(t => '<button class="tc" data-t="' + t[0] + '"><b>' + t[0] + '</b><span>' + t[1] + '</span></button>').join("");
  $("#areas").innerHTML = AREAS.map(a => '<button class="tc" data-l="' + a + '"><b>' + a + '</b><span>View properties</span></button>').join("");
  $("#types").onclick = e => { const b = e.target.closest("[data-t]"); if (b) { F.t = b.dataset.t; F.l = ""; sync(); $("#listings").scrollIntoView(); } };
  $("#areas").onclick = e => { const b = e.target.closest("[data-l]"); if (b) { F.l = b.dataset.l; F.t = ""; sync(); $("#listings").scrollIntoView(); } };
  $("#sg").onclick = () => { F.t = $("#st").value; F.l = $("#sl").value; F.b = $("#sb").value; sync(); $("#listings").scrollIntoView(); };
  $("#mb").onclick = () => { const m = $("#mm"); m.style.display = m.style.display === "flex" ? "none" : "flex"; };
  $("#mm").onclick = () => $("#mm").style.display = "none";
  $("#fs").onclick = sendEnq; $("#enquiry").onsubmit = e => e.preventDefault();
  $("#lx").onclick = () => $("#lb").classList.remove("on");
  $("#lp").onclick = () => stepLb(-1); $("#ln").onclick = () => stepLb(1);
  document.onkeydown = e => { if (!$("#lb").classList.contains("on")) return; if (e.key === "Escape") $("#lx").click(); if (e.key === "ArrowLeft") stepLb(-1); if (e.key === "ArrowRight") stepLb(1); };
  $("#wa").href = "https://wa.me/" + CONFIG.WHATSAPP + "?text=" + encodeURIComponent("Hi, I am interested in your properties.");
}

function sync() { $("#st").value = F.t; $("#sl").value = F.l; $("#sb").value = F.b; grid(); }

function grid() {
  $("#cnt").textContent = L.length;
  $("#chips").innerHTML = [["", "All"]].concat(TYPES.map(t => [t[0], t[0]])).map(c => '<button class="chip' + (F.t === c[0] ? " on" : "") + '" data-c="' + c[0] + '">' + c[1] + '</button>').join("");
  $("#chips").onclick = e => { const b = e.target.closest("[data-c]"); if (b) { F.t = b.dataset.c; sync(); } };
  const [lo, hi] = F.b ? F.b.split("-").map(Number) : [0, 1e9];
  const list = L.filter(l => (!F.t || l.type === F.t) && (!F.l || l.area === F.l) && (!F.b || (l.price >= lo * 1e5 && l.price < hi * 1e5)));
  $("#grid").innerHTML = list.length ? list.map(l => {
    const im = l.photos || [];
    return '<div class="pc">' + (im.length ? '<img class="ph" data-g="' + esc(l.id) + '" alt="' + esc(l.title) + '" loading="lazy" src="' + esc(im[0]) + '">' : '<div class="ph"></div>') +
      '<div class="pb"><span class="pr">' + inr(l.price) + '</span><span class="tag">' + esc(l.type) + '</span><div><b>' + esc(l.title) + '</b></div>' +
      '<div class="mu">📍 ' + esc(l.address) + (l.area ? ', ' + esc(l.area) : '') + '</div>' +
      '<div class="mu">' + esc(l.beds) + ' bed · ' + esc(l.baths) + ' bath · ' + esc(l.sqft) + ' sq ft' + (im.length > 1 ? ' · ' + im.length + ' photos' : '') + '</div>' +
      '<p style="margin:8px 0">' + esc(l.desc) + '</p><button class="p" data-e="' + esc(l.id) + '">Enquire</button></div></div>';
  }).join("") : '<p class="mu">' + (L.length || state !== "ok" ? state : "No properties match these filters yet.") + '</p>';
  $("#grid").onclick = e => {
    const g = e.target.closest("[data-g]"), q = e.target.closest("[data-e]");
    if (g) { lbI = L.find(x => x.id === g.dataset.g).photos; lbN = 0; showLb(); }
    if (q) {
      const l = L.find(x => x.id === q.dataset.e);
      $("#fg").value = "I am interested in: " + l.title + " (" + l.address + ")";
      $("#ft").value = l.type; $("#fl").value = l.area || ""; $("#enquiry").dataset.prop = l.title;
      $("#enquiry").scrollIntoView(); $("#fn").focus();
    }
  };
}
function showLb() { $("#li").src = lbI[lbN]; $("#lb").classList.add("on"); }
function stepLb(d) { if (lbI.length) { lbN = (lbN + d + lbI.length) % lbI.length; showLb(); } }

async function sendEnq() {
  const v = i => $("#" + i).value.trim(), m = $("#fm");
  if (!v("fn") || v("fp").replace(/\D/g, "").length < 10) { m.innerHTML = '<p class="msg err">Please enter your name and a 10-digit phone number.</p>'; return; }
  $("#fs").disabled = true; $("#fs").textContent = "Sending…";
  try {
    await api({ action: "enquire", name: v("fn"), phone: v("fp"), type: v("ft"), area: v("fl"), budget: v("fb"), msg: v("fg"), property: $("#enquiry").dataset.prop || "" });
    m.innerHTML = '<p class="msg good">Thank you! We will call you within 2 hours.</p>';
    ["fn", "fp", "fg"].forEach(i => $("#" + i).value = ""); delete $("#enquiry").dataset.prop;
  } catch (e) { m.innerHTML = '<p class="msg err">' + esc(e.message) + ' You can also WhatsApp us.</p>'; }
  $("#fs").disabled = false; $("#fs").textContent = "Send enquiry";
}

async function load() {
  try {
    if (CONFIG.API.startsWith("PASTE")) throw new Error("not set");
    const j = await (await fetch(CONFIG.API)).json();
    L = j.properties || []; state = "ok";
  } catch (e) { state = "Properties could not be loaded right now. Please refresh or WhatsApp us."; }
  grid();
}
setup(); grid(); load();
