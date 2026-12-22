# Creator Desk

Your own YouTube growth toolkit, with live data and control of your channel.

**Finding your way around:** the menu on the left lists every section once: Home, Research, Trending, Rivals, Create and Manage, with Settings, the theme switch and Sign out at the bottom. The arrow at the top of the menu shrinks it to icons, and the app remembers your choice. On a phone, tap the menu button at the top left. Tools inside a section (for example the six tools in Create) are the tabs at the top of that section.

- **Home:** your subscribers, views, watch time, click-through rate, traffic sources, top videos, best time to post, and a plain-language channel coach.
- **Research:** keyword research for any country, with views per hour and per minute, a tag builder, a score for every top-10 thumbnail, and how old the top videos are (old videos that still rank are a sign of a gap). The **keyword explorer** lists a hundred or more related searches for free, and you can score up to five of them to see which are the easiest to win.
- **Trending:** what is moving in any country or category, in three views: **Right now**, **Last hour** and **Last 24 hours**. It shows fast-rising videos, rising keywords, **trending hashtags**, hidden gems from small channels, and the best day and hour to post. Every video is marked **Short** or **Long**, and you can filter the lists. Tick "Update automatically" to refresh while the page is open.
- **Create:** a title lab, a thumbnail designer, video ideas, **Optimize** (see below), a **description writer**, and **Remix a winner**.
- **Manage:** edit a video's title, description, tags and thumbnail on YouTube, check how a video will show in search, score its thumbnail, and reply to comments. Comments can be turned into video ideas. **Diagnose this video** reads your own analytics for one video and compares it with your channel's usual numbers: how much of it people watch, how often they click it, how much comes from search, whether views have stopped or are picking up, and how many viewers subscribe. It lists the biggest problem first, and each one has a button that opens the fitting tool. The **Audit** tab checks all your videos at once, lists the weakest first, and flags pairs of videos that chase the same search.
- **Rivals:** finds channels like yours by itself, shows their recent uploads and how fast each one is moving.
- **Settings:** your default country, which Trending view opens first, a check of what is connected (sign-in, YouTube key, analytics, AI), and a button to clear what the app saved in your browser.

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
- **Optimize (title, description and tags):** you paste or write a title, description and tags (or open a video in Manage and tap **Optimize for search**). It reads the real top 10 for your main keyword and the searches people type, then gives each part a strength score from 1 to 100 with the reasons, and suggests better versions with their own scores. Suggested titles come in different shapes. Tags are built from what the ranking videos use and carry a tick when real data backs them. Your own chapters and links are kept exactly. Nothing is saved to YouTube until you tap **Put in the video editor**, read it, and press Save to YouTube yourself. The score is a comparison with what ranks today. It is not YouTube's own score, and nothing can promise a rank. Without the AI key you still get evidence-based scores and tags, and the new titles and description are switched off.
- **Description writer:** you give the title and what happens in the video. It writes a description that opens with what search shows first, then chooses 3 to 5 hashtags. It looks at the hashtags that fast videos are using right now (your niche, or everywhere) and keeps only the ones that genuinely fit your video. The ones it skips are listed with a reason. Your own chapters and links are added exactly as you type them, so nothing is invented. In **Manage**, open a video and tap **Write description (AI)** to start from what is already there. When you are happy, tap **Put in the video editor**, read it, and press Save to YouTube yourself.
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
| Keyword explorer (list of related searches) | 0 |
| Keyword explorer, score one search | about 101 |
| Optimize a title, description and tags | about 101 and 1 AI request (saved for 12 hours, so a repeat is free) |
| Audit all my videos | about 5 to 8 |
| Diagnose one video | 1 (saved for 30 minutes) |
| Trending, Last hour or Last 24 hours | about 101 |
| Find rivals | about 301 |
| Trending (everything) | 1 |
| Trending in your niche | about 100 for each phrase, up to 3 phrases, plus a few |
| Remix a video | 1 |
| Description writer with niche hashtags | about 100 (0 if you already opened My niche on Trending) |
| Description writer with everywhere hashtags | 1 (0 if you already opened Trending) |
| Thumbnail score or Honest read of a video | 0 |
| Look up a channel | 3 |
| Open Home, Manage or comments | 1 to 4 |
| Save changes to a video | 51 |
| Upload a thumbnail | 51 |
| Post a comment reply | 51 |

Results are remembered for a while, so repeating a search costs nothing. Automatic updates use units too: a refresh of Right now costs 1, and of Last hour or Last 24 hours about 101, so leave them off if you are close to the limit. My niche is never refreshed by itself. The count resets at midnight Pacific time.

