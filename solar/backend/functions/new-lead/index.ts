// Saves an opt-in website lead and sends you a WhatsApp alert through the WhatsApp Cloud API.
// Secrets: WA_TOKEN (permanent access token), WA_PHONE_ID (your business number's Phone number ID),
//          OWNER_WHATSAPP (where alerts go, e.g. 919427630486), WA_TEMPLATE (approved template name, default "new_lead").
// Deploy with --no-verify-jwt (the website calls it with the public anon key).
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const ALLOWED = ["https://djignesh02.github.io"];
const cors = (o: string | null) => ({
  "Access-Control-Allow-Origin": o && ALLOWED.includes(o) ? o : ALLOWED[0],
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
});
const clip = (s: unknown, n: number) => String(s ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);

async function sha(s: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  const h = { ...cors(origin), "Content-Type": "application/json" };
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST") return new Response(JSON.stringify({ ok: false }), { status: 405, headers: h });
  try {
    const b = await req.json();
    const lead = {
      name: clip(b.name, 60), mobile: clip(b.mobile, 16).replace(/[^\d+]/g, ""), city: clip(b.city, 40),
      interest: clip(b.interest, 60), message: clip(b.msg, 300), page: clip(b.page, 200), consent: b.consent === true,
    };
    const digits = lead.mobile.replace(/\D/g, "");
    if (!lead.name || digits.length < 10 || digits.length > 13 || !lead.consent) {
      return new Response(JSON.stringify({ ok: false, error: "Invalid form" }), { status: 400, headers: h });
    }
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const ip_hash = await sha((req.headers.get("x-forwarded-for") || "").split(",")[0] + "jd-salt");

    // simple spam limit: 5 leads per hour per visitor
    const since = new Date(Date.now() - 3600e3).toISOString();
    const { count } = await admin.from("leads").select("id", { count: "exact", head: true }).eq("ip_hash", ip_hash).gte("created_at", since);
    if ((count ?? 0) >= 5) return new Response(JSON.stringify({ ok: false, error: "Too many requests" }), { status: 429, headers: h });

    const { data: row, error } = await admin.from("leads").insert({ ...lead, ip_hash }).select("id").single();
    if (error) throw error;

    // WhatsApp alert to you (template message, so it works outside the 24-hour window)
    let sent = false;
    const token = Deno.env.get("WA_TOKEN"), phoneId = Deno.env.get("WA_PHONE_ID"), to = Deno.env.get("OWNER_WHATSAPP");
    if (token && phoneId && to) {
      const param = (t: string) => ({ type: "text", text: t || "-" });
      const r = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          messaging_product: "whatsapp", to, type: "template",
          template: {
            name: Deno.env.get("WA_TEMPLATE") || "new_lead", language: { code: "en" },
            components: [{ type: "body", parameters: [param(lead.name), param(lead.mobile), param(lead.city), param(lead.interest), param(lead.message || lead.page)] }],
          },
        }),
      });
      sent = r.ok;
      if (sent) await admin.from("leads").update({ whatsapp_sent: true }).eq("id", row.id);
      else console.error("WhatsApp send failed", r.status, await r.text());
    }
    return new Response(JSON.stringify({ ok: true, alerted: sent }), { headers: h });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ ok: false, error: "Server error" }), { status: 500, headers: h });
  }
});
