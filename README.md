# Creator Desk

Your own YouTube growth toolkit, with live data and control of your channel.

**Finding your way around:** the menu on the left lists every section once, in three groups. **Overview:** Home, Assistant. **Discover:** Ideas, Research, Trending, Rivals. **Work:** Studio, Manage, Planner. Settings, the theme switch and Sign out are at the bottom. The arrow at the top shrinks the menu to icons, and the app remembers your choice. On a phone, tap the menu button at the top left. Tools inside a section are the tabs at the top of that section.

**Every tool works where you are.** Nothing sends you to another page to finish a job. In **Manage**, tap Edit on a video and you get six tabs (Details, Titles, Description, Optimize, Thumbnail, Doctor) that work on that video right there. Each tool appears once. The only buttons that open another section are the Assistant's, because opening tools is its job, and the **Remix** buttons on video lists, which open the Remix workspace.

- **Home:** subscribers, views, watch time, click-through rate, traffic sources, top videos, best time to post, a plain-language channel coach, a **compare card** (this period against the one before, for 7, 28 or 90 days, with the Shorts and long-video split when YouTube returns it), **AI insights** that must quote the numbers they rest on, and a **Next up** card from your Planner. You can pick your own start and end dates for the compare card (3 to 365 days). **Your topics compared** groups your videos by shared title words and shows how each topic does against your usual views a day. It groups by words, not meaning.
- **Assistant:** a chat that knows your channel. It can open the right tool with the fields already filled in (new script, plan a month, research, trending, optimize, Planner, Studio, thumbnails, Manage). It only moves you around and fills boxes. It never changes anything on YouTube.
- **Ideas:** your **channel profile** (niche, sub-niches, audience, formats, voice, what to avoid; you can edit all of it and your notes win), then an idea engine that uses real evidence: what is trending, hidden gems from small channels, related searches, your rivals and your own videos. Every idea shows why, what it is based on, a confidence level, and whether it looks low-competition. Ideas that repeat a published, saved, rejected or scripted one are removed. You can save, reject, restore, develop into a script, or add to the Planner. The **idea bank** keeps them (saved, developed, new, rejected) and is searchable. **Remix a winner** lives here too.
- **Research:** keyword research for any country with views per hour and per minute, a tag builder, a score for every top-10 thumbnail, and how old the top videos are. The **keyword explorer** lists a hundred or more related searches for free, and you can score up to five of them.
- **Trending:** what is moving in any country or category in three views: **Right now**, **Last hour** and **Last 24 hours**. It shows fast-rising videos, rising keywords, trending hashtags, hidden gems, and the best day and hour to post. Every video is marked **Short** or **Long**. Tick "Update automatically" to refresh while the page is open.
- **Rivals:** finds channels like yours by itself, with their recent uploads and how fast each one is moving. Each rival also shows a publishing pattern from its recent uploads: uploads a week, its most common day, the share of Shorts and words that keep coming back.
- **Studio:** five tabs. **Script** writes a full spoken script (hook, sections with visuals and on-screen text, ending, thumbnail idea and titles) from your idea or from trending, and every script is saved as a project. Each part (hook, a section, ending) has its own **Rewrite** button that changes only that part. **Scene plan** turns a script into a numbered scene list with a "look" guide (the bible) and one editable AI-video prompt per scene. You can edit, rebuild the prompt, regenerate a scene, add a scene after, remove, or reorder. It makes prompts only. It does not make a video. **Thumbnails** makes AI thumbnails (four concepts, make an image, another version, edit in words, score it, download, or put it on one of your videos after a second confirming press) and checks a thumbnail you already have. **Titles** and **Description** are the writing tools. **Optimize** scores and rewrites title, description and tags.
- **Manage:** edit a video's title, description, tags and thumbnail on YouTube, check how it shows in search, score its thumbnail, and reply to comments (comments can become ideas). **Diagnose** reads your analytics for one video. **Check the video itself** sends the video and its retention curve to the AI for what is wrong inside it. **Audit** checks all your videos and lists the weakest first. The editor has tabs for Details, Titles, Description, Optimize, Thumbnail and Doctor. The suggestions in those tabs have a **Use in this video** button that fills the Details fields, and nothing is saved to YouTube until you press Save and confirm.
- **Planner:** a board with seven stages from idea to published, with dates, move buttons, a Next 7 days list, links to the script, and **Plan my month** that proposes a calendar from your profile and ideas, without repeating what is already planned. You tick which proposals to add.
- **Settings:** default country, which Trending view opens first, a check of what is connected (sign-in, YouTube key, analytics, AI text, AI images), **Export** and **Import backup**, **Test image service**, and a button to clear everything the app saved in your browser.

