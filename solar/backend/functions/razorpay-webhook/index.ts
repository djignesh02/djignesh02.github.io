// Backup path: Razorpay calls this when a payment is captured, so credits arrive even if the buyer closes the tab.
// Secret needed: RAZORPAY_WEBHOOK_SECRET (the secret you type when creating the webhook in Razorpay).
// Deploy with --no-verify-jwt because Razorpay does not send a Supabase token.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

async function hmacHex(secret: string, msg: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  const raw = await req.text();
  const expected = await hmacHex(Deno.env.get("RAZORPAY_WEBHOOK_SECRET")!, raw);
  if (expected !== req.headers.get("x-razorpay-signature")) return new Response("bad signature", { status: 400 });

  const evt = JSON.parse(raw);
  if (evt.event !== "payment.captured" && evt.event !== "order.paid") return new Response("ignored");
  const p = evt.payload?.payment?.entity;
  if (!p?.order_id) return new Response("no order");

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: pay } = await admin.from("payments").select("amount_paise").eq("order_id", p.order_id).single();
  if (!pay || pay.amount_paise !== p.amount) return new Response("unknown order", { status: 404 });
  const { error } = await admin.rpc("grant_payment", { p_order_id: p.order_id, p_payment_id: p.id });
  return new Response(error ? error.message : "ok", { status: error ? 500 : 200 });
});
