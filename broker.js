let token = sessionStorage.getItem("pf_token") || "", L = [], E = [], note = "", view = "login", tab = "add";
const app = $("#app");
const m = (t, c) => t ? '<p class="msg ' + (c || "") + '">' + esc(t) + '</p>' : "";
const withToken = d => api({ ...d, token });

function lock(msg, cls) {
  app.innerHTML = '<div class="card lock"><div class="ic">🔒</div><h2>Broker access only</h2>' +
    '<div class="warn">This page is for the broker only. If you are a client, please go back to the <a href="index.html">website</a> to see properties and send an enquiry.</div>' +
    '<div id="lm">' + m(msg, cls) + '</div>' + (view === "login" ? loginForm() : view === "forgot" ? forgotForm() : resetForm()) + '</div>';
  bindLock();
}
const loginForm = () => '<label for="u">Username</label><input id="u" autocomplete="username"><label for="p">Password</label><input id="p" type="password" autocomplete="current-password">' +
  '<button class="btn" id="go" style="width:100%">Sign in</button><p style="text-align:center"><a href="#" id="fg" class="mu">Forgot password?</a></p>';
const forgotForm = () => '<p class="mu">We will email a 6-digit code to the broker email saved in the backend.</p><button class="btn" id="sc" style="width:100%">Send code</button><p><a href="#" id="bk" class="mu">← Back to sign in</a></p>';
const resetForm = () => '<label for="o">6-digit code</label><input id="o" inputmode="numeric" maxlength="6"><label for="np">New password (min 6 characters)</label><input id="np" type="password" autocomplete="new-password">' +
  '<button class="btn" id="rs" style="width:100%">Save new password</button><p><a href="#" id="bk" class="mu">← Back to sign in</a></p>';

function bindLock() {
  const go = (id, fn) => { const b = $(id); if (b) b.onclick = async e => { e.preventDefault(); b.disabled = true; try { await fn(); } catch (x) { lock(x.message, "err"); } if ($(id)) b.disabled = false; }; };
  go("#go", async () => {
    const j = await api({ action: "login", user: $("#u").value, pass: $("#p").value });
    token = j.token; sessionStorage.setItem("pf_token", token);
    note = j.isDefault ? "You are using the default password. Please change it under Change password." : ""; tab = j.isDefault ? "pw" : "add";
    await dash();
  });
  go("#fg", async () => { view = "forgot"; lock(); });
  go("#bk", async () => { view = "login"; lock(); });
  go("#sc", async () => { const j = await api({ action: "forgot" }); view = "reset"; lock("Code sent to " + j.sentTo + ". It works for 10 minutes.", "good"); });
  go("#rs", async () => { await api({ action: "reset", otp: $("#o").value, pass: $("#np").value }); view = "login"; lock("Password changed. Please sign in.", "good"); });
}

function photoCompress(file) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 1200 / Math.max(img.width, img.height)), c = document.createElement("canvas");
      c.width = img.width * k; c.height = img.height * k; c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); res(c.toDataURL("image/jpeg", .78).split(",")[1]);
    };
    img.onerror = () => rej(new Error("Could not read one of the photos")); img.src = url;
  });
}