**Where your work is kept:** your profile, ideas, scripts, scene plans, planner and chat are always saved in this browser. When a database is connected (Part E), they are also saved there a moment after each change, so another device or browser shows the same work. If two devices both changed things, the app combines them and keeps both sides. Use **Settings, Export backup** now and then either way. AI images are not stored; download the ones you want.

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
| `GEMINI_IMAGE_MODEL` | Which Gemini model makes thumbnail images. Default `gemini-2.5-flash-image`. |
| `GROQ_API_KEY` | Optional free backup writer. Used when Gemini runs out of its free allowance. |
| `GROQ_MODEL` | Which Groq model writes. Default `llama-3.3-70b-versatile`. Change it if Groq retires that name. |
| `OPENROUTER_API_KEY` | Optional second free backup writer. |
| `OPENROUTER_MODEL` | Which OpenRouter model writes. Default `openrouter/free`. A name ending in `:free` also works. |
| `CF_TEXT_MODEL` | Which Cloudflare model writes when the Cloudflare keys are set. Default `@cf/meta/llama-3.3-70b-instruct-fp8-fast`. |
| `IMAGE_DAILY` | Most AI images per day. Default 40. |
| `IMAGE_PER_MIN` | Most AI images per minute. Default 6. |

Keep the key only in Render. Never put it in GitHub.

### What the AI does

- **Write titles:** you describe the video. It reads what ranks for your topic and how you write, then writes titles with different grammar and shapes, so they fit the subject instead of a fixed template.
- **Judge this title:** it reads your actual title and scores it with reasons. The score is not based on length, numbers or capital letters.
- **Honest read (thumbnails):** it looks at the real picture and says what a viewer sees in the first second, what works and what to fix. The mechanical score stays for size, brightness and contrast.
- **Optimize (title, description and tags):** you paste or write a title, description and tags (or open a video in Manage and tap **Optimize for search**). It reads the real top 10 for your main keyword and the searches people type, then gives each part a strength score from 1 to 100 with the reasons, and suggests better versions with their own scores. Suggested titles come in different shapes. Tags are built from what the ranking videos use and carry a tick when real data backs them. Your own chapters and links are kept exactly. Nothing is saved to YouTube until you tap **Put in the video editor**, read it, and press Save to YouTube yourself. The score is a comparison with what ranks today. It is not YouTube's own score, and nothing can promise a rank. Without the AI key you still get evidence-based scores and tags, and the new titles and description are switched off.
- **Description writer:** you give the title and what happens in the video. It writes a description that opens with what search shows first, then chooses 3 to 5 hashtags. It looks at the hashtags that fast videos are using right now (your niche, or everywhere) and keeps only the ones that genuinely fit your video. The ones it skips are listed with a reason. Your own chapters and links are added exactly as you type them, so nothing is invented. In **Manage**, open a video and tap **Write description (AI)** to start from what is already there. When you are happy, tap **Put in the video editor**, read it, and press Save to YouTube yourself.
- **Remix a winner:** pick any video that is working, from Trending, Research, Rivals or a pasted link. It works out why the video worked, then writes your own titles, a script outline and a thumbnail plan. It keeps the proven idea and structure, and writes new words, new examples and a different look. It does not copy the creator's script or thumbnail. Check that it is still yours before you publish.

- **Channel profile and Ideas:** the profile is built from your own videos and your notes. Ideas are written only from evidence the app supplies (trending, gems, related searches, rivals, your videos). Each idea lists what it rests on. An idea with no evidence is marked low confidence.
- **Scene plan:** each scene has a visual prompt written for an AI video tool of your choice. Prompts keep the same characters and look from the bible. The app does not generate video.
- **AI thumbnails:** everything is made by AI (there is no hand-made designer). You describe the video, pick one of four concepts, then get a real image that you can change in words, score and download. **The image AI designs the lettering as part of the picture.** There are no word controls and nothing is laid over the picture. Each concept comes with a title, an optional subtitle, a place for them and a free-form lettering design chosen for that subject (it can be cinematic, clean, hand-drawn, playful or minimal, whatever suits the subject). All of it is written into the description box as one sentence you can read and edit: `Text in the picture: the title "THE FALL OF MAN", with a smaller subtitle "WHY PARADISE WAS LOST" on a glowing plaque under it, designed as part of the artwork itself and not a flat overlay, in this lettering style...`. Press **Make the image** and the image AI draws the scene and the lettering together, lit by the same light. If you write the description yourself, the AI first chooses the title, subtitle and lettering design and adds that sentence for you (1 extra AI request). Untick **Put a few words in the picture** for a picture with no text. Under every picture the app says which service drew it and which words it was asked to write. If Gemini leaves the words out, **No words showing? Add them** makes a new copy where the app writes them (plain lettering, and it says so).
**Which image service matters a lot here.** Designed lettering like this needs a strong Gemini image model. The default `gemini-2.5-flash-image` writes short text reasonably, and `GEMINI_IMAGE_MODEL=gemini-3-pro-image` (Nano Banana Pro) is described by Google as the one for accurate text rendering. I could not confirm from Google's page whether it has a free allowance, so test it. The free **Cloudflare** service cannot design lettering. When only Cloudflare can draw, the app asks it for a picture with an empty spot and adds plain words, and it tells you so. In **Manage**, open a video, go to its **Thumbnail** tab and the picture goes straight onto that video after a second confirming press. **Some free Gemini keys have no image allowance.** Use Settings, **Test image service**, and see "Free image service from Cloudflare" below if it says no.
- **Planner, Assistant and Insights:** one AI request each. Insights without quoted numbers are dropped.

