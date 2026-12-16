/* SolarLab billing: Google sign-in + server-side credits (Supabase) + Razorpay top-ups.
   Credits can only be changed by database functions and the payment-verification server function,
   so they cannot be edited from the browser. */
(() => {
  const CFG = window.SOLARLAB_CONFIG || {};
  const $ = id => document.getElementById(id);
  const ready = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY && window.supabase);
  const sb = ready ? window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY) : null;
  let user = null, credits = null; const subs = [];
  const toast = t => (window.SolarToast || alert)(t);

  function paint() {
    $("cr").textContent = credits == null ? "–" : credits;
    $("signin").textContent = user ? "Sign out" : "Sign in with Google";
    $("signin").title = user ? (user.email || "") : "";
  }
  async function refresh() {
    if (!sb) return paint();
    const { data: { session } } = await sb.auth.getSession();
    user = session?.user || null;
    if (user) {
      const { data, error } = await sb.from("profiles").select("credits").eq("id", user.id).single();
      credits = error ? null : data.credits;
    } else credits = null;
    paint(); subs.forEach(f => f());
  }
  async function signIn() {
    if (!sb) return toast("Accounts are being set up. Paid features will be available shortly.");
    await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + location.pathname } });
  }
  async function needUser() {
    if (!sb) { toast("Accounts are being set up. Paid features will be available shortly."); return false; }
    if (!user) { toast(`Sign in with Google to get ${CFG.FREE_CREDITS || 10} free credits.`); await signIn(); return false; }
    return true;
  }
  async function spend(reason) {
    if (!(await needUser())) return false;
    const { data, error } = await sb.rpc("spend_credit", { p_reason: reason });
    if (error) {
      if (/NO_CREDITS/.test(error.message)) { $("buyDlg").showModal(); return false; }
      toast("Could not use a credit: " + error.message); return false;
    }
    credits = data; paint(); return true;
  }
  async function saveProject(title, data) {
    if (!(await needUser())) return false;
    const { data: left, error } = await sb.rpc("save_project", { p_title: title, p_data: data });
    if (error) {
      if (/NO_CREDITS/.test(error.message)) { $("buyDlg").showModal(); return false; }
      toast("Save failed: " + error.message); return false;
    }
    credits = left; paint(); return true;
  }
  async function listProjects() {
    if (!sb || !user) return null;
    const { data, error } = await sb.from("projects").select("id,title,data,created_at").order("created_at", { ascending: false }).limit(50);
    return error ? [] : data;
  }
  function loadRazorpay() {
    return new Promise((res, rej) => {
      if (window.Razorpay) return res();
      const s = document.createElement("script"); s.src = "https://checkout.razorpay.com/v1/checkout.js"; s.onload = res; s.onerror = rej; document.head.appendChild(s);
    });
  }
  async function buy() {
    if (!(await needUser())) return;
    if (!CFG.RAZORPAY_KEY_ID) return toast("Payments are being set up. Please check back soon.");
    $("buyBtn").disabled = true;
    try {
      await loadRazorpay();
      const { data: order, error } = await sb.functions.invoke("create-order", { body: {} });
      if (error || !order?.order_id) throw new Error(error?.message || "Could not start payment");
      const rz = new window.Razorpay({
        key: CFG.RAZORPAY_KEY_ID, order_id: order.order_id, amount: order.amount, currency: "INR",
        name: "SolarLab", description: `${order.credits} design credits`, prefill: { email: user.email || "" },
        theme: { color: "#14221d" },
        handler: async resp => {
          const { data: v, error: e2 } = await sb.functions.invoke("verify-payment", { body: resp });
          if (e2 || !v?.ok) { toast("Payment received; credits will appear within a minute. Contact me if they do not."); }
          else { credits = v.credits; paint(); toast(`${order.credits} credits added. Thank you!`); $("buyDlg").close(); }
          setTimeout(refresh, 4000);
        }
      });
      rz.on("payment.failed", r => toast("Payment failed: " + (r.error?.description || "please try again")));
      rz.open();
    } catch (e) { toast(e.message); }
    finally { $("buyBtn").disabled = false; }
  }

  $("signin").onclick = async () => { if (user && sb) { await sb.auth.signOut(); await refresh(); } else signIn(); };
  $("credits").onclick = () => { if (!user) return signIn(); $("buyDlg").showModal(); };
  $("buyBtn").onclick = buy;
  if (sb) sb.auth.onAuthStateChange((ev) => { if (ev === "SIGNED_IN" || ev === "SIGNED_OUT" || ev === "INITIAL_SESSION") refresh(); });
  paint(); refresh();

  window.Billing = { spend, saveProject, listProjects, onChange: f => subs.push(f), get user() { return user; }, get credits() { return credits; } };
})();
