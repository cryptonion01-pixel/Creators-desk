# Creator Desk

Your own YouTube growth toolkit with live YouTube data.

- **Titles:** scores a title and suggests better ones.
- **Keywords & tags:** real search suggestions, who ranks today, and the tags top videos use.
- **Thumbnail:** checks a thumbnail on your device. Nothing is uploaded.
- **My channel:** your public numbers, recent videos, a growth chart and a forecast.
- **Competitors:** compare other channels side by side.

Your YouTube API key stays on the server. It is never sent to the browser.

---

## Part 1. Get a free YouTube API key (about 5 minutes)

1. Go to https://console.cloud.google.com and sign in with your Google account.
2. At the top, click the project picker, then **New project**. Name it `creator-desk` and click **Create**.
3. In the search bar at the top, type **YouTube Data API v3**, open it, and click **Enable**.
4. In the left menu choose **APIs & Services**, then **Credentials**.
5. Click **Create credentials**, then **API key**. Copy the key it shows.
6. Click **Edit API key**. Under **API restrictions** choose **Restrict key**, tick **YouTube Data API v3**, and save.

Keep the key private. Do not post it anywhere or put it in a page.

## Part 2. Try it on your own computer (optional)

1. Install Node.js (version 18 or newer) from https://nodejs.org.
2. Open a terminal in this folder and run:

```
npm install
```

3. Start it with your key:

Mac or Linux:
```
YOUTUBE_API_KEY=paste-your-key-here npm start
```

Windows (PowerShell):
```
$env:YOUTUBE_API_KEY="paste-your-key-here"; npm start
```

4. Open http://localhost:3000 in your browser.

## Part 3. Put it online (free)

1. Create a free account at https://github.com and make a **New repository** called `creator-desk`.
2. Click **uploading an existing file** and drag in everything from this folder. Do not upload a `node_modules` folder if you have one. Click **Commit changes**.
3. Create a free account at https://render.com and click **New**, then **Web Service**. Connect your GitHub and pick `creator-desk`.
4. Fill in:
   - **Build command:** `npm install`
   - **Start command:** `npm start`
   - **Instance type:** Free
5. Under **Environment variables** add:
   - `YOUTUBE_API_KEY` = your key
   - `ACCESS_CODE` = a password you choose (stops strangers from using up your quota)
6. Click **Create Web Service**. After a few minutes Render gives you a web address. Open it. If you set an access code, the page asks for it once.

The free Render plan goes to sleep when nobody uses it, so the first load after a break takes about a minute.

## Understanding limits

YouTube gives every free key **10,000 units per day**. The top of the page shows how many you have used. Roughly:

| Action | Cost |
| --- | --- |
| Keyword research (top 10 videos, sizes, tags) | 102 units |
| Look up a channel | 3 units |
| Search suggestions | free |

That is about 90 keyword researches a day, or hundreds of channel lookups. Results are saved for a while (12 hours for keywords, 1 hour for channels), so repeating a search costs nothing. The quota resets at midnight Pacific time.

If you grow out of it, Google lets you request a higher quota for free from the Google Cloud console.

## Good to know

- **Growth chart:** YouTube's public API gives today's numbers, not history. Creator Desk saves one snapshot for each day you open **My channel**, in your browser. Open it daily for a smooth line.
- **Private numbers:** click-through rate, watch time and traffic sources need you to sign in with Google. That is the next upgrade.
- **Keyword suggestions** use YouTube's search box suggestions. This is an unofficial source, so it could change without warning.
- **"Chance to rank" score:** based on how many top videos beat their own channel's subscriber count and how many come from small channels. It is a guide, not a promise.