### Limits worth knowing

- AI scores and ratings are judgements. They are not measured data and not YouTube's own numbers. Nothing here can promise a click-through rate or a ranking.
- Repeat checking compares words, not meaning. A new idea that says the same thing in very different words may get through.

- The AI cannot hear videos. YouTube gives no transcripts of other people's videos, so Remix works from the title, description, chapters, tags, length, numbers and the thumbnail picture.
- As far as I know, Google may use what you send on the free tier to improve its products. Do not paste private material.
- Free limits change. If you see "allowance is used up", wait a minute or until tomorrow.

---

### Free image service from Cloudflare (optional, about 5 minutes)

Use this if your Gemini key cannot make images. The app tries Gemini first and moves to Cloudflare when Gemini cannot or has run out.

1. Make a free account at cloudflare.com and sign in.
2. Copy your **Account ID**. It is shown on the right side of the dashboard home page for your account.
3. Open **My Profile, API Tokens, Create Token**. Choose the **Workers AI** template, create the token, and copy it once. Treat it like a password.
4. In Render, open your service, then **Environment**, and add two settings: `CF_ACCOUNT_ID` (your Account ID) and `CF_API_TOKEN` (the token). Save. Render restarts by itself.
5. In Creator Desk open Settings and press **Test image service**.

Optional settings: `CF_IMAGE_MODEL` (default is the FLUX schnell model) and `CF_IMAGE_DAILY` (how many images the app allows itself a day, default 40).

Honest limits: I could not test this against the real Cloudflare. As far as I know the free plan gives a daily allowance that resets, and a thumbnail-size picture uses more of it than a tiny test picture, so expect dozens of images a day, not hundreds. "Change it in words" is approximate on Cloudflare because the picture is redrawn from the description plus your change.

---

## Backup writing AIs (when Gemini says the allowance is used up)

Gemini's free writing allowance is small. Add any of these free backups in Render, Environment. The app tries Gemini first and moves to a backup only when Gemini refuses. Pictures are not affected.
1. **Groq** (fast, no card): make an account at console.groq.com, open **API Keys**, create a key, add it as `GROQ_API_KEY`.
2. **OpenRouter** (many free models): make an account at openrouter.ai, create a key, add it as `OPENROUTER_API_KEY`.
3. **Cloudflare** (you may already have this for images): `CF_ACCOUNT_ID` and `CF_API_TOKEN` also let the app write text. The token needs Workers AI permission.

Settings, **Connections** shows the backups the app can see. Backups write plain text only, so anything that needs the AI to look at a picture or a video still uses Gemini. Free limits change often, so check each provider's own page.

## Part E. Save your work in a Neon database (about 3 minutes)

If you connected a Neon database to Render, the app finds it by itself.

1. In Render, open your service, then **Environment**. Look for a setting named `DATABASE_URL`. If your Neon link used another name such as `POSTGRES_URL` or `NEON_DATABASE_URL`, that works too.
2. Upload `server.js`, `index.html`, **`package.json` and `package-lock.json`** to GitHub. The database needs the two package files, or the app will say the database add-on is missing.
3. Render rebuilds. Open **Settings** in the app. The **Saved work** note should say your work is saved in this browser and in your database, and the connections list shows **Database: Connected**.

The app makes its own table the first time (`cd_store`), so there is nothing to set up in Neon. It stores one row for your account, which holds your whole workspace as text. It is tiny, well inside Neon's free plan. Your first visit copies what is already in this browser into the database.

