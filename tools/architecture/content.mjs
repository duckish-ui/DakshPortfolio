// Text and diagrams for site/architecture.html. Edit here, then run: npm install && npm run build
//
// node:  id: [title, note, kind]   kind: code (default) | user | store | ext | key
// edge:  [from, to, label, "dashed" | "both" | "back"]  (back: dashed, arrow points at from)
// group: name: [node ids]
export default [
{
  id: "argus", name: "argus", tag: "team project · cal hacks 13.0",
  what: "catches rocket telemetry that passes every link check but isn't true.",
  diagrams: [
    { title: "one frame, from the rocket to an alert",
      alt: "A replayed Falcon 9 frame passes through an attacker that forges its values, then link checks, then a detector made of physics rules, a GRU and a 1D-CNN feeding alert logic, then a FastAPI server that feeds a console and TimescaleDB.",
      nodes: {
        src: ["falcon 9 replay", "10 frames a second"], atk: ["attacker", "forges values,\nfixes the crc"], l0: ["link checks", "crc, order, time"],
        l1: ["physics rules", "11 checks", "key"], l2: ["gru model", "predicts the\nnext frame"], l3: ["1d-cnn", "trained on\nforged flights"], al: ["alert logic", "needs repeated\nevidence"],
        api: ["fastapi server", "runs one\nlive flight"], ui: ["next.js console", "", "user"], db: ["timescaledb", "", "store"] },
      groups: { detector: ["l1", "l2", "l3", "al"] },
      edges: [["src","atk"],["atk","l0","1"],["l0","l1","2"],["l0","l2","2"],["l1","l3"],["l2","l3"],["l1","al"],["l2","al"],["l3","al"],["al","api","3"],["api","ui","4"],["api","db","5"]],
      steps: ["the attacker changes the numbers and recalculates the crc, so the frame looks valid.", "physics rules ask \"could a rocket do this?\" and the gru asks \"does this vehicle fly like this?\" the cnn looks for patterns left by past attacks.", "one odd frame isn't enough. physics and gru need 3 bad frames out of 5; the cnn needs 40 out of 50.", "alerts go to the console over a websocket. a slow browser loses old frames, never alerts.", "history is saved in batches, so a slow database can't hold up detection."] },
    { title: "scaling to 1,200 vehicles",
      alt: "Twelve hundred simulated vehicles are assigned by a hash to eight Kubernetes worker pods. The pods ask the Kubernetes API which pods are ready, and a report reads their metrics.",
      nodes: { v: ["1,200 vehicles", "simulated flights"], h: ["rendezvous hash", "vehicle to pod,\nsame in every pod", "key"], w0: ["pod 0", "~150 vehicles"], w1: ["pod 1", "~150 vehicles"], w7: ["pods 2 to 7", "~150 each"], k: ["kubernetes api", "", "ext"], m: ["load report", "speed, lag, alerts"] },
      edges: [["v","h","1"],["h","w0"],["h","w1"],["h","w7"],["k","h","2","dashed"],["w0","m","3"],["w1","m","3"],["w7","m","3"]],
      steps: ["each vehicle belongs to one pod, because its detector needs about a minute of that vehicle's history.", "every 2 seconds the pods check which pods are ready. if one dies, only its vehicles move.", "measured on a laptop cluster: about 12,000 frames a second, 115 of 115 attacks caught, 0 false alarms in a 60-second run."] }],
  why: [
    ["three detectors, not one model", "physics rules can explain themselves and need no attack examples. the models catch what rules miss.", "thresholds need calibrating for each type of vehicle."],
    ["a hash, not a queue or coordinator", "every pod works out who owns what on its own, so there's no middleman to fail.", "a vehicle that moves starts with an empty history."],
    ["cpu for one flight, gpu for a fleet", "one stream is faster on cpu. on a gpu, one batch of 16,384 streams takes about 16 ms.", "two ways to run the models, which must agree."]],
  next: ["save each vehicle's recent history outside the pod, so a move causes no blind minute.", "train a third-round attacker against the current detector to look for new gaps."]
},
{
  id: "guthealth", name: "guthealth",
  what: "finds foods linked to symptoms that show up hours or days later.",
  diagrams: [
    { title: "the whole system",
      alt: "A React app signs in with Auth0 and calls a FastAPI service, which stores records in PostgreSQL and queues jobs in Redis. A Celery worker runs the jobs, reads and writes PostgreSQL, and calls a language model. Outside apps send data by webhook.",
      nodes: { ui: ["react app", "", "user"], au: ["auth0", "", "ext"], hook: ["other apps", "send by webhook", "ext"], api: ["fastapi", "checks login,\nsaves records", "key"], db: ["postgresql", "5 tables", "store"], rq: ["redis", "job queue + cache", "store"], wk: ["celery worker", "runs the statistics"], ai: ["llm", "openai or groq", "ext"] },
      edges: [["ui","au","1"],["ui","api","2"],["hook","api"],["api","db","2"],["api","rq","3"],["rq","wk","4"],["wk","db","5"],["wk","ai","5","dashed"]],
      steps: ["the browser signs in with auth0 and gets a token.", "the api checks the token and saves the meal or symptom under that user's id.", "analysis is slow, so the api queues a job and replies right away.", "a worker picks the job up, and the browser checks back for the result.", "the worker reads the records, asks the llm for a summary if it can, and saves the report."] },
    { title: "inside one analysis",
      alt: "Ninety days of records are matched with meals from the 48 hours before each symptom, tested with 500 shuffles per food and corrected for many comparisons. A language model writes the summary, or a rule-based summary is used if it can't.",
      nodes: { a: ["90 days of records", "", "store"], b: ["match meals", "eaten up to 48 h\nbefore a symptom"], c: ["shuffle test", "500 shuffles\nper food", "key"], d: ["fdr correction", "fewer lucky hits"], e: ["llm summary", "sees totals only", "ext"], f: ["rule-based\nsummary", ""], g: ["saved report", "", "store"] },
      edges: [["a","b","1"],["b","c","2"],["c","d","3"],["d","e","4"],["d","f","no key or\ntoo little data","dashed"],["e","f","llm fails","dashed"],["e","g"],["f","g"]],
      steps: ["for each symptom, list everything eaten in the 48 hours before it.", "shuffle the pain scores 500 times. if chance often gives a gap this big, the food isn't suspicious.", "testing many foods finds some by luck, so the results are corrected for that.", "the llm sees only statistics, never notes or names. if it fails, a rule-based summary is used."] }],
  why: [
    ["a background worker", "the page stays quick while the statistics run.", "two more services to run: redis and the worker."],
    ["statistics decide, the llm explains", "results are repeatable, and the app still works when the llm is down.", "the backup summary is less detailed."],
    ["every query filters by owner", "asking for someone else's record returns \"not found\".", "each new query has to remember the filter."]],
  next: ["add postgres row-level security as a second guard, in case a query forgets the owner filter.", "group summary refreshes: today every saved meal or symptom queues its own job."]
},
{
  id: "pillpoint", name: "pillpoint",
  what: "a pill dispenser that keeps working offline and is built to never give a dose twice.",
  diagrams: [
    { title: "the whole system",
      alt: "An ESP32 dispenser keeps a plan and event queue in flash and syncs with an API. The API and a monitor share PostgreSQL. A sender delivers alerts to a webhook. A dashboard uses the API.",
      nodes: { fl: ["flash", "14-day plan +\nunsent events", "store"], esp: ["esp32", "decides when\nto dispense", "key"], api: ["express api", "typescript"], db: ["postgresql", "", "store"], mon: ["monitor", "every 30 s"], hook: ["slack or discord", "", "ext"], ui: ["dashboard", "doctor, patient,\ncaregiver", "user"] },
      groups: { dispenser: ["fl", "esp"] },
      edges: [["fl","esp","","both"],["esp","api","1","both"],["api","db","2","both"],["ui","api","3"],["db","mon","4"],["mon","hook","5"]],
      steps: ["every minute the dispenser uploads events and downloads the next 14 days of doses.", "each event has a unique number, so sending it again after a lost reply does nothing.", "a doctor edits the schedule. the dispenser gets it at the next sync.", "the monitor looks for late doses and silent dispensers.", "an alert is saved before it's sent, so a crash can't lose it."] },
    { title: "when the power cuts out mid-dose",
      alt: "When a dose is due the dispenser first saves it as handled, then runs the motors, counts the pills and reports it dispensed. After a power cut it sees the unfinished dose, reports it interrupted and alerts a person instead of repeating it.",
      nodes: { due: ["dose is due", ""], save: ["save \"handled\"", "written to flash", "key"], run: ["run the motors", ""], cnt: ["count the pills", "ultrasonic sensor"], ok: ["report dispensed", ""], re: ["restart", "handled, but\nnot finished"], al: ["alert a person", "never repeat\nthe dose"] },
      edges: [["due","save","1"],["save","run","2"],["run","cnt"],["cnt","ok","3"],["run","re","power cut","dashed"],["re","al","4","dashed"]],
      steps: ["the clock reaches a dose in the saved plan. no internet needed.", "\"handled\" is saved before the motors move.", "the sensor counts the pills and the result is queued for upload.", "after a power cut it can't know how many pills fell, so it asks a person rather than guess."] }],
  why: [
    ["risk a missed dose, not a double one", "a person can fix a missed dose after an alert. nobody can take back a double.", "some doses need a person to check."],
    ["the device decides, the server plans", "doses still happen when wi-fi is down.", "an offline dispenser may follow an old plan until it syncs."],
    ["\"unconfirmed\" is not \"missed\"", "if the dispenser is offline, calling a dose missed could lead someone to give it twice.", "one more state to explain."]],
  next: ["run the new firmware on the real dispenser. so far it's tested in code and in a simulator (0 repeats in 2,400 doses).", "add a battery-backed clock, so it can dispense after a power cut without waiting for wi-fi."]
},
{
  id: "quittogether", name: "quittogether",
  what: "a quit-smoking app with a coach that cites its sources.",
  diagrams: [
    { title: "one message to quitbot",
      alt: "A message is checked for crisis language on the phone first. A crisis gets a fixed reply with 988. Otherwise the question is turned into numbers, matched with passages stored on the phone, and answered by Gemini with citations, or with a disclaimer when nothing matches.",
      nodes: { u: ["your message", "", "user"], c: ["crisis check", "on the phone", "key"], h: ["fixed reply", "988 and 911"], e: ["embedding", "gemini turns it\ninto numbers", "ext"], s: ["search on phone", "189 passages\nfrom nih/nci", "store"], g: ["gemini", "uses only the\n4 best passages", "ext"], a: ["cited answer", ""], d: ["gemini", "no sources,\n+ disclaimer", "ext"] },
      edges: [["u","c","1"],["c","h","crisis"],["c","e","2"],["e","s","3"],["s","g","4"],["g","a"],["s","d","no match","dashed"]],
      steps: ["crisis messages get a fixed reply and are never sent to the llm.", "other questions are turned into a list of numbers that captures their meaning.", "the phone compares those numbers with 189 stored passages. no server needed.", "gemini answers from the best 4 and cites them. fact coverage went from 87% to 98% on 46 test questions."] },
    { title: "timing a craving nudge",
      alt: "Check-ins are saved in Firestore. With consent they are exported to train a model in Python, which is converted to TFLite and shipped in the app. On the phone, 14 features from a check-in are scored and a high score shows a nudge.",
      nodes: { ci: ["check-in", "craving, mood,\ntrigger", "user"], fs: ["firestore", "", "store"], ft: ["14 features", ""], tf: ["tflite model", "scores risk\non the phone", "key"], nu: ["nudge", "at most one\nevery 6 hours"], tr: ["train in python", "logistic\nregression"], ex: ["export", "must match\npython"] },
      groups: { "laptop": ["tr", "ex"] },
      edges: [["ci","ft","1"],["ft","tf","2"],["tf","nu","3"],["ci","fs"],["fs","tr","with consent","dashed"],["tr","ex"],["ex","tf","4","dashed"]],
      steps: ["a check-in becomes 14 numbers, such as time of day and hours since the last craving.", "the model scores them on the phone, with no server involved.", "a high score offers to open quitbot.", "status: the pipeline is built and tested, and is waiting for enough real check-ins to train on. until then the app shows no nudges."] }],
  why: [
    ["search and scoring on the phone", "no server to pay for, and scoring a check-in never waits on a network call.", "new passages or a new model need an app update."],
    ["a fixed crisis list before the llm", "instant, works offline, and easy to test.", "it misses indirect wording."],
    ["a simple model first", "logistic regression suits small data and converts exactly to the phone.", "it can't learn combinations, such as alcohol plus evening."]],
  next: ["move gemini calls behind a server-side proxy, so the api key isn't inside the app.", "add a second crisis check for indirect wording, tested on messages it has never seen."]
},
{
  id: "drift-st", name: "drift-st · nasa", tag: "team of 3",
  what: "finds unusual readings in a large citizen-science temperature dataset.",
  diagrams: [
    { title: "from raw readings to a short review list",
      alt: "716 thousand rows are cleaned and scaled, a 7,500-row sample is reduced with PCA, UMAP and t-SNE, the three are scored, PCA wins, and three outlier detectors flag 93 rows for review.",
      nodes: { d: ["globe dataset", "716k rows,\n65 columns", "store"], p: ["clean + scale", ""], s: ["sample", "7,500 rows"], a: ["pca", "to 2-d", "key"], b: ["umap", "to 2-d"], c: ["t-sne", "to 2-d"], k: ["compare", "k-means,\n3 scores"], o: ["3 detectors", "isolation forest,\ndbscan, gmm"], r: ["93 rows to review", "", "user"] },
      edges: [["d","p","1"],["p","s","2"],["s","a"],["s","b"],["s","c"],["a","k","3"],["b","k","3"],["c","k","3"],["k","o","pca wins"],["o","r","4"]],
      steps: ["fill gaps and put every column on the same scale.", "work on a random sample, because t-sne is slow on large data.", "three methods each squeeze the columns down to 2. cluster each result and score it three ways. pca won all three.", "a row is flagged if any of the three detectors finds it unusual."] }],
  why: [
    ["pca over umap and t-sne", "best on all three scores, fast, and you can see which columns matter.", "it only captures straight-line relationships."],
    ["flag if any detector agrees", "each one spots a different kind of odd reading.", "more false alarms than requiring two to agree."]],
  next: ["run the winning setup on all 716k rows. the 93 come from the sample.", "rank rows by how many detectors agree, so reviewers start with the clearest ones."]
},
{
  id: "rainfall", name: "rainfall forecasting · gmu assip",
  what: "compares a neural network with boosted trees for predicting the next rainfall reading.",
  diagrams: [
    { title: "two models, one forecast",
      alt: "Weather station readings are split by date. An LSTM and an XGBoost model each predict the next reading, and a combiner merges them into one forecast.",
      nodes: { d: ["houston airport", "133k readings", "store"], t: ["split by date", "train to 2022,\ntest 2023 on", "key"], l: ["lstm", "last 30 readings"], x: ["xgboost", "24 past readings\n+ calendar"], m: ["combiner", "merges both"], f: ["forecast", "rain in mm", "user"] },
      edges: [["d","t","1"],["t","l","2"],["t","x","3"],["l","m","4"],["x","m","4"],["m","f"]],
      steps: ["split by date, never at random, so a model can't learn from the future.", "the lstm reads the sequence. heavy rain counts 5 times more in training, because most readings are zero.", "xgboost gets the past values as columns, plus hour, weekday, month and year.", "a third model learns how to merge the two predictions."] }],
  why: [
    ["two very different models", "one reads a sequence and one reads columns, so merging them is worth testing.", "two pipelines to keep in step."],
    ["extra weight on heavy rain", "otherwise \"no rain\" is almost always a safe guess.", "training favors storms over light rain."]],
  next: ["give the combiner its own validation year, separate from the years used to score it.", "add humidity, pressure and radar. past rainfall alone can't see a storm coming."]
},
{
  id: "liftlog", name: "liftlog", tag: "team of 2 · i built the backend",
  what: "a gym tracker for workouts, streaks and personal records.",
  diagrams: [
    { title: "the whole system",
      alt: "The browser keeps the workout in progress. Requests go through a login check to pages and API routes, which use Prisma to reach Postgres. The wger exercise library is copied into Postgres when the app is built.",
      nodes: { b: ["browser", "keeps the workout\nin progress", "user"], m: ["login check", "signed cookie", "key"], p: ["pages", "rendered on\nthe server"], a: ["api routes", "check input\nand owner"], o: ["prisma", ""], db: ["neon postgres", "", "store"], w: ["wger api", "exercise library", "ext"] },
      groups: { "vercel": ["m", "p", "a", "o"] },
      edges: [["b","m","1"],["b","a","2"],["m","p","1"],["p","o"],["a","o","3"],["o","db"],["db","w","4","back"]],
      steps: ["opening a page checks the signed cookie first, or sends you to log in.", "the workout stays in the browser until you finish, so a reload loses nothing.", "saving checks the input and the owner, then writes the workout and its sets together.", "about 970 exercises are copied in when the app is built, so search doesn't depend on wger."] }],
  why: [
    ["a signed cookie, not stored sessions", "no database lookup to know who you are.", "a stolen cookie works until it expires (30 days)."],
    ["copy the exercise library", "fast search that works when wger is down.", "new exercises appear only after a new build."]],
  next: ["store sessions, so \"log out everywhere\" is possible.", "calculate dashboard totals in sql, so they stay fast after years of workouts."]
},
{
  id: "internship-radar", name: "internship-radar",
  what: "watches public internship lists and tells me about new ones.",
  diagrams: [
    { title: "the whole system",
      alt: "A Node server checks three public lists every five minutes, compares them with a JSON file of ids it has seen, and pushes new jobs to the browser, which shows a notification.",
      nodes: { a: ["simplify", "", "ext"], b: ["vansh", "", "ext"], c: ["empluzzed", "", "ext"], s: ["node server", "checks every\n5 minutes", "key"], f: ["state.json", "ids already seen", "store"], u: ["dashboard", "+ notification", "user"], t: ["windows task", "restarts it\nif it stops"] },
      edges: [["a","s"],["b","s","1"],["c","s"],["s","f","2"],["s","u","3"],["t","s","4","dashed"]],
      steps: ["fetch all three lists at once. if one is down, its last listings stay up.", "an id that isn't in the file is new.", "the server pushes new jobs to the open page, so there's no refreshing.", "a scheduled task restarts the server within 10 minutes."] }],
  why: [
    ["a json file, not a database", "one user and one writer. nothing to install.", "it wouldn't work with two servers."],
    ["server-sent events, not websockets", "messages only go one way, and browsers reconnect by themselves.", "the page can't talk back on the same connection."]],
  next: ["host it, so it keeps checking while the laptop is off.", "merge the same job when two lists carry it. today it shows up twice."]
}];
