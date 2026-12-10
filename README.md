# PropFind: setup (about 10 minutes)

Files: `index.html` (public site), `broker.html` (broker only), `style.css`, `script.js`, `broker.js`, `config.js`, `Code.gs` (Google backend).

## 1. Google Sheet + backend
1. Create a new Google Sheet (name it "PropFind").
2. Open **Extensions > Apps Script**. Delete the sample code and paste all of `Code.gs`.
3. At the top, change `EMAIL` to your Gmail. Login codes and new-enquiry alerts are sent there.
4. Choose the function **setup** in the toolbar and click **Run**. Approve the permissions. This creates the `Properties` and `Enquiries` tabs and a Drive folder for photos.
5. Click **Deploy > New deployment > Web app**. Set *Execute as*: **Me**, *Who has access*: **Anyone**. Click Deploy and copy the **Web app URL** (ends with `/exec`).

## 2. Connect the website
Open `config.js` and paste the URL into `API`. Change `WHATSAPP` if needed.

## 3. Put the site online
Upload the folder to Netlify Drop, GitHub Pages or any hosting. You can also double-click `index.html` to test locally.

## Broker login
- Default username: `broker`
- Default password: `Broker@123`
- After the first sign-in, use **Change password**.
- **Forgot password?** emails a 6-digit code to your `EMAIL`. Enter it and choose a new password.
- Anyone else who opens `broker.html` sees "Broker access only" and cannot do anything without the password.

## Where things appear
- Client enquiries: **Enquiries** tab in the Sheet and in the Broker panel (plus an email).
- Properties: **Properties** tab in the Sheet; photos in the Drive folder "PropFind Photos".

## Notes
- After editing `Code.gs`, use **Deploy > Manage deployments > Edit > New version**, or changes will not go live.
- Sign-in allows 5 wrong tries, then locks for 10 minutes. Sessions last 6 hours.
- Do not edit the `Properties` tab by hand. Use the broker panel.
