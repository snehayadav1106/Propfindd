// Paste your Google Apps Script Web App URL here (ends with /exec)
const CONFIG = {
  API: "https://script.google.com/macros/s/AKfycbxyQzF4zJpAbgW-xVzpKbCgwoytZZMANnIiYBcgNV4Cj01mZE5HRDSdwWX2mcmO_Jay/exec",
  WHATSAPP: "919023147312"
};
const TYPES = [["Rental","Monthly rent homes"],["Semi Furnished","Ready with basics"],["Newly Furnished","Move in today"],["Reselling","Resale homes"],["New Property","Fresh projects"]];
const AREAS = ["Gorwa","Alkapuri","Akota","Manjalpur","Vasna","Waghodia Road","Karelibaug","Fatehgunj","Sayajigunj"];
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const inr = n => "₹" + Number(n || 0).toLocaleString("en-IN");
const opts = (a, first) => '<option value="">' + first + '</option>' + a.map(x => '<option>' + x + '</option>').join("");
async function api(d) {
  if (CONFIG.API.startsWith("PASTE")) throw new Error("Website is not connected to Google Sheet yet (set API in config.js).");
  const r = await fetch(CONFIG.API, { method: "POST", body: JSON.stringify(d) });
  const j = await r.json();
  if (!j.ok) throw new Error(j.error || "Something went wrong");
  return j;
}