async function dash() {
  try {
    const [pj, ej] = await Promise.all([fetch(CONFIG.API).then(r => r.json()), withToken({ action: "enquiries" })]);
    L = pj.properties || []; E = ej.items || [];
  } catch (e) { token = ""; sessionStorage.removeItem("pf_token"); view = "login"; return lock(e.message, "err"); }
  const tb = (k, t) => '<button class="' + (tab === k ? "btn" : "s") + '" data-tab="' + k + '">' + t + '</button>';
  let body = "";
  if (tab === "add") body = '<div class="card"><h3>Add a property</h3>' +
    '<label for="t">Title</label><input id="t" placeholder="3 BHK flat, Gorwa"><label for="ad">Address</label><input id="ad" placeholder="Society, street">' +
    '<div class="r"><div><label for="ty">Type</label><select id="ty">' + TYPES.map(t => '<option>' + t[0] + '</option>').join("") + '</select></div><div><label for="ar">Area</label><select id="ar">' + AREAS.map(a => '<option>' + a + '</option>').join("") + '</select></div></div>' +
    '<div class="r"><div><label for="pr">Price (₹)</label><input id="pr" type="number" min="0"></div><div><label for="sq">Area (sq ft)</label><input id="sq" type="number" min="0"></div></div>' +
    '<div class="r"><div><label for="bd">Bedrooms</label><input id="bd" type="number" min="0" value="2"></div><div><label for="ba">Bathrooms</label><input id="ba" type="number" min="0" value="2"></div></div>' +
    '<label for="ds">Description</label><textarea id="ds" rows="3"></textarea><label for="im">Photos (up to 6)</label><input id="im" type="file" accept="image/*" multiple>' +
    '<button class="btn" id="sv">Publish property</button></div>';
  if (tab === "list") body = '<h3>Your properties (' + L.length + ')</h3>' + (L.map(l => '<div class="card row"><div><b>' + esc(l.title) + '</b><div class="mu">' + esc(l.type) + ' · ' + inr(l.price) + ' · ' + esc(l.address) + '</div></div><button class="d" data-d="' + esc(l.id) + '">Delete</button></div>').join("") || '<p class="mu">No properties yet. Use Add property.</p>');
  if (tab === "enq") body = '<h3>Enquiries (' + E.length + ')</h3><div class="card">' + (E.length ? E.map(e => '<div class="enq"><b>' + esc(e.Name) + '</b> · <a href="tel:' + esc(e.Phone) + '">' + esc(e.Phone) + '</a><div class="mu">' + esc(e.Type) + ' · ' + esc(e.Area || "Any area") + ' · ' + esc(e.Budget || "No budget") + ' · ' + new Date(e.Date).toLocaleString() + '</div><div>' + esc(e.Message) + '</div>' + (e.Property ? '<div class="mu">Property: ' + esc(e.Property) + '</div>' : '') + '</div>').join("") : '<span class="mu">No enquiries yet.</span>') + '</div>';
  if (tab === "pw") body = '<div class="card"><h3>Change password</h3><label for="op">Current password</label><input id="op" type="password" autocomplete="current-password"><label for="n1">New password (min 6 characters)</label><input id="n1" type="password" autocomplete="new-password"><button class="btn" id="cp">Save password</button></div>';
  app.innerHTML = '<div class="row"><h2>Broker panel</h2><button class="s" id="out">Sign out</button></div>' + m(note, note.includes("Could not") ? "err" : "good") + '<div class="tabs">' + tb("add", "Add property") + tb("list", "Properties") + tb("enq", "Enquiries (" + E.length + ")") + tb("pw", "Change password") + '</div>' + body;
  note = "";
  app.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { tab = b.dataset.tab; dash(); });
  $("#out").onclick = () => { token = ""; sessionStorage.removeItem("pf_token"); view = "login"; lock(); };
  if ($("#sv")) $("#sv").onclick = save;
  if ($("#cp")) $("#cp").onclick = async () => { try { await withToken({ action: "changePass", old: $("#op").value, pass: $("#n1").value }); note = "Password changed."; } catch (e) { note = "Could not change: " + e.message; } dash(); };
  app.querySelectorAll("[data-d]").forEach(b => b.onclick = async () => {
    if (!b.dataset.c) { b.dataset.c = 1; b.textContent = "Confirm?"; return; }
    b.disabled = true; try { await withToken({ action: "delete", id: b.dataset.d }); note = "Property deleted."; } catch (e) { note = "Could not delete: " + e.message; } dash();
  });
}

async function save() {
  const g = i => $("#" + i).value.trim(), fs = [...$("#im").files].slice(0, 6);
  if (!g("t") || !g("ad") || !g("pr")) { note = "Could not save: title, address and price are required."; return dash(); }
  $("#sv").disabled = true; $("#sv").textContent = "Uploading…";
  try {
    const photos = await Promise.all(fs.map(photoCompress));
    await withToken({ action: "add", photos, p: { title: g("t"), address: g("ad"), type: g("ty"), area: g("ar"), price: g("pr"), sqft: g("sq"), beds: g("bd"), baths: g("ba"), desc: g("ds") } });
    note = "Property published. It is now live on the website.";
  } catch (e) { note = "Could not save: " + e.message; }
  tab = "add"; dash();
}

if (token) dash(); else lock();
