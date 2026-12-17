# Registrations and blog-update emails

People register for a live seminar or online class at **register.html**. Everyone who registers gets:

1. a welcome email confirming what they registered for, with your latest blog post,
2. a blog-update email every 7 days whenever there are new posts (from `data/blog.json`, which the daily blog workflow fills),
3. a one-click unsubscribe link in every email.

You get an email for every registration, and all registrations are kept in a Google Sheet.

**Working now, before setup:** the form already works. Each registration is emailed to jpd.fetr@gmail.com through FormSubmit, like the enquiry form. Automatic blog-update emails start once you finish the steps below.

## Setup (about 5 minutes, free, uses your own Gmail)

1. Sign in to Google as **jpd.fetr@gmail.com** and open https://script.google.com → **New project**. Name it "Website registrations".
2. Delete the sample code, paste everything from `newsletter/Code.gs`, and press **Save**.
3. In the function list at the top choose **setup** and press **Run**. Allow the permissions it asks for (Sheets, Gmail send, external requests, triggers). This creates the Google Sheet "Website registrations" in your Drive and a daily 8 am (India time) job that sends blog updates.
4. Press **Deploy → New deployment → Select type: Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Press **Deploy** and copy the **Web app URL** (it ends in `/exec`).
5. On GitHub, open `register.js`, paste the URL between the quotes of `SCRIPT_URL: ""`, and commit.

That's it. Test it once with your own email on https://djignesh02.github.io/register.html.

## Everyday use

- **See registrations:** open the "Website registrations" sheet in Google Drive. Filter the **Program** column to see who registered for a seminar, then email them the joining link (you can paste the Email column into BCC).
- **How often updates go out:** change `EVERY_DAYS` in Code.gs (7 = weekly). Save; no redeploy needed for this.
- **Send updates right now:** in Apps Script choose **sendBlogUpdates** and press **Run**.
- **Remove someone:** set their **Status** to `unsubscribed`, or delete the row.
- If you change `doPost` or `doGet`, use **Deploy → Manage deployments → Edit → New version** so the website keeps the same URL.

## Limits to know

- A free Gmail account can send about 100 emails a day from Apps Script. If you have more subscribers than that, the script sends up to the limit and the rest automatically go out the next morning. A Google Workspace account allows 1,500 a day.
- Only people who registered and ticked the consent box get emails, and every email has an unsubscribe link. Keep it that way.