In Settings, **Clear this browser's copy** only clears this browser, and the next visit loads your work back from the database. **Delete my saved work from the database** removes it for good and asks twice.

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
| Write a script | 0, or about 100 if it looks at what ranks. 1 AI request |
| Check the video itself | 1 AI request (saved for 6 hours). A 10-minute video uses a lot of the free Gemini allowance, so expect only a handful a day |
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
| Ideas | 1 YouTube unit and 1 AI request (about 100 more if it also reads your niche's trending) |
| Channel profile, scene plan, one scene, a script part, Planner, Assistant, Home insights, thumbnail concepts | 0 YouTube units. 1 AI request each |
| Make or edit an AI thumbnail | 0 YouTube units. 1 image request each |
| Home compare card | 0 YouTube units. A few Analytics calls (saved for 30 minutes) |

Results are remembered for a while, so repeating a search costs nothing. Automatic updates use units too: a refresh of Right now costs 1, and of Last hour or Last 24 hours about 101, so leave them off if you are close to the limit. My niche is never refreshed by itself. The count resets at midnight Pacific time.

## Good to know

- **Short or Long:** YouTube does not tell apps which videos are Shorts. Creator Desk marks a video as a Short when it is up to 3 minutes long, which is a good guess and not a certainty. A 2-minute normal video can be marked Short.
- **Hashtags:** they come from the titles and descriptions of the videos in the list, so they show what is being used, not what is guaranteed to work. Off-topic hashtags can hurt, which is why the writer skips ones that do not fit.
- **Views per hour:** this is the video's average since it was uploaded (views divided by hours live). It is a good guide to what is moving, not a live counter.
- **Titles:** without the AI key, the Title lab shows basic mechanical checks and what wins in your niche. With the key, it writes titles and judges them (Part D).
- **Country:** set your default in Settings. It is used by Research, Optimize and Trending, and the app remembers it in your browser.
- **Last hour and Last 24 hours:** these show new uploads in that time ranked by views so far. YouTube does not let apps list older videos that are suddenly taking off, so a video from last week will not appear here. Numbers in the last hour are small and change fast.
- **Check the video itself:** this depends on Google's Gemini being able to open a YouTube link, which I could not test from my side. If it fails you will see a clear message, and pasting the text works as a fallback. Times can be off by a few seconds, and the reasons given for viewers leaving are informed guesses.
- **Diagnose this video:** it needs a video that is at least 3 days old, because YouTube's numbers run about 2 days behind. Click-through rate shows only when YouTube provides it. It compares with your last 90 days, so a channel with little history gets weaker comparisons. It shows what happened. It does not promise that a fix will work.
- **Strength scores (1 to 100):** each score is split into parts you can open, so you can see what to fix. They compare your text with what ranks today. They are not YouTube's own score.
- **Custom thumbnails:** YouTube only allows them on verified channels. If an upload is refused, verify your phone number in YouTube Studio.
- **Analytics delay:** YouTube's numbers run about 2 days behind.
- **Click-through rate:** it shows when YouTube provides it for your channel. If it says Not available, look in YouTube Studio under Reach.
- **Several channels:** the app uses the channel you pick on Google's sign-in screen.
- **Changing `SESSION_SECRET`:** this signs everyone out. Sign in again.
- **Free Render plan:** the app sleeps when idle, so the first load takes about a minute.
- **Shorts and long split:** it uses an Analytics field I could not test. If YouTube does not return it, the compare card says so in plain words.
- **What the app cannot show:** new versus returning viewers and audience demographics, because YouTube does not give them to apps this way.
- **Putting a thumbnail on a video:** it needs a verified channel and costs 51 units. It always asks for a second press.

## Build record

**Done and tested against pretend Google, YouTube and Gemini (not against the real ones):** sign-in, Home with compare and insights, Assistant, Ideas with profile and idea bank, Research, Trending (three views), Rivals, Studio (Script, Scene plan, Thumbnails with AI images, Titles, Description, Optimize), Manage (edit, Diagnose, Check the video itself, Audit, comments), Planner, Settings with backup and import.

**Not built or limited:** no real video generation (scene prompts only); no new-versus-returning or demographic data; repeat checking is by words, not meaning; AI images depend on your Gemini key plan; data is saved in the browser, and also in your Neon database when `DATABASE_URL` is set; the Shorts and long split is unverified.

**Depends on:** Google sign-in keys (Part B), YouTube key, Gemini key (Part D) for every AI feature, and a key plan that allows images for AI thumbnails.

**Changed on your request (latest round):** the hand-made thumbnail designer was removed so everything is AI; tools no longer send you to other pages; the look was redone as one design system (calm dark and light themes, one blue accent, a "you are here" bar, underline tabs, sentence-case labels).

**Also added and not yet tested live:** Cloudflare as a second free image service; custom date range on Home; "Your topics compared"; rival publishing patterns; "Start from" on the Script tab (saved ideas and planner cards). All of these passed my browser checks against pretend services only.