## Good to know

- **Short or Long:** YouTube does not tell apps which videos are Shorts. Creator Desk marks a video as a Short when it is up to 3 minutes long, which is a good guess and not a certainty. A 2-minute normal video can be marked Short.
- **Hashtags:** they come from the titles and descriptions of the videos in the list, so they show what is being used, not what is guaranteed to work. Off-topic hashtags can hurt, which is why the writer skips ones that do not fit.
- **Views per hour:** this is the video's average since it was uploaded (views divided by hours live). It is a good guide to what is moving, not a live counter.
- **Titles:** without the AI key, the Title lab shows basic mechanical checks and what wins in your niche. With the key, it writes titles and judges them (Part D).
- **Country:** set your default in Settings. It is used by Research, Optimize and Trending, and the app remembers it in your browser.
- **Last hour and Last 24 hours:** these show new uploads in that time ranked by views so far. YouTube does not let apps list older videos that are suddenly taking off, so a video from last week will not appear here. Numbers in the last hour are small and change fast.
- **Diagnose this video:** it needs a video that is at least 3 days old, because YouTube's numbers run about 2 days behind. Click-through rate shows only when YouTube provides it. It compares with your last 90 days, so a channel with little history gets weaker comparisons. It shows what happened. It does not promise that a fix will work.
- **Strength scores (1 to 100):** each score is split into parts you can open, so you can see what to fix. They compare your text with what ranks today. They are not YouTube's own score.
- **Thumbnail designer:** it works fully in your browser. The best look is a PNG of your face with the background removed. Any free background remover makes one.
- **Custom thumbnails:** YouTube only allows them on verified channels. If an upload is refused, verify your phone number in YouTube Studio.
- **Analytics delay:** YouTube's numbers run about 2 days behind.
- **Click-through rate:** it shows when YouTube provides it for your channel. If it says Not available, look in YouTube Studio under Reach.
- **Several channels:** the app uses the channel you pick on Google's sign-in screen.
- **Changing `SESSION_SECRET`:** this signs everyone out. Sign in again.
- **Free Render plan:** the app sleeps when idle, so the first load takes about a minute.

## Part E. Save your work permanently (new, about 5 minutes)

Render's free plan wipes the server's files on every restart, so projects, ideas, scripts and plans need a database outside Render.

1. Create a free account at neon.com and make a project.
2. Copy the connection string (it starts with `postgresql://`).
3. In Render open your service, then **Environment**, and add `DATABASE_URL` with that string. Do not put it on GitHub.
4. Redeploy. The tables are created automatically. Settings then shows "Saved permanently".

Without `DATABASE_URL` the app still works, but everything you create is kept in memory and is lost when the server restarts. A banner says so.

## What is new in this version

- **Niche**: reads your real videos and writes a channel profile you can correct. Every other feature uses it.
- **Ideas**: ideas grounded in your profile, real YouTube search suggestions, optionally the videos that already rank, and your tracked rivals. Anything too close to your past videos, saved, rejected or earlier ideas is filtered out (by meaning when the embedding model is available, by word overlap otherwise).
- **Video Studio**: research (Google Search grounded), script sized to the length you choose, a continuity bible, scene by scene prompts you can edit, reorder and regenerate, then titles, description and tags written from the real script.
- **Thumbnails**: concepts, real AI image generation, plain-language edits, 1280x720 export under 2 MB, and (with your approval) setting a thumbnail on a live video.
- **Planner**: board from idea to published, plus a suggested week or month.
- **Assistant**: one assistant that answers from your saved workspace and can open tools or start projects.
- **Home, Explain my numbers**: the AI reads the figures already on the page and quotes them as evidence.

### Optional settings (Render, Environment)

| Name | What it does | Default |
| --- | --- | --- |
| `IMAGE_MODEL` | Gemini image model used for thumbnails | `gemini-2.5-flash-image` |
| `IMAGE_DAILY` | Image generations allowed per day on this server | 30 |
| `EMBED_MODEL` | Model that compares ideas by meaning | `gemini-embedding-001` |
| `DEDUP_COSINE` | How alike two ideas must be to count as duplicates | 0.86 |
| `AI_PER_MIN`, `AI_DAILY` | Server-side caps on AI requests | 8, 300 |

Google decides which models your free key may use and how many requests it gets. If a model name stops working, the app shows Google's message; set a current model name in the table above.

### Honest limits

- No video generation service is connected, so Video Studio produces prompts, not video.
- AI scores and assessments are judgements, never predictions of views or ranking.
- Search volume and keyword difficulty are not shown, because no reliable free source exists.
