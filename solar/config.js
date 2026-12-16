/* SolarLab settings. Fill these in after setting up Supabase and Razorpay (see SETUP.md).
   Only PUBLIC keys go here. Never put the Razorpay key secret or the Supabase service-role key in this file. */
window.SOLARLAB_CONFIG = {
  SUPABASE_URL: "",        // e.g. "https://abcdefgh.supabase.co"
  SUPABASE_ANON_KEY: "",   // Supabase → Project settings → API → anon public key
  RAZORPAY_KEY_ID: "",     // Razorpay → Settings → API keys → Key Id (rzp_live_... or rzp_test_...)
  PACK: { credits: 20, priceINR: 99 }, // display only; the real price is set on the server
  FREE_CREDITS: 10         // display only; the real grant is set in the database
};
