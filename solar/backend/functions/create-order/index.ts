// Creates a Razorpay order for the signed-in user. Price and credits are fixed here on the server.
// Secrets needed: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are provided automatically).
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const PACK = { credits: 20, amount_paise: 9900 }; // ₹99 = 20 credits
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const jwt = (req.headers.get("Authorization") || "").replace("Bearer ", "");
    const { data: { user }, error } = await admin.auth.getUser(jwt);
    if (error || !user) return json({ error: "Not signed in" }, 401);

    const keyId = Deno.env.get("RAZORPAY_KEY_ID")!, secret = Deno.env.get("RAZORPAY_KEY_SECRET")!;
    const r = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Basic " + btoa(`${keyId}:${secret}`) },
      body: JSON.stringify({ amount: PACK.amount_paise, currency: "INR", receipt: `sl_${Date.now()}`, notes: { user_id: user.id, credits: String(PACK.credits) } }),
    });
    const order = await r.json();
    if (!r.ok) return json({ error: order?.error?.description || "Razorpay error" }, 502);

    const { error: e2 } = await admin.from("payments").insert({ order_id: order.id, user_id: user.id, amount_paise: PACK.amount_paise, credits: PACK.credits });
    if (e2) return json({ error: e2.message }, 500);
    return json({ order_id: order.id, amount: PACK.amount_paise, credits: PACK.credits });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});

function json(b: unknown, status = 200) {
  return new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
}
