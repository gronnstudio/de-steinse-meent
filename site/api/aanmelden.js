// Aanmelden voor De Steinse Meent: zet de aanmelder op de MailerLite-lijst.
// Nodig in Vercel (project de-steinse-meent): MAILERLITE_API_KEY.
// De groep "De Steinse Meent" en het veld "Rol" maakt deze functie zelf aan als ze ontbreken.
const ML = "https://connect.mailerlite.com/api";
const GROEP = "De Steinse Meent";

async function ml(pad, sleutel, opties = {}) {
  const r = await fetch(ML + pad, {
    ...opties,
    headers: { Authorization: `Bearer ${sleutel}`, "Content-Type": "application/json", Accept: "application/json" },
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`MailerLite ${pad} ${r.status}: ${j.message || ""}`);
  return j;
}

let groepId = null, veldKlaar = false;
async function voorbereiden(sleutel) {
  if (!groepId) {
    const g = await ml(`/groups?filter[name]=${encodeURIComponent(GROEP)}&limit=25`, sleutel);
    const gevonden = (g.data || []).find((x) => x.name === GROEP);
    groepId = gevonden ? gevonden.id : (await ml("/groups", sleutel, { method: "POST", body: JSON.stringify({ name: GROEP }) })).data.id;
  }
  if (!veldKlaar) {
    const v = await ml("/fields?filter[keyword]=rol&limit=25", sleutel);
    if (!(v.data || []).some((x) => x.key === "rol")) {
      await ml("/fields", sleutel, { method: "POST", body: JSON.stringify({ name: "Rol", type: "text" }) });
    }
    veldKlaar = true;
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ ok: false });
  const sleutel = process.env.MAILERLITE_API_KEY;
  if (!sleutel) return res.status(503).json({ ok: false, fout: "niet ingesteld" });

  const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  if (b._honey) return res.status(200).json({ ok: true }); // bot: doe alsof
  const naam = String(b.naam || "").trim().slice(0, 120);
  const email = String(b.email || "").trim().toLowerCase().slice(0, 200);
  const rol = String(b.rol || "").trim().slice(0, 80);
  if (!naam || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ ok: false, fout: "ongeldig" });

  try {
    await voorbereiden(sleutel);
    await ml("/subscribers", sleutel, {
      method: "POST",
      body: JSON.stringify({ email, fields: { name: naam, rol }, groups: [groepId] }),
    });
    return res.status(200).json({ ok: true });
  } catch (fout) {
    console.error(fout);
    return res.status(502).json({ ok: false });
  }
}
