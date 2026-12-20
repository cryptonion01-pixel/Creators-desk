# Creator Desk

Your own YouTube growth toolkit, with live data and control of your channel.

- **Home:** your subscribers, views, watch time, click-through rate, traffic sources, top videos, best time to post, and a plain-language channel coach.
- **Research:** keyword research with views per hour and per minute, a tag builder, and a score for every top-10 thumbnail.
- **Trending:** what is moving right now in any country or category, and in your own niche. It shows fast-rising videos, rising keywords, hidden gems from small channels, and the best day and hour to post.
- **Create:** a title lab, a thumbnail designer, video ideas, and **Remix a winner**.
- **Manage:** edit a video's title, description, tags and thumbnail on YouTube, check how a video will show in search, score its thumbnail, and reply to comments. Comments can be turned into video ideas.
- **Rivals:** finds channels like yours by itself, shows their recent uploads and how fast each one is moving.

**Switch on the AI features (free, Part D below)** to get titles written for your subject, an honest judgement of a real title or thumbnail, and Remix. Without the AI key, everything else still works.

Nothing on YouTube changes unless you press a button to save or send.

---

## Part A. Update your app on GitHub

Upload the new `server.js` and `index.html` (and `README.md` if you like).

1. Open your `creator-desk` repository on GitHub.
2. Tap **Add file**, then **Upload files**.
3. Drag in the new `server.js` and `index.html`. GitHub replaces the old ones.
4. Tap **Commit changes**.

Render rebuilds the app by itself in a couple of minutes. Until you finish Part B, the app keeps working with your access code and public data. Editing and analytics need Part B.

## Part B. Switch on Google sign-in (about 10 minutes)

Do this in the same Google Cloud project where you made your YouTube key. Google changes its screens now and then, so a button may be named a little differently.

1. Go to https://console.cloud.google.com and pick your `creator-desk` project.
2. In the search bar type **YouTube Analytics API**, open it and tap **Enable**. (The YouTube Data API is already on.)
3. Open **APIs & Services**, then **OAuth consent screen**. It may be called **Google Auth Platform**. Tap **Get started**.
   - App name: `Creator Desk`
   - User support email: your email
   - Audience: **External**
   - Contact email: your email
   - Agree to the terms and tap **Create**.
4. Open **Data Access** (or **Scopes**) and tap **Add or remove scopes**. Add these two, then save:
   - `https://www.googleapis.com/auth/youtube.force-ssl`
   - `https://www.googleapis.com/auth/yt-analytics.readonly`
5. Open **Audience**. Under **Test users** tap **Add users** and add your own Google email.
6. Open **Clients** (or **Credentials**), tap **Create client** (or **Create credentials, OAuth client ID**).
   - Application type: **Web application**
   - Name: `Creator Desk`
   - Authorized redirect URI: `https://YOUR-APP.onrender.com/auth/callback`
   - Use your real Render address. It must match exactly. Your app shows it for you: on the sign-in page, open **Setting up sign-in?**
   - Tap **Create**, then copy the **Client ID** and **Client secret**.
7. In Render, open your service, then **Environment**, and add these:

| Key | Value |
| --- | --- |
| `GOOGLE_CLIENT_ID` | the Client ID |
| `GOOGLE_CLIENT_SECRET` | the Client secret |
| `SESSION_SECRET` | any long random text, 30 characters or more |
| `ALLOWED_EMAILS` | your Google email |

Keep `YOUTUBE_API_KEY`. You can delete `ACCESS_CODE`, because Google sign-in replaces it.

8. Save. Render restarts. Open your app and tap **Sign in with Google**.
9. Google says **Google hasn't verified this app**. This is your own app, so tap **Advanced**, then **Go to Creator Desk (unsafe)**. Tick every box on the next screen and continue.

Only the emails in `ALLOWED_EMAILS` can get in. Several people can be listed, separated by commas.

## Part C. Stay signed in (recommended)

As far as I know, while the Google app is in **Testing**, Google signs you out about every 7 days. To stop that:

