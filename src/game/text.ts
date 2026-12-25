/** Everything the game says on screen, once per language. [Square brackets] mark keyboard keys. */
export const LANGUAGES = ["ne", "en"] as const;
export type Language = (typeof LANGUAGES)[number];
export type Words = Record<Language, string>;

const en = {
  newsTitle: "What's new", newsOk: "Got it",
  news: [["Ride with friends", "Make a room, send the link, and race up to eight together."], ["Endless mode", "Ride through Nepal, place after place, until something stops you."], ["Over the edge", "Kick riders and cops into the river or off the cliff."], ["Cops chase everyone", "They go after the other riders too, not only you."], ["No escape", "The cop who knocks you down comes to arrest you."], ["Fairer crashes", "Vehicles you have passed can't knock you down. Fallen bikes only bounce you."]],
  records: "Best times", steer: "Steer", brake: "Brake", punch: "Punch or weapon", kick: "Kick", pause: "Pause", runTouch: "Steer to dodge riders",
  touch: [["◀ ▶", "Steer"], ["●", "Brake"], ["Speed", "the bike goes by itself"]],
  play: "Play", settings: "Settings", back: "Back", resume: "Resume", restart: "Restart", quit: "Quit race", again: "Race again", menu: "Menu", retry: "Retry",
  paused: "Paused", failed: "Couldn't load the game art", loading: "Loading", loadingGame: "Loading the game", raceView: "Race view", routeMap: "Route map",
  fullScreen: "Full screen", exitFullScreen: "Exit full screen", best: "Best", notSaved: "Progress won't be saved in this browser",
  language: "Language", sound: "Sound", voices: "Voices", effects: "Effects", music: "Music", difficulty: "Difficulty", fromNext: "From your next race",
  controls: [["[W] [S] or [↑] [↓]", "Go / brake"], ["[A] [D] or [←] [→]", "Steer"], ["[Space]", "Punch / weapon"], ["[Enter]", "Kick"], ["Off the bike", "hold [W] or [↑] to run"], ["[Esc]", "Pause"], ["[F]", "Full screen"]],
  jokes: ["Go slowly, the tea is still hot.", "Honk all you like, the cow isn't listening.", "Don't overtake, there's a jam up there too.", "Wear the helmet, fix your hair later.", "“I'll be there in five minutes!”"],
  m: "m", km: "km", kmh: "km/h", rpm: "RPM ×1000", neutral: "N", rs: "Rs",
  stamina: "Stamina", bike: "Bike", you: "You", fists: "Fists", lathi: "Lathi", chain: "Chain", umbrella: "Umbrella",
  first: "You're first!", ahead: "Rider ahead", behind: "Rider behind", next: "Next place", police: "Police", down: "down", beside: "Beside you!", away: "away",
  count: ["3", "2", "1"], go: "GO!", lookOut: "Look out behind!", keepLeft: "Roadblock! Keep left", keepRight: "Roadblock! Keep right", edge: { lake: "The lake!", river: "The river!", cliff: "The cliff!" }, slide: "Landslide! Keep left", gravel: "gravel", snow: "snow", tar: "good road", wind: "Wind",
  maps: "Choose a road", otherMaps: "Other maps", ride: "Ride", distance: "Distance", rough: "Difficulty", of: "of", noBest: "Not ridden yet", hurry: "Police! Hurry!",
  ouch: "Ouch!", starting: "Kick-starting…", dying: "Come on, start!", run: "Run to your bike!", runHelp: "Hold [W] or [↑] to run faster, [A] [D] to dodge riders", lastCrash: "one more crash kills it",
  time: "Time", dnf: "Did not finish", newBest: "New best!", prize: "Prize", purse: "Purse", finePaid: "Fine paid", noFine: "Nothing in your purse to fine. Lucky you.",
  modes: "How will you ride?", endless: "Endless", endlessWhat: "Ride through Nepal until something stops you.", levels: "Levels", levelsWhat: "Six roads, one finish line each.", longest: "Longest trip", longestTrips: "Longest trips", noTrip: "No trip yet", placesReached: "Places reached", welcome: ["Welcome to ", ""], rideAgain: "Ride again",
  friends: "With friends", friendsWhat: "Race each other over the internet, up to eight together.",
  online: {
    title: "Ride with friends", name: "Your name", make: "Make a room", code: "Room code", join: "Join", or: "or", room: "Room", copy: "Copy link", copied: "Copied!", share: "Share", invite: "Send the link to your friends.",
    host: "Host", free: "Free", rider: "Your rider", road: "Road", before: "Previous road", after: "Next road", rivals: "Computer riders", on: "On", off: "Off", start: "Start race", waitHost: "The host starts the race.",
    racing: "A race is on", nextOne: "You ride in the next one.", connecting: "Connecting…", ready: "Waiting for everyone…", home: "You're home! Waiting for the rest…", back: "Back on the road in", away: "Connection lost. Trying again…",
    goesOn: "The race goes on. The computer rides for you meanwhile.", leave: "Leave", toRoom: "Back to the room", computer: "computer", reload: "Reload", taken: "Someone else just took that rider.",
    lost: "No connection", lostWhy: "The race server can't be reached. Endless and Levels still work.",
    no: { gone: ["Room closed", "It has ended, or the code is wrong."], full: ["Room full", "Eight people are in it already."], version: ["New version", "Reload the page to ride with friends."], busy: ["No room free", "Every room is taken. Try again in a few minutes."], taken: ["", ""] },
  },
  won: "You won", places: ["2nd place", "3rd place", "4th place", "5th place", "6th place", "7th place", "8th place"],
  busted: "Busted", drowned: { lake: "Lost in Phewa Lake", river: "Lost in the Trishuli", cliff: "Over the cliff", bridge: "Off the bridge" }, crushed: "Run over", wrecked: "Bike wrecked",
  tryTop3: "Finish in the top 3 to win prize money.", drownedWhy: { lake: "The lake keeps the bike. Stay off the left bank.", river: "The river keeps the bike. Stay off the left edge.", cliff: "It is a long way down. Brake before the bend, not in it.", bridge: "The rail only stops a gentle nudge. Slow down before the bridge." }, crushedWhy: "Too many riders went over you on foot. Dodge them, and watch who you annoy.", wreckedWhy: "It wouldn't start again. Five hard crashes finish a bike.",
  shouts: {
    punch: ["WHACK!", "SMACK!", "BAM!"], kick: ["THUD!", "BOOT!"], weapon: ["CRACK!", "CLANG!"], crash: ["Ouch!", "Oh no!", "CRASH!"], steal: ["It's mine!"], jump: ["Woohoo!"], roadblock: ["STOP!"], alarm: ["COPS!"], heat: ["Hey, stop!"], splash: ["SPLASH!"], fall: ["AAAAH!"], slide: ["LANDSLIDE!"],
    bump: ["BUMP!", "Hey!"], cheer: ["Hooray!", "Oh yes!", "Ha ha ha!", "Got them!"], start: ["VROOM!"], stall: ["Won't start!"], lead: ["First!"], nearmiss: ["Phew!", "So close!", "Whoa!"], rain: ["Rain! Slippery road!"], runover: ["Flattened!", "Out of my way!"], trample: ["Run over!", "Ouch!"],
    dog: ["WOOF!", "GRRR!", "WOOF WOOF!"], tiger: ["ROAR!"], rhino: ["RHINO!"], bite: ["CHOMP!", "Get off!"], yelp: ["YELP!", "Shoo!"],
  } as Record<string, string[]>,
};
export type Text = typeof en;

