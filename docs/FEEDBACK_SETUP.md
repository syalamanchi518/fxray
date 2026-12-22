# Saving feedback to a Google Sheet

The feedback form saves every message to a private Google Sheet that only you can open. Setup takes about 10 minutes and is free. Until it is done, the live site tells visitors "we could not save your feedback" instead of losing their message silently.

## How it works

```
Visitor's browser ──► /api/feedback (our server) ──► your Apps Script web app ──► new row in your Sheet
```

Our server sends each message to a small script attached to your Sheet, along with a secret password. The script checks the password, so nobody else can write to your Sheet even if they find its address.

## Step 1: Make the Sheet and the script

1. Create a new Google Sheet, for example "FXray feedback". Keep it private (do not share it).
2. In the Sheet, open **Extensions > Apps Script**.
3. Delete what is there and paste this:

```js
// Paste the same secret here and in Vercel's FEEDBACK_WEBHOOK_SECRET (Step 2).
const SECRET = "PASTE-YOUR-SECRET-HERE";

function doPost(e) {
  let data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return reply({ ok: false });
  }
  if (data.secret !== SECRET) return reply({ ok: false });

  const book = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = book.getSheetByName("Feedback") || book.insertSheet("Feedback");
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["Received at (UTC)", "Topic", "Message", "Reply email"]);
  }
  sheet.appendRow([data.receivedAt, data.category, data.message, data.email]);
  return reply({ ok: true });
}

function reply(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
```

4. Make a secret: any long random text. One way, in PowerShell:

   ```powershell
   [guid]::NewGuid().ToString("N") + [guid]::NewGuid().ToString("N")
   ```

   Replace `PASTE-YOUR-SECRET-HERE` with it and click **Save**. Treat it like a password: do not commit it to Git or post it anywhere.

5. Click **Deploy > New deployment**. Click the gear next to "Select type" and choose **Web app**. Set:
   - **Execute as:** Me
   - **Who has access:** Anyone

   "Anyone" is needed so our server can reach the script. The secret is what keeps others out.
6. Click **Deploy**, approve the permission request (Google asks because the script edits your Sheet), and copy the **Web app URL**. It ends in `/exec`.

## Step 2: Tell Vercel

1. In Vercel, open your project, then **Settings > Environment Variables**.
2. Add two variables for the **Production** environment:
   - `FEEDBACK_WEBHOOK_URL` = the Web app URL from Step 1
   - `FEEDBACK_WEBHOOK_SECRET` = the same secret you pasted into the script
3. Go to **Deployments**, open the menu on the latest deployment and choose **Redeploy**, so the new variables are used.

## Step 3: Test it

Open your live site's feedback page and send a test message. A new row should appear in the Sheet's "Feedback" tab within a few seconds. If you see "we could not save your feedback" instead, check that the secret is exactly the same in both places and that the URL ends in `/exec`.

## Notes

- The one-tap "Was this helpful?" question on the compare page saves to the same tab, with the topic `quick-answer`. Taps from localhost or from a browser marked with `?internal=1` say "(maintainer testing)"; leave those out when you count answers.
- If you edit the script later, use **Deploy > Manage deployments > Edit > New version**, or the changes will not go live.
- On your own computer (`npm run dev`) with no variables set, messages are printed in the terminal instead.
- Messages starting with `=`, `+`, `-` or `@` get an apostrophe in front before saving, so the Sheet never runs them as formulas.