1. In Google Cloud, open **Audience**.
2. Tap **Publish app** and confirm.

You will keep seeing the "not verified" screen at sign-in, which is fine for an app only you use. Google limits unverified apps to 100 people.

## Part D. Switch on the free AI features (about 5 minutes)

The AI features use Google Gemini. Google offers a free tier, so you do not need a card.

1. Go to https://aistudio.google.com and sign in with your Google account.
2. Tap **Get API key**, then **Create API key**. Copy it.
3. In Render, open your service, then **Environment**, and add:

| Key | Value |
| --- | --- |
| `GEMINI_API_KEY` | the key you copied |

4. Save. Render restarts. Open **Create**. The "AI is not switched on" notes disappear.

Optional settings, only if you need them:

| Key | What it does |
| --- | --- |
| `GEMINI_MODEL` | Which Gemini model to use. The default is `gemini-2.5-flash`. If Google retires that name, the app tells you, and you put the new name here. |
| `AI_DAILY` | Most AI requests per day. Default 300. |
| `AI_PER_MIN` | Most AI requests per minute. Default 8. |

Keep the key only in Render. Never put it in GitHub.

### What the AI does

- **Write titles:** you describe the video. It reads what ranks for your topic and how you write, then writes titles with different grammar and shapes, so they fit the subject instead of a fixed template.
- **Judge this title:** it reads your actual title and scores it with reasons. The score is not based on length, numbers or capital letters.
- **Honest read (thumbnails):** it looks at the real picture and says what a viewer sees in the first second, what works and what to fix. The mechanical score stays for size, brightness and contrast.
- **Remix a winner:** pick any video that is working, from Trending, Research, Rivals or a pasted link. It works out why the video worked, then writes your own titles, a script outline and a thumbnail plan. It keeps the proven idea and structure, and writes new words, new examples and a different look. It does not copy the creator's script or thumbnail. Check that it is still yours before you publish.

### Limits worth knowing

- The AI cannot hear videos. YouTube gives no transcripts of other people's videos, so Remix works from the title, description, chapters, tags, length, numbers and the thumbnail picture.
- As far as I know, Google may use what you send on the free tier to improve its products. Do not paste private material.
- Free limits change. If you see "allowance is used up", wait a minute or until tomorrow.

---

## What things cost in YouTube units

You get 10,000 free units a day. The top of the app shows how many you have used.

| Action | Units |
| --- | --- |
| Keyword research | 102 |
| Find rivals | about 301 |
| Trending (everything) | 1 |
| Trending in your niche | about 100 for each phrase, up to 3 phrases, plus a few |
| Remix a video | 1 |
| Thumbnail score or Honest read of a video | 0 |
| Look up a channel | 3 |
| Open Home, Manage or comments | 1 to 4 |
| Save changes to a video | 51 |
| Upload a thumbnail | 51 |
| Post a comment reply | 51 |

Results are remembered for a while, so repeating a search costs nothing. The count resets at midnight Pacific time.

## Good to know

- **Views per hour:** this is the video's average since it was uploaded (views divided by hours live). It is a good guide to what is moving, not a live counter.
- **Titles:** without the AI key, the Title lab shows basic mechanical checks and what wins in your niche. With the key, it writes titles and judges them (Part D).
- **Trending region:** it starts on the US. Pick your country at the top of Trending; the app remembers it in your browser.
- **Thumbnail designer:** it works fully in your browser. The best look is a PNG of your face with the background removed. Any free background remover makes one.
- **Custom thumbnails:** YouTube only allows them on verified channels. If an upload is refused, verify your phone number in YouTube Studio.
- **Analytics delay:** YouTube's numbers run about 2 days behind.
- **Click-through rate:** it shows when YouTube provides it for your channel. If it says Not available, look in YouTube Studio under Reach.
- **Several channels:** the app uses the channel you pick on Google's sign-in screen.
- **Changing `SESSION_SECRET`:** this signs everyone out. Sign in again.
- **Free Render plan:** the app sleeps when idle, so the first load takes about a minute.