const ne: Text = {
  newsTitle: "नयाँ के छ?", newsOk: "बुझेँ",
  news: [["साथीहरूसँग दौड", "कोठा बनाऊ, लिङ्क पठाऊ, अनि आठ जनासम्म एकसाथ दौड।"], ["अनन्त यात्रा", "केहीले नरोकुन्जेल ठाउँ-ठाउँ हुँदै नेपाल यात्रा गर।"], ["किनाराबाट तल", "सवार र प्रहरीलाई लातले हानेर नदी वा भीरमा खसाल।"], ["प्रहरी सबैको पछि", "अब प्रहरीले तिमीलाई मात्र होइन, अरू सवारलाई पनि लखेट्छ।"], ["उम्कन गाह्रो", "तिमीलाई लडाउने प्रहरी नै पक्रन आउँछ।"], ["कम लडिन्छ", "उछिनिसकेको गाडीले लडाउँदैन। लडेको बाइकमा ठोक्किँदा उफ्रिन्छौ मात्र।"]],
  records: "कीर्तिमान", steer: "मोड्ने", brake: "ब्रेक", punch: "मुक्का वा हतियार", kick: "लात", pause: "रोक", runTouch: "सवार छल्न मोड",
  touch: [["◀ ▶", "मोड्ने"], ["●", "ब्रेक"], ["गति", "बाइक आफैँ दौडिन्छ"]],
  play: "सुरु गर", settings: "सेटिङ", back: "फर्क", resume: "जारी राख", restart: "फेरि सुरु", quit: "दौड छाड", again: "फेरि दौड", menu: "मेनु", retry: "फेरि प्रयास",
  paused: "एकछिन!", failed: "खेलका चित्र खुलेनन्", loading: "खुल्दैछ", loadingGame: "खेल खुल्दैछ", raceView: "दौडको दृश्य", routeMap: "बाटोको नक्सा",
  fullScreen: "पूरा स्क्रिन", exitFullScreen: "पूरा स्क्रिनबाट निस्क", best: "उत्कृष्ट", notSaved: "यो ब्राउजरमा प्रगति बचत हुँदैन",
  language: "भाषा", sound: "ध्वनि", voices: "आवाज", effects: "प्रभाव", music: "सङ्गीत", difficulty: "कठिनाइ", fromNext: "अर्को दौडदेखि",
  controls: [["[W] [S] वा [↑] [↓]", "अगाडि / ब्रेक"], ["[A] [D] वा [←] [→]", "मोड्ने"], ["[Space]", "मुक्का / हतियार"], ["[Enter]", "लात"], ["बाइकबाट खसे", "दौडिन [W] वा [↑]"], ["[Esc]", "रोक्ने"], ["[F]", "पूरा स्क्रिन"]],
  jokes: ["बिस्तारै जानुहोस्, चिया तातै छ।", "हर्न बजाउनुहोस्, गाईले सुन्दैन।", "ओभरटेक नगर्नुहोस्, अगाडि पनि जाम छ।", "हेलमेट लगाउनुहोस्, कपाल पछि मिलाउनुहोस्।", "पाँच मिनेटमा पुग्छु!"],
  m: "मि", km: "किमि", kmh: "किमि/घण्टा", rpm: "आरपीएम ×१०००", neutral: "न", rs: "रु",
  stamina: "तागत", bike: "बाइक", you: "तिमी", fists: "मुक्का", lathi: "लाठी", chain: "साङ्लो", umbrella: "छाता",
  first: "तिमी पहिलो!", ahead: "अगाडिको सवार", behind: "पछाडिको सवार", next: "अर्को ठाउँ", police: "प्रहरी", down: "ढले", beside: "छेउमै!", away: "टाढा",
  count: ["३", "२", "१"], go: "जाऊँ!", lookOut: "हट! पछाडि हेर!", keepLeft: "अवरोध! बायाँ लाग", keepRight: "अवरोध! दायाँ लाग", edge: { lake: "ताल! ताल!", river: "नदी! नदी!", cliff: "भीर! भीर!" }, slide: "पहिरो! बायाँ लाग", gravel: "ग्राभेल", snow: "हिउँ", tar: "राम्रो बाटो", wind: "हावा",
  maps: "बाटो छान", otherMaps: "अरू बाटो", ride: "दौड सुरु", distance: "दूरी", rough: "कठिनाइ", of: "/", noBest: "अझै दौडेको छैन", hurry: "प्रहरी! छिटो!",
  ouch: "ऐया!", starting: "स्टार्ट गर्दै…", dying: "ए, स्टार्ट हो न!", run: "बाइकतिर दौड!", runHelp: "छिटो दौडिन [W] वा [↑], सवार छल्न [A] [D]", lastCrash: "अब एक ठक्करमा सकिन्छ",
  time: "समय", dnf: "पुगेन", newBest: "नयाँ कीर्तिमान!", prize: "पुरस्कार", purse: "थैली", finePaid: "जरिवाना", noFine: "थैली खाली, जरिवाना लागेन। भाग्यमानी!",
  modes: "कसरी दौडने?", endless: "अनन्त यात्रा", endlessWhat: "केहीले नरोकुन्जेल नेपाल यात्रा।", levels: "तहहरू", levelsWhat: "छवटा बाटो, हरेकको एउटै अन्त्य।", longest: "सबैभन्दा लामो यात्रा", longestTrips: "सबैभन्दा लामा यात्रा", noTrip: "अझै यात्रा गरेको छैन", placesReached: "पुगेका ठाउँ", welcome: ["", "मा स्वागत छ"], rideAgain: "फेरि यात्रा",
  friends: "साथीहरूसँग", friendsWhat: "इन्टरनेटबाट एकअर्कासँग दौड, एकसाथ आठ जनासम्म।",
  online: {
    title: "साथीहरूसँग दौड", name: "तिम्रो नाम", make: "कोठा बनाऊ", code: "कोठाको कोड", join: "भित्र जाऊ", or: "वा", room: "कोठा", copy: "लिङ्क कपी गर", copied: "कपी भयो!", share: "पठाऊ", invite: "साथीहरूलाई लिङ्क पठाऊ।",
    host: "घरबेटी", free: "खाली", rider: "तिम्रो सवार", road: "बाटो", before: "अघिल्लो बाटो", after: "अर्को बाटो", rivals: "कम्प्युटरका सवार", on: "छन्", off: "छैनन्", start: "दौड सुरु गर", waitHost: "घरबेटीले दौड सुरु गर्छ।",
    racing: "दौड चल्दैछ", nextOne: "अर्को दौडमा तिमी पनि दौडिन्छौ।", connecting: "जोडिँदैछ…", ready: "सबैलाई पर्खँदै…", home: "तिमी पुग्यौ! अरूलाई पर्खँदै…", back: "बाटोमा फर्कन बाँकी", away: "इन्टरनेट टुट्यो। फेरि जोड्दै…",
    goesOn: "दौड रोकिँदैन। त्यतिन्जेल कम्प्युटरले चलाउँछ।", leave: "छोडेर जाऊ", toRoom: "कोठामा फर्क", computer: "कम्प्युटर", reload: "फेरि खोल", taken: "त्यो सवार भर्खरै अर्कैले लियो।",
    lost: "इन्टरनेट जोडिएन", lostWhy: "दौडको सर्भर भेटिएन। अनन्त यात्रा र तहहरू भने चल्छन्।",
    no: { gone: ["कोठा बन्द भयो", "कोठा सकियो, वा कोड मिलेन।"], full: ["कोठा भरियो", "भित्र आठ जना पुगिसके।"], version: ["नयाँ संस्करण", "साथीहरूसँग दौडन पेज फेरि खोल।"], busy: ["कोठा खाली छैन", "सबै कोठा भरिएका छन्। केही मिनेटपछि फेरि हेर।"], taken: ["", ""] },
  },
  won: "सडकको राजा!", places: ["दोस्रो स्थान", "तेस्रो स्थान", "चौथो स्थान", "पाँचौँ स्थान", "छैटौँ स्थान", "सातौँ स्थान", "आठौँ स्थान"],
  busted: "पक्राउ!", drowned: { lake: "फेवामा डुब्यो!", river: "त्रिशूलीमा डुब्यो!", cliff: "भीरबाट खस्यो!", bridge: "पुलबाट खस्यो!" }, crushed: "कुल्चियो!", wrecked: "बाइक सकियो!",
  tryTop3: "पुरस्कार पाउन पहिलो तीनमा पर्नुपर्छ।", drownedWhy: { lake: "बाइक तालले लग्यो। बायाँ किनारबाट टाढै बस।", river: "बाइक नदीले लग्यो। बायाँ किनारबाट टाढै बस।", cliff: "भीर धेरै गहिरो छ। घुम्ती आउनुअघि नै ब्रेक लगाऊ।", bridge: "रेलिङले हल्का धक्का मात्र थाम्छ। पुल आउनुअघि बिस्तारै चलाऊ।" }, crushedWhy: "धेरै सवारले कुल्चे। छल्न सिक, र कसलाई रिस उठाउँछौ हेर।", wreckedWhy: "बाइक फेरि स्टार्ट भएन। पाँच ठूला ठक्करमा बाइक सकिन्छ।",
  shouts: {
    punch: ["ढ्याप!", "चटाक!", "भुस्स!"], kick: ["धड्याम!", "ढ्याङ!"], weapon: ["ठ्वाक!", "ढ्याङ!"], crash: ["ऐया!", "आम्मै!", "लौ मर्‍यो!"], steal: ["मेरो भयो!"], jump: ["हुर्रे!"], roadblock: ["रोक्!"], alarm: ["मामा आयो!"], heat: ["ए रोक!"], splash: ["छप्ल्याङ्!"], fall: ["आआआ!"], slide: ["पहिरो आयो!"],
    bump: ["ठ्याक!", "ओइ!"], cheer: ["हुर्रे!", "यस्तो पो!", "हाहाहा!", "जित्यौँ!"], start: ["भ्रुम!"], stall: ["स्टार्ट भएन!"], lead: ["पहिलो!"], nearmiss: ["जोगियो!", "झन्डै!", "उफ्!"], rain: ["पानी पर्‍यो! बाटो चिप्लो!"], runover: ["पेलियो!", "बाटो छोड!"], trample: ["कुल्चियो!", "ऐया!"],
    dog: ["भौ भौ!", "भुक्!", "ङ्यार्र!"], tiger: ["बाघ आयो!"], rhino: ["गैंडा आयो!"], bite: ["टोक्यो!", "छोड्!"], yelp: ["क्याइँ!", "भाग्!"],
  },
};
export const TEXT: Record<Language, Text> = { ne, en };

export const digits = (l: Language, v: string | number) => (l === "ne" ? String(v).replace(/\d/g, (d) => "०१२३४५६७८९"[Number(d)]) : String(v));
export const metres = (m: number, l: Language = "en") => digits(l, m < 1000 ? `${Math.round(m)} ${TEXT[l].m}` : `${(m / 1000).toFixed(1)} ${TEXT[l].km}`);
/** The name of a rider, place or map. */
export const nameIn = (l: Language, x: { name: string; nepali: string }) => (l === "ne" ? x.nepali : x.name);
