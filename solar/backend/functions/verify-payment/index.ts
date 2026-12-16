// Verifies the Razorpay checkout signature, confirms the payment with Razorpay, then grants credits once.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

async function hmacHex(secret: string, msg: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const jwt = (req.headers.get("Authorization") || "").replace("Bearer ", "");
    const { data: { user } } = await admin.auth.getUser(jwt);
    if (!user) return json({ ok: false, error: "Not signed in" }, 401);

    const { razorpay_order_id: orderId, razorpay_payment_id: payId, razorpay_signature: sig } = await req.json();
    if (!orderId || !payId || !sig) return json({ ok: false, error: "Missing fields" }, 400);

    const keyId = Deno.env.get("RAZORPAY_KEY_ID")!, secret = Deno.env.get("RAZORPAY_KEY_SECRET")!;
    const expected = await hmacHex(secret, `${orderId}|${payId}`);
    if (!safeEqual(expected, String(sig))) return json({ ok: false, error: "Bad signature" }, 400);

    const { data: pay } = await admin.from("payments").select("user_id,amount_paise").eq("order_id", orderId).single();
    if (!pay || pay.user_id !== user.id) return json({ ok: false, error: "Order not found" }, 404);

    // double-check with Razorpay that the payment is captured/authorized for the right amount
    const r = await fetch(`https://api.razorpay.com/v1/payments/${payId}`, { headers: { Authorization: "Basic " + btoa(`${keyId}:${secret}`) } });
    const p = await r.json();
    if (!r.ok || p.order_id !== orderId || p.amount !== pay.amount_paise || !["captured", "authorized"].includes(p.status)) {
      return json({ ok: false, error: "Payment not confirmed yet" }, 402);
    }

    const { data: credits, error } = await admin.rpc("grant_payment", { p_order_id: orderId, p_payment_id: payId });
    if (error) return json({ ok: false, error: error.message }, 500);
    return json({ ok: true, credits });
  } catch (e) {
    return json({ ok: false, error: String(e) }, 500);
  }
});

function json(b: unknown, status = 200) {
  return new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
}
