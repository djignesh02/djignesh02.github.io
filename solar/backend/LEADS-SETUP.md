# Website leads on your WhatsApp Business number

A small **"Want me to call you?"** card appears after a visitor has read about half a page, or after 35 seconds. Visitors fill in their name, mobile, city and interest, and tick a consent box. Nothing is collected unless they do this.

**Working now (no setup):** the card's **Send on WhatsApp** button opens the visitor's WhatsApp with their details typed out to +91 94276 30486. They press send, and the lead arrives in your WhatsApp Business chats with their number, ready for you to call or reply.

**After the steps below:** a second button, **Call me back**, appears. It saves the lead in your database and sends an instant WhatsApp alert to your phone, even if the visitor never opens WhatsApp.

---

## 1. Meta WhatsApp Cloud API

1. Go to https://business.facebook.com, create or open your Business Manager, and verify the business.
2. Go to https://developers.facebook.com → **My Apps → Create app → Business** → add the **WhatsApp** product.
3. In **WhatsApp → API Setup**, add a sender phone number and copy its **Phone number ID**.
   - The number you register with the Cloud API can't also run in the WhatsApp Business app at the same time. Most people register a second number as the sender and keep +91 94276 30486 as the number that **receives** the alerts.
4. Create a **permanent access token**: Business settings → System users → add a user → generate a token with `whatsapp_business_messaging`.
5. In **WhatsApp Manager → Message templates**, create a **Utility** template:
   - Name: `new_lead` · Language: English
   - Body: `New website lead: {{1}}, mobile {{2}}, city {{3}}. Interested in {{4}}. Note: {{5}}`
   - Wait for approval, which usually takes minutes.

## 2. Supabase (same project as SolarLab)

1. In **SQL Editor**, run `solar/backend/leads.sql`.
2. Deploy the function and set its secrets:

```bash
supabase secrets set WA_TOKEN=EAAG... WA_PHONE_ID=1234567890 OWNER_WHATSAPP=919427630486 WA_TEMPLATE=new_lead
supabase functions deploy new-lead --no-verify-jwt
```

## 3. Switch it on

Open `leads.js` in the repository and fill in:

```js
SUPABASE_URL: "https://YOUR-PROJECT.supabase.co",
SUPABASE_ANON_KEY: "eyJ...",
```

## Seeing your leads

Every lead is listed in Supabase → **Table editor → leads**. You can mark each one `contacted` or `closed` in the `status` column.

## Settings you can change in `leads.js`

- `SHOW_AFTER_SCROLL` (0.45) and `SHOW_AFTER_SECONDS` (35): when the card appears.
- `SNOOZE_DAYS` (7): how long it stays hidden after a visitor closes it or sends.
- `WHATSAPP`: the number used by the **Send on WhatsApp** button.

## Rules to keep

- Contact only people who submitted the form. That is what they agreed to.
- If someone asks you to delete their details, remove their row from the `leads` table.
