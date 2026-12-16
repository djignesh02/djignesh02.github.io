# SolarLab: switching on sign-in, credits and payments

SolarLab is live at `https://djignesh02.github.io/solar/`. The live simulator and the sizing checks work right away. The paid features (year simulation, PDF report, saved projects) start working once you finish the steps below. They take about 30 minutes and cost nothing to set up.

How it works: visitors sign in with Google and get **10 free credits**. One credit pays for one 8,760-hour simulation, one PDF report or one saved project. They can buy **20 credits for ₹99** through Razorpay. Credits are stored in your Supabase database, and only the database and the payment-check functions can change them.

---

## 1. Create the Supabase project (free)

1. Go to https://supabase.com, sign up, and click **New project**. Pick the **Mumbai (ap-south-1)** region.
2. Open **SQL Editor → New query**. Paste everything from `solar/backend/schema.sql` and click **Run**.
3. Open **Project settings → API** and copy the following:
   - **Project URL** (for example `https://abcd1234.supabase.co`)
   - the **anon public** key

## 2. Turn on Google sign-in

1. In Google Cloud Console (https://console.cloud.google.com), open **APIs & Services → Credentials → Create credentials → OAuth client ID** and choose **Web application**.
   - Authorised redirect URI: `https://YOUR-PROJECT.supabase.co/auth/v1/callback`
2. Copy the Client ID and Client secret.
3. In Supabase, open **Authentication → Sign In / Providers → Google**, switch it on and paste both values.
4. In Supabase, open **Authentication → URL Configuration**:
   - Site URL: `https://djignesh02.github.io/solar/`
   - Redirect URLs: add `https://djignesh02.github.io/solar/`

## 3. Razorpay keys

1. Sign in at https://dashboard.razorpay.com. Start in **Test mode** to try payments safely.
2. Open **Account & Settings → API Keys → Generate key** and copy the **Key Id** and the **Key Secret**.
3. *(Recommended)* Open **Webhooks → Add new webhook**:
   - URL: `https://YOUR-PROJECT.supabase.co/functions/v1/razorpay-webhook`
   - Secret: make up a long password and save it
   - Events: `payment.captured`

## 4. Deploy the three payment functions

You need the Supabase CLI once (https://supabase.com/docs/guides/cli). In a terminal, inside a copy of the `solar/backend` folder:

```bash
supabase login
supabase link --project-ref YOUR-PROJECT-REF
supabase secrets set RAZORPAY_KEY_ID=rzp_test_xxx RAZORPAY_KEY_SECRET=xxxx RAZORPAY_WEBHOOK_SECRET=your-webhook-password
supabase functions deploy create-order
supabase functions deploy verify-payment
supabase functions deploy razorpay-webhook --no-verify-jwt
```

The folder layout the CLI expects is `supabase/functions/<name>/index.ts`. Copy the `functions` folder into a `supabase` folder first.

## 5. Fill in `solar/config.js`

```js
SUPABASE_URL: "https://YOUR-PROJECT.supabase.co",
SUPABASE_ANON_KEY: "eyJ...",          // the anon public key
RAZORPAY_KEY_ID: "rzp_test_xxx",      // Key Id only, NEVER the secret
```

Commit the file. Then open the site, sign in, and run a simulation. Your balance should go from 10 to 9. Buy a pack with a Razorpay **test** card and check that 20 credits arrive.

## 6. Go live

Complete Razorpay KYC, generate **Live** keys, and run `supabase secrets set` again with them. Put the live Key Id in `config.js`.

---

### Changing the price or the free credits

- **Price / pack size:** change `PACK` in `backend/functions/create-order/index.ts`, redeploy it, then update the text in `config.js` and `index.html`.
- **Free credits:** change the two `10`s in `handle_new_user()` in `schema.sql` and run that function again in the SQL editor.
- **Give a user credits by hand:** in the SQL editor, run `update profiles set credits = credits + 20 where email = 'user@example.com';`

### Never put these in the website files
The Razorpay **Key Secret**, the webhook secret, and the Supabase **service_role** key. They belong only in `supabase secrets`.
