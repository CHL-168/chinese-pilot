// 華語備課通：原作（Gemini Canvas 版）的程式為主體，後台改接 Supabase
// 修改處以「[平台]」標註；其餘維持原作程式碼
import '@tabler/icons-webfont/dist/tabler-icons.min.css'
import { loadApi } from './api/index.js'
import { initPlatform } from './platform.js'
import { initDeck } from './deck.js'
import { initAudio, textKey } from './audio.js'
import { initOral } from './oral.js'
import { initTTS, VOICES } from './tts.js'

{
/* ---------- icons (Tabler Icons, MIT) ---------- */
const ICONS=Object.fromEntries("abc aerial-lift air-balloon alarm alert-triangle ambulance analyze apple archery-arrow armchair arrows-exchange arrows-shuffle arrows-split automatic-gearbox award axe baby-bottle baby-carriage backhoe backpack baguette ball-american-football ball-baseball ball-basketball ball-bowling ball-football ball-tennis ball-volleyball balloon bandage barbell basket basket-bolt basket-cancel basket-check basket-code basket-cog basket-discount basket-dollar basket-down basket-exclamation basket-heart basket-minus basket-pause basket-pin basket-plus basket-question basket-search basket-share basket-star basket-up basket-x bat bath battery-automotive beach bed beer bell bike bleach bleach-chlorine bleach-no-chlorine bone book book-2 books bottle bow bowl bowl-chopsticks bowl-spoon bowling brain bread briefcase brush bubble-tea bug building building-airport building-arch building-bank building-bridge building-broadcast-tower building-burj-al-arab building-carousel building-castle building-church building-circus building-cog building-community building-cottage building-estate building-factory building-fortress building-hospital building-lighthouse building-minus building-monument building-mosque building-pavilion building-plus building-skyscraper building-stadium building-store building-tunnel building-warehouse building-wind-turbine buildings bulb bulldozer burger bus bus-stop butterfly cactus cake cake-roll calculator calendar calendar-event camera camper campfire candy cane cannabis car car-crane car-crash car-garage car-suv car-turbine carambola caravan cards carrot cash cash-banknote cash-register cat certificate chalkboard charging-pile check checklist checkup-list cheese chef-hat cherry chess chess-bishop chess-king chess-knight chess-queen chess-rook chevron-left chevron-right christmas-tree cliff-jumping clipboard-text clock clock-hour-3 clock-hour-4 clothes-rack cloud cloud-bolt cloud-cancel cloud-check cloud-code cloud-cog cloud-dollar cloud-down cloud-exclamation cloud-fog cloud-heart cloud-minus cloud-pause cloud-pin cloud-plus cloud-question cloud-rain cloud-search cloud-share cloud-snow cloud-star cloud-storm cloud-up cloud-x clover coffee coin coin-bitcoin coin-euro coin-monero coin-pound coin-rupee coin-yen coin-yuan coins comet compass confetti cooker cookie copy crane credit-card credit-card-pay credit-card-refund cricket crutches cup curling deer dental device-laptop device-mobile diaper dice disabled disc-golf discount dna dog dog-bowl door download drone droplet dumpling e-passport ear egg egg-cracked egg-fried eggs elevator emergency-bed empathize engine eye eye-off eye-table eyeglass face-mask fall feather fence ferry file-text file-type-pdf filter firetruck first-aid-kit fish fish-bone flag flag-2 flame flare flask flip-flops flower forklift friends garden-cart gas-station ghost gift gift-card glass glass-champagne glass-cocktail glass-full glass-gin globe golf grain grill grill-fork grill-spatula growth hammer hand-click hand-finger hand-finger-down hand-finger-left hand-finger-right hand-grab hand-little-finger hand-love-you hand-middle-finger hand-move hand-ring-finger hand-sanitizer hand-stop hand-three-fingers hand-two-fingers hanger haze headphones heart heart-broken heart-rate-monitor heartbeat helicopter helicopter-landing helmet help help-circle hierarchy-2 home home-2 home-bolt home-cancel home-check home-cog home-dollar home-dot home-down home-eco home-edit home-exclamation home-hand home-heart home-infinity home-link home-minus home-move home-plus home-question home-ribbon home-search home-share home-shield home-signal home-spark home-star home-stats home-up home-x horse-toy hospital hourglass ice-cream ice-skating id-badge info-circle ironing ironing-steam jacket joker jump-rope karate kayak key ladder lamp language layout-list leaf lemon letter-case list-check list-numbers lollipop lungs mail man map map-2 map-pin masks-theater massage maximize meat medal medicine-syrup meeple melon message message-circle messages meteor michelin-bib-gourmand michelin-star michelin-star-green microphone microscope microwave milk milkshake mist mood-angry mood-annoyed mood-bitcoin mood-boy mood-check mood-cog mood-confuzed mood-crazy-happy mood-cry mood-dollar mood-edit mood-empty mood-happy mood-heart mood-kid mood-look-down mood-look-left mood-look-right mood-look-up mood-minus mood-nerd mood-nervous mood-neutral mood-pin mood-plus mood-puzzled mood-sad mood-sad-dizzy mood-sad-squint mood-search mood-share mood-sick mood-silence mood-sing mood-smile mood-smile-beam mood-smile-dizzy mood-spark mood-surprised mood-tongue mood-tongue-wink mood-unamused mood-up mood-wink mood-wrrr mood-x mood-xd moon moon-stars moped motorbike mountain movie mug mushroom music notebook notes nurse old olympics package pacman palette paper-bag parachute parking paw pencil pepper perfume phone phone-call photo physotherapist piano pick pig pig-money pill pills ping-pong pizza plane plane-arrival plane-departure plane-inflight plane-tilt plant plant-2 play-basketball play-card play-card-a play-card-j play-card-k play-card-q play-card-star play-football play-handball play-volleyball player-pause player-play player-stop plug plus podium poker-chip pool prescription presentation pumpkin-scary puzzle question-mark rainbow razor razor-electric receipt receipt-bitcoin receipt-euro receipt-pound receipt-yen receipt-yuan recycle refresh repeat rings ripple road robot rocket roller-skating rollercoaster rosette-discount rosette-discount-check route ruler run sailboat salad salt sausage school scissors scooter scooter-electric scoreboard scuba-diving scuba-diving-tank scuba-mask search seedling settings ship shirt shirt-sport shoe shopping-bag shopping-bag-check shopping-bag-discount shopping-bag-edit shopping-bag-exclamation shopping-bag-heart shopping-bag-minus shopping-bag-plus shopping-bag-search shopping-bag-x shopping-cart shopping-cart-bolt shopping-cart-cancel shopping-cart-check shopping-cart-code shopping-cart-cog shopping-cart-dollar shopping-cart-down shopping-cart-exclamation shopping-cart-heart shopping-cart-minus shopping-cart-pause shopping-cart-pin shopping-cart-plus shopping-cart-question shopping-cart-search shopping-cart-share shopping-cart-star shopping-cart-up shopping-cart-x shovel sign-right skateboard skateboarding ski-jumping skull sleigh smart-home smoking smoking-no snowflake soccer-field sock sofa soup sparkles speakerphone speedboat spider sport-billard stairs stairs-down stairs-up star steering-wheel stethoscope storm stretching submarine sun sun-high sun-low sun-moon sun-wind sunglasses sunrise sunset swimming sword swords tag tag-minus tag-plus tag-starred tags tank target target-arrow teapot temperature temperature-celsius temperature-fahrenheit temperature-minus temperature-plus tent thermometer tic-tac ticket tie tir tools tools-kitchen tools-kitchen-2 tornado tournament tower track tractor traffic-lights train transaction-dollar transaction-euro transaction-pound transaction-yen transaction-yuan transfer-in transfer-out trash treadmill tree trees trekking trolley trophy truck truck-delivery truck-loading truck-return ufo umbrella upload user user-check user-circle users users-group uv-index vaccine vaccine-bottle video virus virus-search volume walk wall wallet wash wash-dry wash-dry-a wash-dry-dip wash-dry-f wash-dry-flat wash-dry-hang wash-dry-p wash-dry-shade wash-dry-w wash-dryclean wash-eco wash-gentle wash-hand wash-press wash-tumble-dry waterpolo wheat wheelchair whirl wind window wiper wiper-wash woman world wrecking-ball writing x yoga zeppelin zoom-question".split(" ").map(n=>[n,1]));
for(const n of ['logout','send','user-plus','dice','key','layout-list','abc','maximize','eye','eye-off','help-circle','notes','bulb','download','home','book-2','users','users-group','school','chalkboard','checklist','plus','x','clock-hour-4','info-circle','chevron-left','chevron-right','player-play','volume','language'])ICONS[n]=1; // [平台] 平台介面用到的圖示
const CONTENT_ICONS=["aerial-lift", "air-balloon", "alarm", "ambulance", "apple", "archery-arrow", "armchair", "automatic-gearbox", "award", "axe", "baby-bottle", "baby-carriage", "backhoe", "backpack", "baguette", "ball-american-football", "ball-baseball", "ball-basketball", "ball-bowling", "ball-football", "ball-tennis", "ball-volleyball", "balloon", "bandage", "barbell", "basket", "basket-bolt", "basket-cancel", "basket-check", "basket-code", "basket-cog", "basket-discount", "basket-dollar", "basket-down", "basket-exclamation", "basket-heart", "basket-minus", "basket-pause", "basket-pin", "basket-plus", "basket-question", "basket-search", "basket-share", "basket-star", "basket-up", "basket-x", "bat", "bath", "battery-automotive", "beach", "bed", "beer", "bell", "bike", "bleach", "bleach-chlorine", "bleach-no-chlorine", "bone", "book", "books", "bottle", "bow", "bowl", "bowl-chopsticks", "bowl-spoon", "bowling", "brain", "bread", "briefcase", "brush", "bubble-tea", "bug", "building", "building-airport", "building-arch", "building-bank", "building-bridge", "building-broadcast-tower", "building-burj-al-arab", "building-carousel", "building-castle", "building-church", "building-circus", "building-cog", "building-community", "building-cottage", "building-estate", "building-factory", "building-fortress", "building-hospital", "building-lighthouse", "building-minus", "building-monument", "building-mosque", "building-pavilion", "building-plus", "building-skyscraper", "building-stadium", "building-store", "building-tunnel", "building-warehouse", "building-wind-turbine", "buildings", "bulb", "bulldozer", "burger", "bus", "bus-stop", "butterfly", "cactus", "cake", "cake-roll", "calculator", "calendar", "calendar-event", "camera", "camper", "campfire", "candy", "cane", "cannabis", "car", "car-crane", "car-crash", "car-garage", "car-suv", "car-turbine", "carambola", "caravan", "carrot", "cash", "cash-banknote", "cash-register", "cat", "certificate", "chalkboard", "charging-pile", "checkup-list", "cheese", "chef-hat", "cherry", "chess", "chess-bishop", "chess-king", "chess-knight", "chess-queen", "chess-rook", "christmas-tree", "cliff-jumping", "clock", "clock-hour-3", "clothes-rack", "cloud", "cloud-bolt", "cloud-cancel", "cloud-check", "cloud-code", "cloud-cog", "cloud-dollar", "cloud-down", "cloud-exclamation", "cloud-fog", "cloud-heart", "cloud-minus", "cloud-pause", "cloud-pin", "cloud-plus", "cloud-question", "cloud-rain", "cloud-search", "cloud-share", "cloud-snow", "cloud-star", "cloud-storm", "cloud-up", "cloud-x", "clover", "coffee", "coin", "coin-bitcoin", "coin-euro", "coin-monero", "coin-pound", "coin-rupee", "coin-yen", "coin-yuan", "coins", "comet", "compass", "confetti", "cooker", "cookie", "crane", "credit-card", "credit-card-pay", "credit-card-refund", "cricket", "crutches", "cup", "curling", "deer", "dental", "device-laptop", "device-mobile", "diaper", "dice", "disabled", "disc-golf", "discount", "dna", "dog", "dog-bowl", "door", "drone", "droplet", "dumpling", "e-passport", "egg", "egg-cracked", "egg-fried", "eggs", "elevator", "emergency-bed", "empathize", "engine", "eye-table", "eyeglass", "face-mask", "fall", "feather", "fence", "ferry", "firetruck", "first-aid-kit", "fish", "fish-bone", "flag", "flame", "flare", "flask", "flip-flops", "flower", "forklift", "friends", "garden-cart", "gas-station", "ghost", "gift", "gift-card", "glass", "glass-champagne", "glass-cocktail", "glass-full", "glass-gin", "globe", "golf", "grain", "grill", "grill-fork", "grill-spatula", "growth", "hammer", "hand-finger-down", "hand-finger-left", "hand-finger-right", "hand-grab", "hand-little-finger", "hand-love-you", "hand-middle-finger", "hand-move", "hand-ring-finger", "hand-sanitizer", "hand-stop", "hand-three-fingers", "hand-two-fingers", "hanger", "haze", "headphones", "heart", "heart-broken", "heart-rate-monitor", "heartbeat", "helicopter", "helicopter-landing", "helmet", "help", "home", "home-bolt", "home-cancel", "home-check", "home-cog", "home-dollar", "home-dot", "home-down", "home-eco", "home-edit", "home-exclamation", "home-hand", "home-heart", "home-infinity", "home-link", "home-minus", "home-move", "home-plus", "home-question", "home-ribbon", "home-search", "home-share", "home-shield", "home-signal", "home-spark", "home-star", "home-stats", "home-up", "home-x", "horse-toy", "hospital", "hourglass", "ice-cream", "ice-skating", "id-badge", "info-circle", "ironing", "ironing-steam", "jacket", "joker", "jump-rope", "karate", "kayak", "key", "ladder", "lamp", "language", "leaf", "lemon", "lollipop", "lungs", "mail", "man", "map", "map-pin", "massage", "meat", "medal", "medicine-syrup", "meeple", "melon", "message", "messages", "meteor", "michelin-bib-gourmand", "michelin-star", "michelin-star-green", "microphone", "microscope", "microwave", "milk", "milkshake", "mist", "mood-angry", "mood-annoyed", "mood-bitcoin", "mood-boy", "mood-check", "mood-cog", "mood-confuzed", "mood-crazy-happy", "mood-cry", "mood-dollar", "mood-edit", "mood-empty", "mood-happy", "mood-heart", "mood-kid", "mood-look-down", "mood-look-left", "mood-look-right", "mood-look-up", "mood-minus", "mood-nerd", "mood-nervous", "mood-neutral", "mood-pin", "mood-plus", "mood-puzzled", "mood-sad", "mood-sad-dizzy", "mood-sad-squint", "mood-search", "mood-share", "mood-sick", "mood-silence", "mood-sing", "mood-smile", "mood-smile-beam", "mood-smile-dizzy", "mood-spark", "mood-surprised", "mood-tongue", "mood-tongue-wink", "mood-unamused", "mood-up", "mood-wink", "mood-wrrr", "mood-x", "mood-xd", "moon", "moon-stars", "moped", "motorbike", "mountain", "movie", "mug", "mushroom", "music", "notebook", "nurse", "old", "olympics", "package", "pacman", "palette", "paper-bag", "parachute", "parking", "paw", "pencil", "pepper", "perfume", "phone", "phone-call", "photo", "physotherapist", "piano", "pick", "pig", "pig-money", "pill", "pills", "ping-pong", "pizza", "plane", "plane-arrival", "plane-departure", "plane-inflight", "plane-tilt", "plant", "plant-2", "play-basketball", "play-card", "play-card-a", "play-card-j", "play-card-k", "play-card-q", "play-card-star", "play-football", "play-handball", "play-volleyball", "plug", "podium", "poker-chip", "pool", "prescription", "pumpkin-scary", "question-mark", "rainbow", "razor", "razor-electric", "receipt", "receipt-bitcoin", "receipt-euro", "receipt-pound", "receipt-yen", "receipt-yuan", "recycle", "rings", "ripple", "road", "robot", "rocket", "roller-skating", "rollercoaster", "rosette-discount", "rosette-discount-check", "ruler", "run", "sailboat", "salad", "salt", "sausage", "school", "scissors", "scooter", "scooter-electric", "scoreboard", "scuba-diving", "scuba-diving-tank", "scuba-mask", "seedling", "ship", "shirt", "shirt-sport", "shoe", "shopping-bag", "shopping-bag-check", "shopping-bag-discount", "shopping-bag-edit", "shopping-bag-exclamation", "shopping-bag-heart", "shopping-bag-minus", "shopping-bag-plus", "shopping-bag-search", "shopping-bag-x", "shopping-cart", "shopping-cart-bolt", "shopping-cart-cancel", "shopping-cart-check", "shopping-cart-code", "shopping-cart-cog", "shopping-cart-dollar", "shopping-cart-down", "shopping-cart-exclamation", "shopping-cart-heart", "shopping-cart-minus", "shopping-cart-pause", "shopping-cart-pin", "shopping-cart-plus", "shopping-cart-question", "shopping-cart-search", "shopping-cart-share", "shopping-cart-star", "shopping-cart-up", "shopping-cart-x", "shovel", "sign-right", "skateboard", "skateboarding", "ski-jumping", "skull", "sleigh", "smart-home", "smoking", "smoking-no", "snowflake", "soccer-field", "sock", "sofa", "soup", "speedboat", "spider", "sport-billard", "stairs", "star", "steering-wheel", "stethoscope", "storm", "stretching", "submarine", "sun", "sun-high", "sun-low", "sun-moon", "sun-wind", "sunglasses", "sunrise", "sunset", "swimming", "sword", "swords", "tag", "tag-minus", "tag-plus", "tag-starred", "tags", "tank", "teapot", "temperature", "temperature-celsius", "temperature-fahrenheit", "temperature-minus", "temperature-plus", "tent", "thermometer", "tic-tac", "ticket", "tie", "tir", "tools", "tools-kitchen", "tools-kitchen-2", "tornado", "tournament", "tower", "track", "tractor", "traffic-lights", "train", "transaction-dollar", "transaction-euro", "transaction-pound", "transaction-yen", "transaction-yuan", "transfer-in", "transfer-out", "trash", "treadmill", "tree", "trees", "trekking", "trolley", "trophy", "truck", "truck-delivery", "truck-loading", "truck-return", "ufo", "umbrella", "user", "user-circle", "users", "uv-index", "vaccine", "vaccine-bottle", "video", "virus", "virus-search", "walk", "wall", "wallet", "wash", "wash-dry", "wash-dry-a", "wash-dry-dip", "wash-dry-f", "wash-dry-flat", "wash-dry-hang", "wash-dry-p", "wash-dry-shade", "wash-dry-w", "wash-dryclean", "wash-eco", "wash-gentle", "wash-hand", "wash-press", "wash-tumble-dry", "waterpolo", "wheat", "wheelchair", "whirl", "wind", "window", "wiper", "wiper-wash", "woman", "world", "wrecking-ball", "yoga", "zeppelin"];
const ic=(n,cls='')=>`<i class="ti ti-${ICONS[n]?n:'photo'} ico ${cls}" aria-hidden="true"></i>`;
const paintIcons=(root=document)=>root.querySelectorAll('[data-ic]').forEach(el=>{if(!el.dataset.done){el.innerHTML=ic(el.dataset.ic);el.dataset.done=1}});

/* ---------- pedagogy & modules ---------- */
const PED={
  tblt:{name:'任務教學法',en:'TBLT',line:'以「完成真實任務」為核心：意義優先、有資訊落差、有具體成果，語言形式在任務後才聚焦。',flow:'前任務 → 任務循環（執行・計畫・報告）→ 語言聚焦',
    rule:'依 Willis 三段流程：前任務（主題導入、任務示範、喚起詞彙與課文輸入）→ 任務循環（學生用自己的語言資源執行任務、計畫報告、向全班報告）→ 語言聚焦（分析任務中出現的形式並練習）。任務以意義為主、有落差（資訊／推理／意見）、有非語言的具體成果。詞彙、對話、課文模組放在前任務，句型模組放在語言聚焦。評量以任務成果與表現規準為主。'},
  clt:{name:'溝通教學法',en:'CLT',line:'以溝通能力為目標：資訊落差、選擇與回饋，配對與小組互動，流利先於正確。',flow:'情境輸入 → 有控制的練習 → 自由溝通活動',
    rule:'以溝通能力為目標：練習活動需具備資訊落差、說話者的選擇、對方的回饋三要件；使用接近真實的語料與情境；大量配對與小組互動；流利度先於正確度，錯誤於活動後再處理。各模組的練習步驟盡量改成配對或小組的資訊交換。評量放在真實情境中（選擇恰當回應、功能性表達）。'},
  cxg:{name:'聽說教學法',en:'ALM＋構式',line:'先聽懂、再說出：由老師提問發動，句型以構式（形式—意義配對）為單位，從機械操練走到有意義、再到溝通運用。',flow:'密集輸入 → 模仿與密集操練 → 回應式問答 → 交流與意義協商',
    rule:'聽說教學法結合構式理念（依 Brown《Teaching by Principles》的聽說六層次與外語環境的聽說教學原則）：'+
      '(1) 先聽懂、再說出；所有活動都由老師的「提問」發動。'+
      '(2) 聽力由下而上再整合：反應式（學生立即複述）→ 密集式（老師連續念 3–5 句同一構式的句子，學生複述，再追問細節確認語意，例：「哪一雙貴？」）→ 回應式（一問一答、課室指令、明知故問「你的意思是……嗎？」）→ 選擇式（聽前先給問題，抓人事時地物）→ 廣泛式（聽完先 2–3 人討論再全班核對，降低焦慮）→ 互動式。聽前固定提示「幾個人、什麼關係、在哪裡、做什麼」，聽完讓學生預測後續。'+
      '(3) 口說由機械到獨立：模仿式（簡短、可加快語速或誇張語氣，只練最典型的原型構式，變形結構暫緩）→ 密集式（階段一師生機械操練並即時修正；階段二生生在語境中完整問答）→ 回應式（先問課文人物的資訊，再問學生自己的資訊）→ 交流式（多輪對話與意義協商：學生卡住時老師用追問與線索當鷹架，引導說出完整句）。'+
      '(4) 構式：每個句型是形式—意義配對；操練就是替換構式的槽位（［］），先原型、後擴展；操練要從機械 → 有意義 → 溝通，不要只做脫離情境的反覆練習。'+
      '(5) 教師語言：正確、清楚、簡單、完整；老師說完整句，也要求學生回答完整句；固定課室指令（「請問……」＝要回答；「跟我說」加手勢＝要複述）。'+
      '(6) 活動前由老師和一位學生示範一輪；活動中老師走動巡視、補充詞彙、調整發話不均；整合聽說讀寫（例：資訊差拼圖閱讀後互相口頭轉述）。'+
      '(7) 漢字從第一課就呈現，學生熟悉後逐步拿掉拼音；初級緊跟教材的字形與讀音。'+
      '(8) 外語環境：教室是唯一語境，要把真實情境帶進教室；必要時簡短用母語說明抽象概念，但劃分母語解說與中文練習時段，不在同一句中夾雜母語。'+
      '評量看聽懂（指認、複述、回答）與說出（構式正確、完整句、流暢度）。'}
};
const MODS={
  warm:{name:'暖身導入',icon:'sparkles',steps:['引起動機','喚起舊經驗','說明學習目標與成果'],auto:1},
  vocab:{name:'詞彙教學',icon:'cards',desc:'呈現・理解檢查・練習・運用',steps:['呈現（形・音・義，用圖示、實物、情境或動作）','理解檢查（指認、是非、聽音選詞）','控制練習（搭配、量詞、詞語擴展）','情境運用（問答、造句）','回收複習']},
  dialogue:{name:'對話教學',icon:'messages',desc:'盲聽・再聽・跟讀・提問・結構・平行情境',steps:['情境導入與預測','盲聽抓大意（不看文本）','再聽抓細節（是非、選擇）','看文本聽與跟讀（語音、語調）','分層提問（事實→推論→個人）','會話結構分析（開啟、話輪、結束、言談標記）','角色扮演（替換）','平行情境運用（換地點、角色或目的）']},
  reading:{name:'課文教學',icon:'book',desc:'讀前・略讀・掃讀・精讀・結構・讀後',steps:['讀前預測（標題、圖片、背景知識）','略讀找主旨','掃讀找細節','精讀（段落大意、句子關係、連接詞）','篇章結構圖','讀後複述與仿寫']},
  cx:{name:'句型教學',icon:'puzzle',desc:'密集輸入・模仿・操練・問答・運用',steps:['密集輸入（同一構式 3–5 句，複述與追問）','注意形式與意義（原型在先）','模仿與機械操練（槽位替換）','有意義的問答（課文資訊→個人資訊）','溝通運用與意義協商']},
  task:{name:'任務活動',icon:'target-arrow',steps:['任務示範','任務執行','計畫報告','全班報告'],ped:'tblt'},
  comm:{name:'溝通活動',icon:'arrows-exchange',steps:['情境設定','有控制的練習','資訊落差／選擇活動','回饋與修正'],ped:'clt'},
  wrap:{name:'總結檢核',icon:'checklist',steps:['回顧重點','形成性檢核','作業說明'],auto:1}
};
const PICK=['vocab','dialogue','reading','cx'];
const MODES={class:['全班','chalkboard'],pair:['兩人','users'],group:['小組','users-group'],solo:['個人','user']};
const KINDS=['cover','intro','listen','read','words','questions','structure','practice','roleplay','parallel','task','report','construction','map','exit'];
const STEP_ICONS=['sparkles','photo','zoom-question','ear','headphones','eye','microphone','repeat','help-circle','hierarchy-2','route','masks-theater','arrows-split','cards','hand-finger','puzzle','arrows-shuffle','target-arrow','users','users-group','speakerphone','list-check','pencil','writing','book','book-2','search','bulb','flag-2','checklist','notes','map-2','analyze','arrows-exchange','language','abc'];
const SKILLS=['聽','詞彙','讀','句型','情境','說','寫'];
const TBCL=[['1','Pre-A1'],['2','A1'],['3','A2'],['4','B1'],['5','B2'],['6','C1'],['7','C2']];
const LANGS={en:'English 英語',ja:'日本語',ko:'한국어 韓語',vi:'Tiếng Việt 越南語',id:'Bahasa Indonesia 印尼語',th:'ไทย 泰語',es:'Español 西班牙語',fr:'Français 法語',de:'Deutsch 德語'};
const SESS=[1,2,3,4]; // 預計教幾堂課，每堂 60 分鐘
const sessOf=u=>u.sess||1;
const RECS=[4,6,8,10];

/* ---------- TBCL 華語文詞表（2026 修訂版）與語法點表 ---------- */
const TW=new Map();
const TG=[];
const TBCL_DATA_URL="./data/"; // [平台] 資料與網站一起部署
const TBCL_STATE={state:'loading',words:0,gram:0,src:''};
function fillTBCL(W,G){TW.clear();for(const [l,str] of Object.entries(W))for(const e of str.split('|')){const i=e.indexOf(',');if(i>0)TW.set(e.slice(0,i),{l:+l,py:e.slice(i+1)})}TG.length=0;G.forEach(g=>TG.push(g));TBCL_STATE.words=TW.size;TBCL_STATE.gram=TG.length}
async function loadTBCL(){
  try{const c=JSON.parse(localStorage.getItem('hybkt_tbcl_v1')||'null');if(c&&c.W&&c.G){fillTBCL(c.W,c.G);TBCL_STATE.state='ok';TBCL_STATE.src=c.src||'快取';tbclStatus()}}catch(e){}
  try{const [W,G]=await Promise.all([fetch(TBCL_DATA_URL+'tbcl_words.json').then(r=>{if(!r.ok)throw r.status;return r.json()}),fetch(TBCL_DATA_URL+'tbcl_grammar.json').then(r=>{if(!r.ok)throw r.status;return r.json()})]);
    fillTBCL(W,G);TBCL_STATE.state='ok';TBCL_STATE.src='本站';try{localStorage.setItem('hybkt_tbcl_v1',JSON.stringify({W,G,src:'本站'}))}catch(e){}}
  catch(e){if(TBCL_STATE.state!=='ok')TBCL_STATE.state='fail'}
  tbclStatus();if(S.lesson&&!$('out').classList.contains('hide'))renderAll();
}
function loadXLSX(){if(window.XLSX)return Promise.resolve();return new Promise((ok,no)=>{const sc=document.createElement('script');sc.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';sc.onload=ok;sc.onerror=()=>no(new Error('Excel 元件載入失敗'));document.head.appendChild(sc)})}
async function importTBCLFiles(files){
  try{await loadXLSX();let W=null,G=null;
    for(const f of files){const wb=XLSX.read(await f.arrayBuffer(),{type:'array'});const rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1});const head=(rows[0]||[]).join('');
      const lv=x=>{const m=String(x||'').match(/第(\d)/);return m?+m[1]:0};
      if(head.includes('語法點')){G=rows.slice(1).filter(x=>x[1]).map(x=>[String(x[1]).trim(),lv(x[3]),String(x[4]||'').trim().slice(0,120)])}
      else if(head.includes('詞語')){const per={1:[],2:[],3:[],4:[],5:[],6:[],7:[]},seen=new Set();
        const add=(w,p,l)=>{w=w.replace(/[（(].*?[）)]/g,'').replace(/\d+$/,'').trim();if(!w||seen.has(w)||!per[l])return;seen.add(w);per[l].push(w+','+String(p||'').trim())};
        rows.slice(1).filter(x=>x[1]).sort((a,b)=>lv(a[2])-lv(b[2])).forEach(x=>{const l=lv(x[2]),ws=String(x[1]).split(/[／/]/),ps=String(x[4]||'').split(/\s*\/\s*/);ws.forEach((w,i)=>add(w,ps[i]||ps[0],l));if(x[5])String(x[5]).split(/[／/、]/).forEach(w=>add(w,ps[0],l))});
        W=Object.fromEntries(Object.entries(per).map(([k,v])=>[k,v.join('|')]))}}
    if(!W||!G)throw new Error('請同時選擇「TBCL 華語文詞表」與「語法點表」兩個 Excel 檔');
    fillTBCL(W,G);TBCL_STATE.state='ok';TBCL_STATE.src='上傳的 Excel';try{localStorage.setItem('hybkt_tbcl_v1',JSON.stringify({W,G,src:'上傳的 Excel'}))}catch(e){}
    tbclStatus();toast(`已載入 TBCL：${TW.size} 個詞、${TG.length} 個語法點`)}
  catch(e){toast(e.message||'讀取失敗',6000)}
}
function tbclStatus(){const el=$('tbclStat');if(!el)return;const st=TBCL_STATE;
  el.innerHTML=st.state==='ok'?`${ic('check')} TBCL 詞表 ${st.words.toLocaleString()} 詞、語法點 ${st.gram} 個（來源：${esc(st.src)}）`:st.state==='loading'?`${ic('clock-hour-4')} 正在載入 TBCL 詞表與語法點表…`:`${ic('alert-triangle')} 無法載入 TBCL 資料。<label class="btn sm" style="margin-left:6px">上傳兩個 Excel 檔<input type="file" id="tbclIn" accept=".xlsx" multiple class="hide"></label>`;
  el.style.color=st.state==='fail'?'var(--zhu)':'var(--mute)'}
function seg(text,extra){const out=[];for(const run of String(text).match(/[\u3400-\u9fff]+/g)||[]){let i=0;while(i<run.length){let hit=null;for(let k=Math.min(8,run.length-i);k>=2;k--){const w=run.substr(i,k);if(TW.has(w)||(extra&&extra.has(w))){hit=w;break}}hit=hit||run[i];out.push(hit);i+=hit.length}}return out}
const lvOf=w=>TW.get(w)?.l||0;
const lvBadge=w=>{const l=lvOf(w),t=+(S.lesson?.tbcl||S.tbcl);return l?`<span class="lvb ${l>t?'over':''}">TBCL ${l}</span>`:'<span class="lvb out">表外</span>'};
function gpFind(n){n=String(n||'').trim();if(!n)return null;return TG.find(g=>g[0]===n)||TG.find(g=>g[0].includes(n)||n.includes(g[0]))||null}
function family(w,t){const out=[];const cs=new Set([...w]);for(const [k,v] of TW){if(k===w||k.length<2||v.l>t+1)continue;if([...k].some(c=>cs.has(c)))out.push([k,v.l,v.py])}return out.sort((a,b)=>a[1]-b[1]||a[0].length-b[0].length).slice(0,8)}
function bankWords(excludeId){const set=new Set();for(const h of store.get('hybkt2_hist',[]))if(h.id!==excludeId)h.vocab.forEach(w=>set.add(w));for(const l of PUB)if(l.id!==excludeId)l.vocab.forEach(v=>set.add(v.w));
  for(const l of P.dbVocab)if(l.id!==excludeId&&l.dbid!==S.lesson?.dbid)l.words.forEach(w=>set.add(w)); // [平台] 資料庫中老師所有教案的生詞
  if(S.lesson&&S.lesson.demo&&S.lesson.id!==undefined)for(const w of S.lesson.bank||[])set.add(w);
  for(const w of S.bankText.split(/[\s,，、;；]+/))if(w.trim())set.add(w.trim());return[...set]}

/* ---------- demo lesson (sample content) ---------- */
let DEMO=null;
async function loadDemo(){try{const r=await fetch(TBCL_DATA_URL+'demo_lesson.json');if(r.ok)DEMO=await r.json()}catch(e){}}

/* ---------- state ---------- */
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const S={src:'photo',images:[],fileName:'',fileText:'',pdfPages:[],tbcl:'2',lang:'en',sess:1,min:60,peds:['tblt','cxg'],mods:['vocab','dialogue','cx'],eng:'claude',
  key:'',model:'gemini-3-flash-preview',remember:false,lowerKnown:true,bankText:'',rec:6,teacher:true,stuPrev:false,lesson:null,showPy:true,slow:false,ans:{},cando:{},slide:0,busy:{}};
const saved=store.get('hybkt2_settings',{});
for(const k of ['tbcl','lang','sess','peds','mods','model','eng','lowerKnown','bankText','rec','art'])if(saved[k]!=null)S[k]=saved[k];
if(!SESS.includes(S.sess))S.sess=Math.min(4,Math.max(1,Math.round((saved.min||60)/60)));S.min=S.sess*60;
try{const k=localStorage.getItem('hybkt_key');if(k){S.key=k;S.remember=true}else{const s2=sessionStorage.getItem('hybkt_key');if(s2)S.key=s2}}catch(e){}
const saveSettings=()=>store.set('hybkt2_settings',{tbcl:S.tbcl,lang:S.lang,sess:S.sess,peds:S.peds,mods:S.mods,model:S.model,eng:S.eng,lowerKnown:S.lowerKnown,bankText:S.bankText,rec:S.rec,art:!!S.art});
let PUB=[];try{PUB=JSON.parse(document.getElementById('pubdata').textContent||'[]');if(!Array.isArray(PUB))PUB=[]}catch(e){PUB=[]}
function saveKey(){try{localStorage.removeItem('hybkt_key');sessionStorage.removeItem('hybkt_key');if(S.key)(S.remember?localStorage:sessionStorage).setItem('hybkt_key',S.key)}catch(e){}}
let sampleFn=null,dlFn=null,artFn=null,imgMax=0,ctl=null;
function toast(t,ms=3200){const el=$('toast');el.textContent=t;el.classList.remove('hide');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.add('hide'),ms)}

/* ---------- prep view ---------- */
function renderPrep(){
  $('tbclChips').innerHTML=TBCL.map(([id,c])=>`<button type="button" class="chip" data-tbcl="${id}" aria-pressed="${S.tbcl===id}">第 ${id} 級<small>${c}</small></button>`).join('');
  $('lang').innerHTML=Object.entries(LANGS).map(([k,v])=>`<option value="${k}" ${k===S.lang?'selected':''}>${v}</option>`).join('');
  $('minChips').innerHTML=SESS.map(n=>`<button type="button" class="chip" data-sess="${n}" aria-pressed="${S.sess===n}">${n} 堂<small>${n*60} 分</small></button>`).join('');
  $('mods').innerHTML=PICK.map(k=>`<button type="button" class="mod" data-mod="${k}" aria-pressed="${S.mods.includes(k)}"><span class="mi">${ic(MODS[k].icon)}</span><span><b>${MODS[k].name}</b><p>${MODS[k].desc}</p></span></button>`).join('');
  $('peds').innerHTML=Object.entries(PED).map(([k,p])=>`<button type="button" class="ped" data-ped="${k}" aria-pressed="${S.peds.includes(k)}" style="--pc:var(--${k})"><span class="box">${ic('check')}</span><span><b>${p.name}<span>${p.en}</span></b><p>${p.line}</p><div class="flow">流程：${p.flow}</div></span></button>`).join('');
  const t=+S.tbcl;$('lowerKnown').setAttribute('aria-pressed',S.lowerKnown&&t>1);
  $('lowerKnown').innerHTML=t>1?`TBCL 第 1–${t-1} 級的詞視為已學<small>計算可理解度時使用；點一下切換</small>`:'第 1 級學生：只用「前幾課的生詞」與自訂詞<small>沒有更低的等級</small>';
  const bw=bankWords();$('bankAuto').innerHTML=bw.length?`<div class="wchips">${bw.slice(0,40).map(w=>`<span class="wchip">${esc(w)}</span>`).join('')}${bw.length>40?`<span class="small">…共 ${bw.length} 個</span>`:''}</div>`:'還沒有。每存一課教案，生詞會自動加進來（存在帳號裡，換裝置也在）。';
  if(document.activeElement!==$('bankText'))$('bankText').value=S.bankText;
  $('recChips').innerHTML=RECS.map(n=>`<button type="button" class="chip" data-rec="${n}" aria-pressed="${S.rec===n}">${n} 次</button>`).join('');
  renderPubList();
  document.querySelectorAll('[data-src]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.src===S.src));
  document.querySelectorAll('[data-eng]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.eng===S.eng));
  const ph=S.src==='photo';
  $('fileIn').accept=ph?'image/*':'.pdf,.txt,application/pdf,text/plain';$('fileIn').multiple=ph;
  $('dropIc').innerHTML=ic(ph?'camera':'upload');
  $('dropText').innerHTML=ph?'<strong>點這裡拍照或選圖片</strong><br>可多張，依頁碼順序上傳':'<strong>點這裡選擇 PDF 或 TXT</strong><br>文字檔直接讀取，掃描檔會轉成圖片給 AI 辨識';
  renderMaterial();updateBar();
}
function renderMaterial(){
  const ph=S.src==='photo';
  $('thumbs').innerHTML=ph?S.images.map((im,i)=>`<div class="thumb"><img src="${im.url}" alt="第 ${i+1} 頁"><button type="button" data-rm="${i}" aria-label="移除第 ${i+1} 頁">${ic('x')}</button></div>`).join(''):'';
  const fb=$('filebox');
  if(!ph&&S.fileName){fb.classList.remove('hide');
    fb.innerHTML=`<div style="display:flex;gap:8px;align-items:center">${ic('file-text')}<b style="flex:1">${esc(S.fileName)}</b><button class="btn ghost sm" type="button" id="rmFile">移除</button></div><div class="small">${S.fileText.trim()?`已讀出 ${S.fileText.length} 字，可在下面修改${S.pdfTotal>20?`（PDF 共 ${S.pdfTotal} 頁，只讀了前 20 頁）`:''}`:S.pdfPages.length?`沒有可讀的文字（掃描檔），將把整份 PDF（共 ${S.pdfTotal} 頁）交給 AI 辨識（OCR）`:'讀取中…'}</div>${S.fileText.trim()?`<textarea id="fileText" aria-label="教材文字">${esc(S.fileText)}</textarea>`:''}`;
  }else{fb.classList.add('hide');fb.innerHTML=''}
}
const hasMaterial=()=>S.src==='photo'?S.images.length>0:(S.fileText.trim().length>0||S.pdfPages.length>0);
function unitTypes(){return['warm',...PICK.filter(k=>S.mods.includes(k)),...(S.peds.includes('tblt')?['task']:[]),...(S.peds.includes('clt')?['comm']:[]),'wrap']}
/* ---------- 課程藍圖（備課頁右側即時預覽） ---------- */
const BP_LV={warm:[2],vocab:[1],dialogue:[1,2],reading:[2],cx:[1,2,3],task:[3],comm:[3],wrap:[2]};
const BP_GIVE={warm:['圖示提問'],vocab:['圖卡簡報','圖示提問','情境圖'],dialogue:['請跟我說','示範音','明知故問','索取性提問'],reading:['分層提問','示範音'],cx:['請跟我說','槽位替換','情境圖','看圖問答'],task:['角色卡','口說評量'],comm:['資訊落差','配對問答'],wrap:['檢核','學習單']};
function bpSessions(){
  const N=S.sess,types=unitTypes(),core=types.filter(t=>t!=='warm'&&t!=='wrap');
  const out=[...Array(N)].map(()=>[]);
  if(core.length>=N){let k=0;for(let n=0;n<N;n++){const c=Math.round((core.length-k)/(N-n));out[n]=core.slice(k,k+c);k+=c}}
  else for(let n=0;n<N;n++){const i=Math.min(core.length-1,Math.floor(n*core.length/N));out[n]=core.length?[core[i]]:[]}
  return out.map((cs,n)=>{const w=types.includes('warm'),z=types.includes('wrap');const rest=60-(w?5:0)-(z?7:0);
    const parts=out.filter(o=>o.length).flat();
    const us=cs.map((t,j)=>({t,min:Math.round(rest/cs.length),cont:parts.filter(x=>x===t).length>1&&out.findIndex(o=>o.includes(t))!==n}));
    return[...(w?[{t:'warm',min:5}]:[]),...us,...(z?[{t:'wrap',min:7}]:[])]})}
function renderBP(){
  const el=$('bp');if(!el)return;
  const lv=['','機械操練','有意義練習','溝通運用'];
  const pedLine=S.peds.map(k=>`<div><b>${PED[k].name}</b>：${esc(PED[k].flow)}</div>`).join('');
  const ss=bpSessions();
  el.innerHTML=`<h2>${ic('route')}課程藍圖<small>依你選的教學法即時排出；分鐘數為預估，AI 會依教材調整</small></h2>
  ${pedLine?`<div class="peflow">${pedLine}</div>`:''}
  <div class="ladder" title="Brown 聽說層次：練習由機械、有意義到溝通"><div class="lv1"><b>機械操練</b><small>請跟我說・替換</small></div><div class="lv2"><b>有意義練習</b><small>看圖示回答・課文→個人</small></div><div class="lv3"><b>溝通運用</b><small>資訊落差・任務成果</small></div></div>
  ${ss.map((us,n)=>`<div class="bpS"><div class="n">第${n+1}堂<small>60 分鐘</small></div><div class="bpT">${us.map(u=>{const m=MODS[u.t],l=BP_LV[u.t];return `<div class="bpB ${u.min<9?'sm':''}" style="flex:${u.min}" title="${esc(m.name)}：${l.map(x=>lv[x]).join('→')}"><i style="background:linear-gradient(90deg,${l.map(x=>`var(--lv${x})`).join(',')}${l.length<2?','+`var(--lv${l[0]})`:''})"></i><b>${u.t==='warm'?'暖身':u.t==='wrap'?'總結':esc(m.name)}${u.cont?'（續）':''}</b><span class="d">${esc((m.desc||m.steps.join('・')).replace(/（[^）]*）/g,''))}</span><span class="g">${BP_GIVE[u.t].map(g=>`<span>${g}</span>`).join('')}</span><span class="m">${u.min}′</span></div>`}).join('')}</div></div>`).join('')}
  <div class="bpF"><p>色條＝練習層次。每個提問都配圖示，學生看著圖示回答；跟讀用「請跟我說」：聽一句、停一下、在腦中重播再說。</p><button class="btn pri" type="button" id="bpGen" ${$('genBtn').disabled?'disabled':''}>${ic('sparkles')}${$('barMsg').textContent==='先上傳教材'?'先上傳教材':`生成 ${S.sess} 堂課`}</button></div>`;
}
function updateBar(){
  const m=hasMaterial(),p=S.peds.length>0,d=S.mods.length>0;
  $('barMsg').textContent=!m?'先上傳教材':!d?'至少選一個教學模組':!p?'至少選一種教學法':`${unitTypes().length} 個模組・${S.peds.map(k=>PED[k].name).join('＋')}・${S.sess} 堂（${S.min} 分鐘）`;
  $('genBtn').disabled=!(m&&p&&d);
  renderBP();
}
async function addFiles(files){
  files=[...files];if(!files.length)return;
  const cap=10; // [平台] 伺服器一次最多 12 個檔案
  if(S.src==='photo'){
    for(const f of files.filter(f=>/^image\//.test(f.type)))S.images.push({blob:f,url:URL.createObjectURL(f)});
    if(S.images.length>cap){S.images.splice(cap).forEach(i=>URL.revokeObjectURL(i.url));toast(`一次最多 ${cap} 張圖片`)}
    renderMaterial();updateBar();return;
  }
  const f=files[0];S.fileName=f.name;S.fileText='';S.pdfPages=[];S.pdfTotal=0;renderMaterial();
  try{
    if(/\.txt$/i.test(f.name)||f.type==='text/plain')S.fileText=await f.text();
    else if(/\.pdf$/i.test(f.name)||f.type==='application/pdf')await readPdf(f,cap);
    else{toast('請選擇 PDF 或 TXT 檔');S.fileName=''}
  }catch(e){toast('檔案讀取失敗：'+(e.message||e));S.fileName=''}
  renderMaterial();updateBar();
}
function loadPdfJs(){
  if(window.pdfjsLib)return Promise.resolve();
  return new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';s.onload=()=>{window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';ok()};s.onerror=()=>no(new Error('PDF 元件載入失敗'));document.head.appendChild(s)});
}
async function readPdf(f,cap){
  await loadPdfJs();
  const pdf=await pdfjsLib.getDocument({data:await f.arrayBuffer(),cMapUrl:'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/cmaps/',cMapPacked:true}).promise;
  const n=Math.min(pdf.numPages,20);S.pdfTotal=pdf.numPages;let txt='';
  for(let p=1;p<=n;p++){const pg=await pdf.getPage(p);const tc=await pg.getTextContent();let last=null,buf='';
    for(const it of tc.items){const y=it.transform?it.transform[5]:null;if(last!==null&&y!==null&&Math.abs(y-last)>6)buf+='\n';buf+=it.str||'';last=y}
    if(buf.trim())txt+=`【第 ${p} 頁】\n${buf.trim()}\n\n`}
  if(txt.replace(/\s|【第 \d+ 頁】/g,'').length>=30){S.fileText=txt.trim();return}
  S.pdfPages=[f];
}

/* ---------- AI prompts ---------- */
function learnerBlock(){
  return `【學生與課堂】
- 程度：TBCL 第 ${S.tbcl} 級（約 CEFR ${TBCL.find(t=>t[0]===S.tbcl)[1]}）；用詞與句型不可超出這個程度太多
- 母語翻譯語言：${LANGS[S.lang]}（tr 欄位一律用這個語言）
- 這份教材預計教 ${S.sess} 堂課，每堂 60 分鐘（共 ${S.min} 分鐘）；學生主要用手機或平板，指令要短、清楚
- 全部用繁體中文、臺灣用語；拼音用漢語拼音、聲調符號、詞與詞之間空格（例：Wǒ qù shìjí mǎi shuǐguǒ.），依教育部國語辭典的臺灣讀音

【詞彙與語法依據：臺灣華語文能力基準 TBCL】
- 非生詞的用詞以 TBCL 第 ${S.tbcl} 級以下（含）為主；超出等級的詞若必要，要當生詞教或加註解
${(()=>{const b=bankWords(S.lesson?.id).slice(0,200);return b.length?`- 學生已學過的詞（前幾課）：${b.join('、')}\n- 在例句、老師提問、練習、活動與評量中刻意回收這些已學詞（整堂課至少回收 ${Math.min(12,b.length)} 個），讓舊詞在新情境再出現`:''})()}
- 每個本課新詞在整堂課（課文、簡報、提問、活動、評量）至少出現 ${S.rec} 次

【跨教學法的模仿技巧：回音法（Echo Method，史嘉琳）】
凡是跟讀、模仿、複述的步驟，一律用回音法，不要邊聽邊跟讀：①看懂內容（先聽幾遍、確認意思）→②播一句或半句（老師示範音或朗讀）→③腦中重播（停 2–3 秒，不出聲，仔細回憶聲音）→④開口複述（模仿發音、聲調、語調與斷句）。
・聽說教學法：用在「模仿與機械操練」，先「請跟我說」複述構式例句，再做槽位替換。
・任務教學法：用在前任務的輸入（任務示範的關鍵句）與任務後的語言聚焦（把任務中用到的關鍵句「請跟我說」複述）。
・溝通教學法：用在情境輸入之後、有控制的練習之前。
步驟名稱寫「請跟我說」（給學生看的投影片與老師原話一律說「請跟我說」，不要出現「回音」二字），t 要寫出停頓秒數，學生活動 s 要寫「先在腦中重播再說」。

【教學法（老師選了：${S.peds.map(k=>PED[k].name).join('、')}，要整合使用）】
${S.peds.map(k=>`・${PED[k].name}：${PED[k].rule}`).join('\n')}
教學法代號：${S.peds.map(k=>`${k}＝${PED[k].name}`).join('、')}（ped 欄位只能用這些代號）`;
}
function planPrompt(text,nImg){
  const types=unitTypes();const title=$('unitTitle').value.trim();
  return `你是資深的臺灣華語教學（TCFL）課程設計師。這是兩階段設計的第一階段：先完成「課程架構」。只回覆一個 JSON 物件。

${learnerBlock()}

【教材】${nImg?`附上教材的圖片或 PDF 掃描檔（共 ${nImg} 個檔案），請先做文字辨識（OCR），忠實讀出課文（不要改寫），放進 text.lines。`:'老師的教材文字在最後。'}若教材沒有完整課文，再依程度寫一段 8–12 句的${S.mods.includes('reading')&&!S.mods.includes('dialogue')?'短文':'對話'}。
單元名稱：${title||'（請依教材內容命名）'}

【模組（${S.sess>1?'暖身與總結以外的':'每個'} type 都要出現一次，不可增減）】
${types.map(t=>`・${t}＝${MODS[t].name}：${MODS[t].steps.join('→')}`).join('\n')}
請依教學法安排模組順序與所屬階段（phase），例如任務教學法：暖身→詞彙／對話／課文（前任務）→任務活動（任務循環）→句型（語言聚焦）→總結。${S.sess>1?`
這份教材分 ${S.sess} 堂課教，每個 unit 要標 sess（第幾堂，1–${S.sess}）。每一堂至少要有一個主要模組；堂數多時，同一模組可以分在不同堂（例如對話教學分上、下兩部分，或句型教學分機械操練與溝通運用），用同一個 type、不同 sess，title 寫清楚是哪一部分。堂數越多，就安排越多老師提問與互動練習（看圖示回答、配對問答、資訊落差），不要增加講解。${types.includes('warm')?'每一堂都要有自己的 warm（第 2 堂起的暖身要複習上一堂）':''}${types.includes('wrap')?'、每一堂都要有自己的 wrap（每堂結尾小結與檢核）':''}；其他模組依學習順序分配到各堂，先輸入理解、後產出運用。每一堂的模組分鐘數 min 加總必須剛好 60。`:`各模組分鐘數 min 加總必須等於 ${S.min}。`}

【JSON 格式】
{"title":"單元名稱","summary":"兩句話：學生在這堂課做什麼、學會什麼",
"text":{"title":"","kind":"dialogue 或 passage","lines":[{"sp":"說話者（短文留空）","zh":"","py":"","tr":""}]},
"vocab":[{"w":"詞","py":"","pos":"詞類（N、V、Vs、Adv、M…）","tr":"","ex":"例句","expy":"例句拼音","icon":"圖示名稱","use":"produce 或 recognize"}],
"cx":[{"name":"構式名稱","gp":"對應的 TBCL 語法點名稱（從下面清單照抄）","form":"去 ＋ ［地方］ ＋ ［做事］","meaning":"構式意義","ex":[{"zh":"","py":"","tr":""}],"tip":"教學提示","err":"常見偏誤（＊標錯句）"}],
"units":[{"type":"${types[0]}","title":"模組標題（可具體，例：詞彙：市集裡的東西）","phase":"所屬階段",${S.sess>1?'"sess":1,':''}"ped":["${S.peds[0]}"],"min":5,"goal":"模組目標（學生能…）"}],
"board":["板書設計，每行一項"],
"errors":[{"err":"預期偏誤（＊標錯句或錯音）","fix":"處理方式"}],
"diff":{"up":"給程度較快學生的延伸","down":"給需要支持學生的鷹架"},
"hw":["作業"],
"rubric":[{"c":"任務表現規準","lv":["優","可","待加強"]}],
"cando":["我能…（3 條）"]}
規則：vocab 6–10 個，icon 必須從下面清單挑最貼近詞義的一個（抽象詞也挑相關的，例如「便宜」→coin），use 區分要會說寫（produce）或只要聽懂（recognize）；cx 1–3 個；errors 3–5 個。
vocab 不要選學生已學過的詞（除非這課要複習），以本課教材中第 ${S.tbcl} 級左右的新詞為主。
TBCL 語法點清單（第 1–${Math.min(7,+S.tbcl+1)} 級，名稱／等級）：${TG.filter(g=>g[1]<=+S.tbcl+1).map(g=>g[0]+'/'+g[1]).join('；')}
圖示清單：${CONTENT_ICONS.join(',')}
只回覆 JSON，不要其他文字。${text?`\n\n【老師的教材文字】\n${text.slice(0,40000)}`:''}`;
}
function unitPrompt(L,u,extra=''){
  const core={tbcl:L.tbcl,title:L.title,text:{kind:L.text.kind,lines:L.text.lines.map(l=>(l.sp?l.sp+'：':'')+l.zh)},vocab:L.vocab.map(v=>`${v.w}（${v.py}，${v.use==='produce'?'產出':'理解'}）`),cx:L.cx.map(c=>c.form+'：'+c.meaning+(c.gp?`（TBCL 語法點：${c.gp}）`:'')),units:L.units.map(x=>`${x.sess?`第${x.sess}堂・`:''}${MODS[x.type].name}（${x.phase}，${x.min} 分）`)};
  const m=MODS[u.type];
  return `你是資深的臺灣華語教學（TCFL）課程設計師。這是第二階段：把其中一個教學模組設計成老師可以直接上課的詳細步驟與簡報。只回覆一個 JSON 物件。

${learnerBlock()}

【整堂課】${JSON.stringify(core)}

【這次要設計的模組】${m.name}（type=${u.type}）・${u.title}
${u.sess?`第 ${u.sess} 堂（共 ${L.sessions} 堂）；${(()=>{const sib=L.units.filter(y=>y.type===u.type&&!['warm','wrap'].includes(u.type));return sib.length>1?`這個模組分成 ${sib.length} 部分，這是第 ${sib.indexOf(u)+1} 部分（各部分：${sib.map(y=>`第${y.sess}堂「${y.title}」`).join('、')}），只設計這一部分，不要重複其他部分的內容；`:''})()}`:''}階段：${u.phase}；時間：${u.min} 分鐘；目標：${u.goal}；依據：${u.ped.map(k=>PED[k].name).join('、')}
標準步驟：${m.steps.join(' → ')}
時間不夠時可以合併相鄰步驟，但不可跳過核心步驟${u.type==='dialogue'?'（盲聽、再聽、看文本聽、分層提問、會話結構、平行情境一定要有）':u.type==='reading'?'（略讀、掃讀、精讀、篇章結構、讀後一定要有）':''}。

【要求】
1. steps：每一步要具體到老師可以照著做。t＝老師做什麼（1–3 句，含教具與做法）；ask＝老師要問的「原話」與預期答案（3–6 組；課堂以老師提問、引導學生回答為主軸，寧可多問、多互動，少講解）。每題都要配一個圖示提示：icon＝學生回答時看的圖示（從下面的圖示清單挑，指向答案要用的詞或情境，例如問「你想喝什麼？」配 coffee），cue＝圖示旁的 1–6 字提示（詞或槽位，例：「咖啡／茶」「比＋貴」），讓學生看著圖示說出有意義的句子，而不是無意義的跟讀。每題標 type：display＝明知故問（答案在課文、圖片或板書上，老師已知答案，用來確認學生說得出目標詞彙或構式），ref＝索取性問題（問學生自己的經驗、喜好或意見，老師不知道答案，學生要用剛學的構式說自己的事）；同一步驟先 display 再 ref，練習與運用的步驟至少一題 ref；s＝學生做什麼；mode＝class／pair／group／solo；min＝分鐘（加總＝${u.min}）；tools＝教具；check＝老師怎麼確認學生學會了。icon 從這些挑：${STEP_ICONS.join(',')}。
2. slides：每一步至少一頁投影片，給學生看的（指令短、字大）。kind 只能用：${KINDS.join('、')}。
   ・聽力頁：audio=true（播放課文朗讀），盲聽與再聽時 blind=true（不顯示課文），並用 qs 放大意題或細節題。
   ・顯示課文：usetext=true（自動帶入整段課文，不必重寫）。
   ・生詞頁：words 填生詞（必須是整堂課 vocab 裡的詞）。
   ・會話結構或篇章結構：moves=[{"label":"功能（例：開啟、提出請求、比較、結束）","zh":"對應的句子"}]。
   ・句型頁：form 填構式公式（＋連接、［］標槽位），lines 放例句。
   ・lines 每句都附 tr（學生母語翻譯），投影時老師可以開關翻譯。
   ・提問頁：qs=[{"q":"問題","a":"預期答案"}]。
   ・平行情境／角色扮演：prompt 寫情境與任務，items 放替換框架（用＿＿＿表示要換的地方）。
   ・每頁都要 note（給老師的提示，含追問或時間提醒）與 why（30 字內，說明依據哪個教學法原理）。
3. acts：${u.type==='task'||u.type==='comm'?'一定要 1 個完整活動，有資訊落差就提供 A／B 角色卡（cards），要有具體成果 output。':'這個模組若有配對或小組活動就寫，沒有就給空陣列。'}
4. quiz：給學習單用的 2–4 題，對應這個模組的步驟。type：mc（選擇）、listen（聽力選擇，say 填要播放的句子，空字串表示播放整段課文）、order（重組，chunks 為打散的詞塊，ans 為完整句子、不含標點）、fill（選詞填空，bank 為詞庫，題目空格用＿＿＿）。skill：${SKILLS.join('／')}。mc／listen／fill 的 ans 要和選項文字完全相同。${u.type==='warm'?'暖身模組 quiz 給空陣列。':''}

【JSON 格式】
{"steps":[{"name":"步驟名稱","icon":"ear","mode":"class","min":2,"goal":"","t":"","ask":[{"q":"","a":"","type":"display","icon":"coffee","cue":"咖啡／茶"}],"s":"","tools":"","check":""}],
"slides":[{"kind":"listen","step":"所屬步驟名稱","icon":"ear","title":"","audio":true,"blind":true,"usetext":false,"lines":[{"zh":"","py":"","tr":""}],"words":[""],"qs":[{"q":"","a":""}],"moves":[{"label":"","zh":""}],"items":[""],"form":"","prompt":"給學生的指令","mode":"class","min":2,"note":"","why":"","ped":["${u.ped[0]||S.peds[0]}"]}],
"acts":[{"name":"","ped":[""],"why":"","group":"兩人一組","min":10,"goal":"","steps":[""],"cards":[{"role":"A　角色","text":""}],"output":""}],
"quiz":[{"type":"mc","ped":[""],"skill":"","q":"","say":"","opts":[""],"chunks":[""],"bank":[""],"ans":"","why":"解析"}]}
不用的欄位可以省略。只回覆 JSON。${extra?`\n\n【老師的額外要求】\n${extra}`:''}`;
}

/* ---------- AI calls ---------- */
// [平台] AI 由伺服器（Supabase Edge Function「ai」）呼叫，金鑰不在瀏覽器
async function callAI(prompt,imgs,onProg,signal,task='unit'){
  if(signal&&signal.aborted)throw{code:'cancelled'};
  const files=[];for(const b of imgs)files.push(await P.fileForAI(b));
  let t;try{t=await api.ai(task,prompt,files)}catch(e){throw{code:'server',message:e&&e.message}}
  if(signal&&signal.aborted)throw{code:'cancelled'};
  return parseJSON(t);
}
function ocrPrompt(n){return `你是臺灣華語教材的文字辨識助手。附上的 ${n} 個檔案是同一課教材的頁面（依頁碼順序）。請忠實讀出所有文字（課文、對話、生詞表、語法說明、練習），不要改寫、不要翻譯、不要摘要；對話保留說話者名字，用「名字：句子」一行一句。只回覆 JSON：{"text":"全部文字（以換行分段）"}`}
function parseJSON(t){try{return JSON.parse(t)}catch(e){const a=t.indexOf('{'),b=t.lastIndexOf('}');if(a>=0&&b>a){try{return JSON.parse(t.slice(a,b+1))}catch(e2){}}throw{code:'invalid_json'}}}
const blobB64=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=no;r.readAsDataURL(b)});

/* ---------- normalize ---------- */
const A=v=>Array.isArray(v)?v:[];const s=v=>v==null?'':String(v);
const pk=(v,def)=>{const r=A(v).map(String).filter(k=>PED[k]);return r.length?r:(def||[])};
const icn=(n,d)=>ICONS[n]?n:d;
function normCore(L,peds){
  const types=unitTypes();
  const N=S.sess||1,per=new Set(['warm','wrap']);
  let units=A(L.units).map(u=>({type:s(u.type),title:s(u.title),phase:s(u.phase),ped:pk(u.ped,peds),min:Math.max(1,Math.round(Number(u.min)||0)),goal:s(u.goal),sess:Math.min(N,Math.max(1,Math.round(Number(u.sess)||1)))})).filter(u=>MODS[u.type]&&types.includes(u.type));
  const kOf=u=>N>1?u.type+u.sess:u.type;
  units=units.filter((u,i)=>units.findIndex(x=>kOf(x)===kOf(u))===i);
  const mk=(t,n,title)=>({type:t,title:title||(N>1&&per.has(t)?`第 ${n} 堂${MODS[t].name}`:MODS[t].name),phase:'',ped:MODS[t].ped?[MODS[t].ped]:peds,min:5,goal:'',sess:n});
  for(const t of types){
    if(per.has(t)&&N>1){for(let n=1;n<=N;n++)if(!units.find(u=>u.type===t&&u.sess===n))units.push(mk(t,n))}
    else if(!units.find(u=>u.type===t))units.push(mk(t,t==='wrap'?N:t==='warm'?1:Math.min(N,1+units.filter(u=>!per.has(u.type)).length%N)));}
  // 每一堂至少要有一個主要模組；不夠時把練習型模組延伸到該堂
  const core=types.filter(t=>!per.has(t));
  for(let n=2;n<=N;n++)if(core.length&&!units.some(u=>u.sess===n&&!per.has(u.type))){const t=core.find(x=>x==='task'||x==='comm')||core[core.length-1];units.push(mk(t,n,`${MODS[t].name}（延伸練習）`))}
  // 依堂次排序；每堂暖身在前、總結在後
  const rank=u=>u.type==='warm'?0:u.type==='wrap'?2:1;
  units=units.map((u,i)=>[u,i]).sort((a,b)=>a[0].sess-b[0].sess||rank(a[0])-rank(b[0])||a[1]-b[1]).map(x=>x[0]);
  const total=N>1?60:S.min;
  for(let n=1;n<=N;n++){const us=units.filter(u=>u.sess===n);if(!us.length)continue;const sum=us.reduce((a,u)=>a+u.min,0);const big=us.reduce((a,u)=>u.min>a.min?u:a,us[0]);big.min=Math.max(1,big.min+total-sum)}
  if(N===1)units.forEach(u=>delete u.sess);
  return{title:s(L.title)||$('unitTitle').value.trim()||'未命名單元',summary:s(L.summary),tbcl:S.tbcl,minutes:S.min,sessions:N,lang:S.lang,peds:[...peds],
    text:{title:s(L.text?.title),kind:L.text?.kind==='passage'?'passage':'dialogue',lines:A(L.text?.lines).map(l=>({sp:s(l.sp),zh:s(l.zh),py:s(l.py),tr:s(l.tr)})).filter(l=>l.zh)},
    vocab:A(L.vocab).map(v=>({w:s(v.w),py:s(v.py),pos:s(v.pos),tr:s(v.tr),ex:s(v.ex),expy:s(v.expy),icon:icn(s(v.icon),'bulb'),use:v.use==='recognize'?'recognize':'produce'})).filter(v=>v.w),
    cx:A(L.cx).map(c=>({name:s(c.name),gp:s(c.gp),form:s(c.form),meaning:s(c.meaning),ex:A(c.ex).map(e=>({zh:s(e.zh),py:s(e.py),tr:s(e.tr)})),tip:s(c.tip),err:s(c.err)})),
    units:units.map(u=>({...u,steps:[],slides:[],acts:[],quiz:[],state:'wait'})),
    board:A(L.board).map(s).filter(Boolean),errors:A(L.errors).map(e=>({err:s(e.err),fix:s(e.fix)})).filter(e=>e.err),
    diff:{up:s(L.diff?.up),down:s(L.diff?.down)},hw:A(L.hw).map(s).filter(Boolean),
    rubric:A(L.rubric).map(r=>({c:s(r.c),lv:A(r.lv).map(s)})).filter(r=>r.c),cando:A(L.cando).map(s).filter(Boolean)};
}
function normUnit(R,u){
  const mode=m=>MODES[m]?m:'class';
  return{steps:A(R.steps).map(x=>({name:s(x.name),icon:icn(s(x.icon),MODS[u.type].icon),mode:mode(x.mode),min:Number(x.min)||0,goal:s(x.goal),t:s(x.t),ask:A(x.ask).map(a=>({q:s(a.q),a:s(a.a),type:a.type==='ref'?'ref':a.type==='display'?'display':'',icon:icn(s(a.icon),''),cue:s(a.cue).slice(0,24)})).filter(a=>a.q),s:s(x.s),tools:s(x.tools),check:s(x.check)})).filter(x=>x.name),
    slides:A(R.slides).map(x=>({kind:KINDS.includes(x.kind)?x.kind:'practice',step:s(x.step),icon:icn(s(x.icon),MODS[u.type].icon),title:s(x.title),audio:!!x.audio,blind:!!x.blind,usetext:!!x.usetext,
      lines:A(x.lines).map(l=>({zh:s(l.zh),py:s(l.py),tr:s(l.tr)})).filter(l=>l.zh),words:A(x.words).map(s).filter(Boolean),qs:A(x.qs).map(q=>({q:s(q.q),a:s(q.a)})).filter(q=>q.q),
      moves:A(x.moves).map(m=>({label:s(m.label),zh:s(m.zh)})).filter(m=>m.label||m.zh),items:A(x.items).map(s).filter(Boolean),form:s(x.form),prompt:s(x.prompt),mode:mode(x.mode),min:Number(x.min)||0,note:s(x.note),why:s(x.why),ped:pk(x.ped,u.ped)})),
    acts:A(R.acts).map(a=>({name:s(a.name),ped:pk(a.ped,u.ped),why:s(a.why),group:s(a.group),min:Number(a.min)||0,goal:s(a.goal),steps:A(a.steps).map(s).filter(Boolean),cards:A(a.cards).map(c=>({role:s(c.role),text:s(c.text)})).filter(c=>c.text),output:s(a.output)})).filter(a=>a.name),
    quiz:A(R.quiz).map(q=>({type:['mc','order','fill','listen'].includes(q.type)?q.type:'mc',ped:pk(q.ped,u.ped),skill:SKILLS.includes(s(q.skill))?s(q.skill):'句型',q:s(q.q),say:s(q.say),opts:A(q.opts).map(s).filter(Boolean),chunks:A(q.chunks).map(s).filter(Boolean),bank:A(q.bank).map(s).filter(Boolean),ans:s(q.ans),why:s(q.why)}))
      .filter(q=>q.ans&&(q.type!=='order'||q.chunks.length>1)&&(q.type==='order'||(q.type==='fill'?q.bank.length>1:q.opts.length>1)))};
}

/* ---------- [平台] 情境線條圖與看圖提問 ---------- */
const SCENE_TYPES=['vocab','dialogue','reading','cx','comm'];
function scenePrompt(L,u,c){
  const core={tbcl:L.tbcl,title:L.title,vocab:L.vocab.map(v=>`${v.w}（${v.py}）`),cx:L.cx.map(c=>c.form+'：'+c.meaning),text:L.text.lines.slice(0,12).map(l=>(l.sp?l.sp+'：':'')+l.zh)};
  return `你是資深的臺灣華語教學（TCFL）老師。請為下面這個教學模組設計一張「情境線條圖」，以及老師看著圖向全班提問的問題，讓學生用剛學的詞彙與構式回答。只回覆一個 JSON 物件。

【學生】TBCL 第 ${L.tbcl} 級；全部用繁體中文、臺灣用語；用詞不可超出程度太多。
【整堂課】${JSON.stringify(core)}
【這個模組】${MODS[u.type].name}・${u.title}；目標：${u.goal}
${c?`【這張圖專門練習的構式】${c.form}（${c.meaning}）；例句：${(c.ex||[]).map(e=>e.zh).join(' ')}
這張圖的大原則：一張圖要能讓學生用「同一個構式」說出好幾個「不同」的句子。畫面裡要放可以互相比較、或可以替換槽位的人與物（例如不同的價錢、大小、地點、時間，或不同人物在做不同的事），讓每一題明知故問都引出一個內容不同、但構式相同的句子；索取性問題也用這個構式。每題 target 都寫這個構式。
`:''}
【要求】
1. place：情境地點（例：市集、咖啡店、教室）；placeIcon 從圖示清單挑一個。
2. items：畫面上的 4–8 個人或東西。icon 一定要從圖示清單挑（人物用 man、woman、mood-kid、old、user 等）；label＝中文名稱，盡量用本課生詞；tag＝畫面上看得到的小標示（價錢、數量、時間、地點等，沒有就空白）——明知故問會用到的資訊一定要寫進 tag，學生才看得到；say＝人物說的話（只有人物需要，可空白）。
3. qs：一共 5 題，順序是先 3 題「明知故問」、再 2 題「索取性問題」。
   ・type=display（明知故問，3 題）：答案就在圖上（名稱、價錢、比較、位置），老師明知答案，用來確認學生能用目標詞彙或構式說出來。
   ・type=ref（索取性問題，2 題）：問學生自己的經驗、喜好或意見，老師不知道答案，學生要用同樣的構式說自己的事。
   ・每題：q＝老師的原話（短、口語）；a＝用目標構式的參考答案（ref 題給句型示範，例：「我覺得……比……便宜，因為……」）；target＝這題練習的生詞或構式（照整堂課 vocab 的詞或 cx 的公式）。
圖示清單：${CONTENT_ICONS.join(',')}

【JSON 格式】
{"scene":{"form":"","place":"","placeIcon":"building-store","items":[{"icon":"apple","label":"蘋果","tag":"一斤 60 元","say":""}],"qs":[{"type":"display","q":"","a":"","target":""}]}}
只回覆 JSON。`;
}
function normScene(R){
  const x=R&&(R.scene||R);if(!x||typeof x!=='object')return null;
  const items=A(x.items).map(it=>({icon:icn(s(it.icon),'photo'),label:s(it.label),tag:s(it.tag),say:s(it.say)})).filter(it=>it.label).slice(0,8);
  const qs=A(x.qs).map(q=>({type:q.type==='ref'?'ref':'display',q:s(q.q),a:s(q.a),target:s(q.target)})).filter(q=>q.q).slice(0,8);
  if(items.length<2||!qs.length)return null;
  qs.sort((a,b)=>(a.type==='ref')-(b.type==='ref'));
  const dq=qs.filter(q=>q.type==='display'),rq=qs.filter(q=>q.type==='ref'); // 明知故問 3 題、索取性問題 2 題
  qs.splice(0,qs.length,...dq.slice(0,3),...rq.slice(0,2));
  return{place:s(x.place)||'情境',icon:icn(s(x.placeIcon||x.icon),'map-pin'),items,qs,form:s(x.form)};
}
function mockScene(L){ // 預覽模式：不呼叫 AI，用生詞拼出簡單情境
  const v=L.vocab.slice(0,6);if(v.length<2)return null;
  const cx=L.cx[0];
  return{place:L.title.replace(/^第.+?課\s*/,'')||'情境',icon:'map-pin',items:v.map(x=>({icon:x.icon||'photo',label:x.w,tag:'',say:''})),
    qs:[{type:'display',q:'這是什麼？',a:`這是${v[0].w}。`,target:v[0].w},{type:'display',q:`哪一個是「${v[1].w}」？`,a:`這個是${v[1].w}。`,target:v[1].w},{type:'display',q:`這是什麼？`,a:`這是${(v[2]||v[0]).w}。`,target:(v[2]||v[0]).w},
      {type:'ref',q:`你喜歡${v[0].w}嗎？為什麼？`,a:`我喜歡／不喜歡${v[0].w}，因為……`,target:v[0].w},...(cx?[{type:'ref',q:`請用「${cx.form.replace(/\s/g,'')}」說一說你自己的事。`,a:cx.ex?.[0]?.zh||'',target:cx.form}]:[])]};
}
const scenesOf=u=>u.scenes||(u.scene?[u.scene]:[]);
async function genScene(L,u,signal,c){
  if(api.mode==='mock'){const m=mockScene(L);if(m&&c)Object.assign(m,{form:c.form,place:`${m.place}・${c.name||c.form}`});return m}
  const r=normScene(await callAI(scenePrompt(L,u,c),[],null,signal,'unit'));if(r&&c)r.form=c.form;return r;
}
// 句型教學模組：每個構式一張圖（同一構式做多句演練）；其他模組一張主圖
async function genScenes(L,u,signal){
  const cs=u.type==='cx'?L.cx.slice(0,3):[];
  const have=scenesOf(u);
  const todo=cs.length?cs.filter(c=>!have.some(x=>x.form===c.form)):(have.length?[]:[null]);
  const got=(await Promise.all(todo.map(c=>genScene(L,u,signal,c||undefined).catch(e=>{if(signal&&signal.aborted)throw e;return null})))).filter(Boolean);
  const all=[...have,...got];
  if(cs.length)all.sort((a,b)=>cs.findIndex(c=>c.form===a.form)-cs.findIndex(c=>c.form===b.form));
  return all;
}
async function addScene(ui){
  const L=S.lesson,u=L.units[ui];if(!u)return;
  toast('正在設計情境圖與提問…',15000);
  try{const n0=scenesOf(u).length;const sc=await genScenes(L,u);if(sc.length<=n0)throw{code:'invalid_json'};u.scenes=sc;delete u.scene;await P.persist(L);S.slides=flatSlides();const j=S.slides.findIndex(x=>x.kind==='scene'&&x.u===ui);if(j>=0)S.slide=j;renderSlides();renderPlan();toast('已加入情境提問頁')}
  catch(e){toast(errMsg(e),6000)}
}

// [平台] AI 插畫：黑白線條、畫面上不放文字（詞語與價錢由下方標籤顯示）
const PERSON=/^(man|woman|old|user|users|user-circle|nurse|mood-|baby|friends|walk|run|swimming|yoga|karate|stretching|skateboarding|trekking)/;
const isPerson=it=>PERSON.test(it.icon)||!!it.say;
function imagePrompt(sc){
  const items=sc.items.map((it,i)=>`${i+1}. ${it.label}${isPerson(it)?'（人物'+(it.say?'，正在說話的樣子':'')+'）':''}${it.tag?'（旁邊有一個空白的小牌子，不要寫字）':''}`).join('\n');
  return `Black-and-white line drawing illustration for a Mandarin Chinese language classroom in Taiwan. Clean, simple, consistent black outlines on a pure white background, no shading, no color, no gray fills, like a friendly textbook illustration. Wide landscape composition; every item is large, clearly separated and easy for the teacher to point at from the back of the classroom. People look like ordinary people in Taiwan.
ABSOLUTELY NO TEXT anywhere: no Chinese characters, no letters, no numbers, no writing on signs, tags, boards or packages (leave them blank).
場景：${sc.place}（臺灣）
畫面中要有（由左到右排列，每一樣都清楚可見）：
${items}`;
}
async function genArt(sc){const url=await api.image(imagePrompt(sc));if(!url)throw{code:'invalid_json'};sc.img=url;sc.useImg=true;return sc}
async function addArt(sc,redo){
  if(!sc)return;if(sc.img&&!redo){sc.useImg=!sc.useImg;await P.persist(S.lesson);renderSlides();return}
  if(!confirm(`${redo?'重新':''}產生這張情境圖的 AI 黑白線條插畫？\n約需 20–40 秒，會使用一次 AI 額度。畫面上不會有文字，詞語與價錢顯示在圖下方的標籤。`))return;
  sc.busy=1;renderSlides();
  try{await genArt(sc);toast('插畫完成')}catch(e){toast(errMsg(e),6000)}
  delete sc.busy;await P.persist(S.lesson);renderSlides();
}

/* ---------- generate ---------- */
const ERR={cancelled:'已停止生成',mock:'預覽模式不會呼叫 AI',rate_limited:'使用量已達上限，請稍後再試',image_rejected:'有圖片無法讀取，請換一張清楚的照片',images_unavailable:'這裡無法傳送圖片，請改用 PDF 或 TXT',prompt_too_large:'教材太長，請分成較短的段落',invalid_json:'AI 回覆格式不完整，請再試一次',refused:'AI 無法處理這份教材，請換一份內容',nokey:'請先輸入 Gemini 金鑰'};
const errMsg=e=>ERR[e&&e.code]||(e&&e.code==='server'&&e.message)||(e&&e.name==='AbortError'?'已停止生成':'無法連到 AI 伺服器，請稍後再試');
function ovList(items){$('ovSteps').innerHTML=items.map(it=>`<li class="${it.st}"><span class="st-i">${ic(it.st==='done'?'check':it.st==='fail'?'alert-triangle':it.icon)}</span><span>${esc(it.label)}</span></li>`).join('')}
async function generate(){
  if(!hasMaterial()||!S.peds.length||!S.mods.length)return;
  const imgs=S.src==='photo'?S.images.map(i=>i.blob):S.pdfPages;
  const text=S.src==='file'?(($('fileText')?.value)??S.fileText):'';
  ctl=new AbortController();const sig=ctl.signal;const peds=[...S.peds];
  const items=[{label:'讀取教材，規劃課程架構',icon:'route',st:'now'},...unitTypes().map(t=>({label:MODS[t].name,icon:MODS[t].icon,st:''}))];
  $('ov').classList.remove('hide');$('ovTitle').textContent='正在設計教案';
  $('ovNote').textContent='約需 1–3 分鐘，請不要關閉頁面。';ovList(items);
  try{
    if(api.mode==='mock'){await P.mockGenerate(items,sig);return} // [平台] 預覽模式：直接用示範教案
    let mat=text;
    if(imgs.length){$('ovNote').textContent='讀取教材文字（OCR）…';const o=await callAI(ocrPrompt(imgs.length),imgs,null,sig,'ocr');mat=String(o&&o.text||'').trim();if(!mat)throw{code:'invalid_json'};$('ovNote').textContent='約需 1–3 分鐘，請不要關閉頁面。'}
    const raw=await callAI(planPrompt(mat,0),[],null,sig,'lesson');
    const L=normCore(raw||{},peds);
    if(!L.text.lines.length&&!L.vocab.length)throw{code:'invalid_json'};
    items[0].st='done';items.splice(1,items.length,...L.units.map(u=>({label:`${MODS[u.type].name}（${u.min} 分）`,icon:MODS[u.type].icon,st:'now'})));ovList(items);
    $('ovNote').textContent='各模組同時設計中…';
    await Promise.all(L.units.map(async(u,i)=>{
      try{Object.assign(u,normUnit(await callAI(unitPrompt(L,u),[],null,sig)||{},u),{state:'ok'});items[i+1].st='done'}
      catch(e){if(sig.aborted)throw e;u.state='fail';u.err=errMsg(e);items[i+1].st='fail'}
      ovList(items);
    }));
    const sc=L.units.filter(u=>u.state==='ok'&&SCENE_TYPES.includes(u.type)); // [平台] 情境線條圖
    if(sc.length){$('ovNote').textContent='設計情境圖與看圖提問…';await Promise.all(sc.map(async u=>{try{u.scenes=await genScenes(L,u,sig)}catch(e){if(sig.aborted)throw e}}))}
    if(S.art){const all=L.units.flatMap(u=>u.scenes||[]);if(all.length){$('ovNote').textContent=`繪製情境插畫（${all.length} 張）…`;await Promise.all(all.map(sc=>genArt(sc).catch(e=>{if(sig.aborted)throw e})))}}
    const fails=L.units.filter(u=>u.state==='fail').length;
    L.id='L'+Date.now().toString(36);L.at=Date.now();
    S.lesson=L;S.ans={};S.cando={};S.slide=0;store.set('hybkt2_last',L);addHist(L);
    await P.persist(L); // [平台] 存進資料庫
    $('ov').classList.add('hide');showOut();toast(fails?`完成，但有 ${fails} 個模組失敗，可到「教案」分頁重新生成`:'完成！可以開始上課了',5000);
    // [平台] 經老師確認後，自動產生 AI 示範音
    if(S.teacher&&TT.items(S.lesson).length)setTimeout(()=>{if(confirm(`教案完成！要現在產生 AI 示範音嗎？\n\n共 ${TT.items(S.lesson).length} 句，約 1–3 分鐘，可以邊看教案邊等。\n不需要的話按「取消」，之後也可以在簡報的「更多 → AI 示範音」產生。`))TT.run(S.lesson,()=>D.bar())},600);
  }catch(e){
    $('ov').classList.add('hide');if(!(e&&e.code==='cancelled'))toast(errMsg(e),6000);
  }
}
function addHist(L){const h=store.get('hybkt2_hist',[]).filter(x=>x.id!==L.id);h.unshift({id:L.id,title:L.title,vocab:L.vocab.map(v=>v.w),at:Date.now()});store.set('hybkt2_hist',h.slice(0,30))}
async function regenUnit(i,extra=''){
  const L=S.lesson,u=L.units[i];if(!u||S.busy[i])return;
  if(L.demo){toast('示範教案無法重新生成，請先建立自己的教案');return}
  if(api.mode==='mock'){toast(ERR.mock);return}
  S.busy[i]=1;renderPlan();toast(`正在重新設計「${MODS[u.type].name}」…`,8000);
  const c=new AbortController();
  try{Object.assign(u,normUnit(await callAI(unitPrompt(L,u,extra),[],null,c.signal)||{},u),{state:'ok',err:''});store.set('hybkt2_last',L);await P.persist(L);toast(`「${MODS[u.type].name}」已更新`)}
  catch(e){toast(errMsg(e),6000)}
  delete S.busy[i];S.ans={};renderAll();
}

/* ---------- output ---------- */
const pedTags=a=>(a||[]).map(k=>`<span class="tag ${k}">${PED[k].name}</span>`).join('');
const modeTag=m=>`<span class="mode">${ic(MODES[m][1])}${MODES[m][0]}</span>`;
const flatSlides=()=>{const L=S.lesson;const out=[{kind:'cover',icon:'school',title:L.title,lines:[],words:[],qs:[],moves:[],items:[],ped:L.peds,note:L.summary,why:'開場說明本課目標與成果。',u:-1,step:'',mode:'class',min:0,prompt:''}];
  const sceneSlide=(u,ui,sc)=>({kind:'scene',u:ui,scene:sc,step:sc.form?'情境提問：'+sc.form.replace(/\s/g,''):'情境提問',icon:sc.icon,title:`看圖說說：${sc.place}`,lines:[],words:[],qs:[],moves:[],items:[],form:'',ped:u.ped,mode:'class',min:0,prompt:'',note:sc.form?`這張圖專門練「${sc.form}」：每題明知故問請學生說出不同的句子，但都用同一個構式；再用索取性問題讓學生用這個構式說自己的事。`:'先問明知故問的問題（答案在圖上），確認學生說得出目標詞彙和構式；再問索取性問題，請學生用同樣的構式說自己的事。可以按「遮詞語」讓學生自己說出名稱。',why:'展示性問題練形式，參考性問題引出真實溝通（Long & Sato, 1983）。'});
  const nf=f=>String(f||'').replace(/\s/g,'');
  let cs=0;
  L.units.forEach((u,ui)=>{const scs=scenesOf(u);const used=new Set();
    if(L.sessions>1&&u.sess&&u.sess!==cs){cs=u.sess;const us=L.units.filter(y=>y.sess===cs);
      out.push({kind:'cover',sessHead:cs,u:-1-cs,icon:'calendar-event',title:`第 ${cs} 堂`,lines:[],words:[],qs:[],moves:[],items:[],ped:L.peds,note:us.map(y=>y.title||MODS[y.type].name).join(' → '),why:`本堂 60 分鐘：${us.map(y=>`${MODS[y.type].name} ${y.min}′`).join('、')}。`,step:'',mode:'class',min:0,prompt:''})}
    u.slides.forEach((x,k)=>{out.push({...x,u:ui});
      // 句型頁之後接該構式的情境圖（同一構式的最後一頁之後）
      if(x.form){const sc=scs.find(z=>z.form&&nf(z.form)===nf(x.form)&&!used.has(z));const nextSame=u.slides.slice(k+1).some(y=>nf(y.form)===nf(x.form));if(sc&&!nextSame){used.add(sc);out.push(sceneSlide(u,ui,sc))}}});
    scs.filter(z=>!used.has(z)).forEach(sc=>out.push(sceneSlide(u,ui,sc)))});
  return out};
const flatQuiz=()=>S.lesson.units.flatMap((u,ui)=>u.quiz.map((q,qi)=>({...q,u:ui,qi,key:`u${ui}q${qi}`})));
function showOut(){
  if(!S.lesson)return;P.hideViews();
  $('home').classList.add('hide');$('goList').classList.toggle('hide',S.teacher||PUB.length<2);
  $('prep').classList.add('hide');$('bar').classList.add('hide');$('out').classList.remove('hide');$('goOut').classList.add('hide');
  renderAll();window.scrollTo(0,0);
}
function renderAll(){
  const L=S.lesson;
  $('sampleNote').classList.toggle('hide',!L.demo);
  $('oMeta').innerHTML=`<span class="tag">TBCL 第 ${esc(L.tbcl)} 級</span><span class="tag">${ic('clock-hour-4')}${L.sessions>1?`${esc(L.sessions)} 堂・`:''}${esc(L.minutes)} 分鐘</span>${pedTags(L.peds)}`;
  $('oTitle').textContent=L.title;$('oSum').textContent=L.summary;
  $('oMods').innerHTML=L.units.map((u,i)=>`${L.sessions>1&&u.sess&&u.sess!==L.units[i-1]?.sess?`<b class="sesslbl">第 ${u.sess} 堂</b>`:''}<span class="tag gray">${ic(MODS[u.type].icon)}${MODS[u.type].name}・${u.min}′</span>`).join('');
  S.slides=flatSlides();S.qs=flatQuiz();
  renderSlides();renderPlan();renderActs();renderSheet();renderAna();renderPubBtn();P.renderOutExtras();
  document.body.classList.toggle('student',!S.teacher||S.stuPrev);
  $('stuPrev').innerHTML=`${ic(S.stuPrev?'eye-off':'eye')}${S.stuPrev?'回到老師畫面':'學生畫面預覽'}`;
  const cur=document.querySelector('#tabs [aria-selected=true]');if(cur&&cur.classList.contains('tonly')&&(!S.teacher||S.stuPrev))selTab('slides');
}
function selTab(k){document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===k));['slides','plan','acts','sheet','ana','res'].forEach(x=>$('t-'+x).classList.toggle('hide',x!==k));if(k==='slides')goSlide(S.slide);if(k==='res')P.renderResults()}
function showHome(){if(P.showHome())return;$('out').classList.add('hide');$('prep').classList.add('hide');$('bar').classList.add('hide');$('home').classList.remove('hide');$('goList').classList.add('hide');
  $('homeList').innerHTML=PUB.length?PUB.map((l,i)=>pubItem(l,i,false)).join(''):'<p class="hint">老師還沒有發佈課程。</p>';window.scrollTo(0,0)}
function pubItem(l,i,teacher){return `<div class="pitem"><span class="pi">${ic('book-2')}</span><div class="grow"><b>${esc(l.title)}</b><div class="meta" style="margin:2px 0 0"><span class="tag">TBCL 第 ${esc(l.tbcl)} 級</span>${(l.units||[]).slice(0,6).map(u=>MODS[u.type]?`<span class="tag gray">${ic(MODS[u.type].icon)}</span>`:'').join('')}</div></div><button class="btn sm" type="button" data-openpub="${i}">開啟</button>${teacher?`<button class="btn sm ghost" type="button" data-unpub="${i}" aria-label="取消發佈">${ic('x')}</button>`:''}</div>`}
function renderPubList(){$('pubCard').classList.toggle('hide',!PUB.length||!S.teacher);$('pubList').innerHTML=PUB.map((l,i)=>pubItem(l,i,true)).join('')}
function renderPubBtn(){$('tRow').classList.toggle('hide',!S.teacher);$('pubBtn').innerHTML=`${ic('download')}匯出教案檔`;$('pubBtn').classList.toggle('hide',S.stuPrev)}
function showPrep(){if(!S.teacher)return showHome();P.hideViews();$('home').classList.add('hide');$('out').classList.add('hide');$('prep').classList.remove('hide');$('bar').classList.remove('hide');$('goOut').classList.toggle('hide',!S.lesson);updateDemo();window.scrollTo(0,0)}
function updateDemo(){$('demoText').textContent='先看看成果長什麼樣子：示範教案「週末去市集」'}

/* slides */
const pyBlock=l=>`${S.showPy&&l.py?`<span class="py">${esc(l.py)}</span>`:''}`;
// [平台] 投影片翻譯（學生母語）：課文句子與構式例句有翻譯，生詞卡顯示詞義
const trOf=zh=>{const L=S.lesson,k=clean(zh);for(const l of L.text.lines)if(clean(l.zh)===k)return l.tr;for(const c of L.cx)for(const e of c.ex)if(clean(e.zh)===k)return e.tr;return ''};
const trBlock=t=>S.showTr&&t?`<span class="trl">${esc(t)}</span>`:'';
const vocabOf=w=>S.lesson.vocab.find(v=>v.w===w);
function formHtml(f){return String(f).split(/[＋+]/).map(p=>p.trim()).filter(Boolean).map(p=>{const m=p.match(/^[［\[](.+)[］\]]$/);return m?`<span class="slot">${esc(m[1])}</span>`:`<span>${esc(p)}</span>`}).join('<span class="plus">＋</span>')}
function sceneHtml(sc){
  if(sc.busy)return `<div class="scene img"><div class="sc-wait">${ic('clock-hour-4')}正在繪製插畫，約 20–40 秒…</div></div>`;
  if(sc.img&&sc.useImg!==false)return `<div class="scene img ${S.hideLbl?'nolbl':''}"><img src="${esc(sc.img)}" alt="${esc(sc.place)}的情境插畫"><div class="sc-legend">${sc.items.map(it=>`<button type="button" class="sc-chip ${isPerson(it)?'person':''}" data-say="${esc(it.label)}">${ic(it.icon)}<b>${esc(it.label)}</b>${it.tag?`<span class="sc-tag">${esc(it.tag)}</span>`:''}${it.say?`<i class="q">「${esc(it.say)}」</i>`:''}</button>`).join('')}</div></div>`;
  return `<div class="scene ${S.hideLbl?'nolbl':''}"><div class="sc-items n${sc.items.length}">${sc.items.map(it=>`<button type="button" class="sc-it" data-say="${esc(it.label)}"><span class="sc-ic">${ic(it.icon)}</span>${it.say?`<span class="sc-bub">${esc(it.say)}</span>`:''}<b class="sc-l">${esc(it.label)}</b>${it.tag?`<span class="sc-tag">${esc(it.tag)}</span>`:''}</button>`).join('')}</div><div class="sc-ground"></div></div>`;
}
function slideHtml(x,i,n){
  const L=S.lesson,u=L.units[x.u];
  const head=`<div class="ph"><span style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">${u?`<span class="tag gray">${ic(MODS[u.type].icon)}${MODS[u.type].name}</span>`:''}${x.step?`<span>${esc(x.step)}</span>`:''}</span><span>${i+1} / ${n}</span></div>`;
  let b='';
  if(x.audio)b+=`<div class="player"><button type="button" class="play" data-playtext="${i}">${ic('player-play')}播放${x.blind?'（只聽）':'課文'}</button>${x.blind?`<span class="blindmark">${ic('eye-off')}先不看課文，仔細聽</span>`:''}</div>`;
  if(x.usetext&&!x.blind)b+=L.text.lines.map(l=>`<p class="big">${pyBlock(l)}${l.sp?`<span class="sp">${esc(l.sp)}</span>`:''}${esc(l.zh)}${trBlock(l.tr)}</p>`).join('');
  if(x.form)b+=`<div class="form">${formHtml(x.form)}</div>`;
  if(x.lines.length&&!(x.blind))b+=x.lines.map(l=>`<p class="big">${pyBlock(l)}${esc(l.zh)} <button type="button" class="spk" data-say="${esc(l.zh)}" aria-label="朗讀">${ic('volume')}</button>${trBlock(l.tr||trOf(l.zh))}</p>`).join('');
  if(x.words.length)b+=`<div class="words">${x.words.map(w=>{const v=vocabOf(w);return `<button type="button" class="wcard" data-say="${esc(w)}">${ic(v?v.icon:'bulb')}<b>${esc(w)}</b>${S.showPy&&v?`<small>${esc(v.py)}</small>`:''}${S.showTr&&v&&v.tr?`<small class="trw">${esc(v.tr)}</small>`:''}</button>`}).join('')}</div>`;
  if(x.moves.length)b+=`<div class="moves">${x.moves.map((m,j)=>`<div class="mv"><small>${j+1}. ${esc(m.label)}</small><span>${esc(m.zh)}</span></div>`).join('')}</div>`;
  if(x.qs.length)b+=`<ol class="qs">${x.qs.map((q,j)=>`<li>${j+1}. ${esc(q.q)}${q.a?`<span class="a">${esc(q.a)}</span>`:''}</li>`).join('')}</ol>`;
  if(x.items.length)b+=`<ul>${x.items.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`;
  if(x.scene)b+=sceneHtml(x.scene);
  if(x.prompt)b+=`<div class="prompt">${ic(MODES[x.mode]?MODES[x.mode][1]:'hand-finger')}<span>${esc(x.prompt)}</span></div>`;
  const foot=x.kind!=='cover'?`<div class="foot">${MODES[x.mode]?`<span>${ic(MODES[x.mode][1])}${MODES[x.mode][0]}</span>`:''}${x.min?`<span>${ic('clock-hour-4')}${x.min} 分</span>`:''}</div>`:'';
  return `<article class="slide ${x.kind==='cover'?'cover':''}" data-i="${i}">${head}<div class="ttl">${ic(x.icon||'school')}<h3>${esc(x.title)}</h3></div>${b}${foot}${x.qs.some(q=>q.a)?`<button type="button" class="btn sm ansbtn" data-ans="${i}">答案</button>`:''}</article>`;
}
/* plan */
function renderPlan(){
  const L=S.lesson;let h='';
  L.units.forEach((u,i)=>{
    const m=MODS[u.type];
    if(L.sessions>1&&u.sess&&u.sess!==L.units[i-1]?.sess)h+=`<h2 class="sesshead">${ic('calendar-event')}第 ${u.sess} 堂<small>60 分鐘</small></h2>`;
    h+=`<section class="unit"><div class="uhead"><span class="uicon">${ic(m.icon)}</span><div><div class="meta">${u.phase?`<span class="tag gray">${esc(u.phase)}</span>`:''}<span class="tag">${ic('clock-hour-4')}${u.min} 分鐘</span>${pedTags(u.ped)}</div><h3>${esc(u.title||m.name)}</h3></div><button type="button" class="btn sm u-r" data-regen="${i}" ${S.busy[i]?'disabled':''}>${ic('refresh')}${S.busy[i]?'生成中':'重新生成'}</button></div>
    ${u.goal?`<p class="ugoal"><b>目標：</b>${esc(u.goal)}</p>`:''}
    ${u.state==='fail'?`<p class="why" style="border-color:var(--zhu)">${esc(u.err||'這個模組生成失敗')}，請按「重新生成」。</p>`:''}
    ${u.steps.length?`<table class="pl"><thead><tr><th>時間</th><th>步驟</th><th>教師活動與提問</th><th>學生活動</th><th>互動</th><th>檢核・教具</th></tr></thead><tbody>${u.steps.map(x=>`<tr>
      <td class="m" data-l="時間">${x.min||'—'} 分</td>
      <td data-l="步驟"><div class="stp">${ic(x.icon)}<span>${esc(x.name)}</span></div>${x.goal?`<small>${esc(x.goal)}</small>`:''}</td>
      <td data-l="教師">${esc(x.t)}${x.ask.length?`<ul class="ask">${x.ask.map(a=>`<li>${a.icon?`<span class="acue">${ic(a.icon)}${esc(a.cue||'')}</span>`:''}${esc(a.q)}${a.a?`<span class="ea">→ ${esc(a.a)}</span>`:''}</li>`).join('')}</ul>`:''}</td>
      <td data-l="學生">${esc(x.s)}</td>
      <td data-l="互動">${modeTag(x.mode)}</td>
      <td data-l="檢核">${esc(x.check)}${x.tools?`<div class="small">${ic('bulb')} ${esc(x.tools)}</div>`:''}</td></tr>`).join('')}</tbody></table>`:''}
    </section>`;
  });
  h+=`<div class="lessonx">`;
  if(L.cx.length)h+=`<section class="unit cx"><h3 style="margin:0 0 6px;display:flex;gap:8px;align-items:center">${ic('puzzle')}目標構式</h3>${L.cx.map(c=>`<div style="margin-bottom:12px"><div class="small">${esc(c.name)}${(()=>{const g=gpFind(c.gp);return g?` <span class="lvb">TBCL 語法點・${esc(g[0])}・第 ${g[1]} 級</span>`:''})()}</div><div class="form">${formHtml(c.form)}</div><div>${esc(c.meaning)}</div>${c.ex.map(e=>`<div class="zh" style="font-size:18px">${esc(e.zh)}<span class="py2">${esc(e.py)}</span></div>`).join('')}${c.tip?`<div class="why"><b>教學提示</b>${esc(c.tip)}</div>`:''}${c.err?`<div class="why"><b>常見偏誤</b>${esc(c.err)}</div>`:''}</div>`).join('')}</section>`;
  if(L.board.length)h+=`<section class="unit"><h3 style="margin:0 0 8px;display:flex;gap:8px;align-items:center">${ic('chalkboard')}板書設計</h3><div class="board">${L.board.map(b=>`<div>${esc(b)}</div>`).join('')}</div></section>`;
  if(L.errors.length)h+=`<section class="unit"><h3 style="margin:0 0 8px;display:flex;gap:8px;align-items:center">${ic('alert-triangle')}預期偏誤與處理</h3>${L.errors.map(e=>`<div style="margin-bottom:10px"><div class="zh" style="font-size:18px;color:var(--zhu)">${esc(e.err)}</div><div>${esc(e.fix)}</div></div>`).join('')}</section>`;
  if(L.diff.up||L.diff.down)h+=`<section class="unit"><h3 style="margin:0 0 8px;display:flex;gap:8px;align-items:center">${ic('stairs-up')}差異化教學</h3>${L.diff.up?`<p><b>${ic('stairs-up')} 延伸：</b>${esc(L.diff.up)}</p>`:''}${L.diff.down?`<p><b>${ic('stairs-down')} 鷹架：</b>${esc(L.diff.down)}</p>`:''}</section>`;
  if(L.hw.length)h+=`<section class="unit"><h3 style="margin:0 0 8px;display:flex;gap:8px;align-items:center">${ic('home-2')}作業</h3><ol style="margin:0;padding-left:1.3em">${L.hw.map(x=>`<li>${esc(x)}</li>`).join('')}</ol></section>`;
  h+='</div>';
  $('plan').innerHTML=h;
}
function planText(){const L=S.lesson;
  return `${L.title}（TBCL 第 ${L.tbcl} 級・${L.minutes} 分鐘・${L.peds.map(k=>PED[k].name).join('＋')}）\n${L.summary}\n\n`+
  L.units.map((u,i)=>`${L.sessions>1&&u.sess&&u.sess!==L.units[i-1]?.sess?`\n＝＝ 第 ${u.sess} 堂（60 分鐘）＝＝\n`:''}【${MODS[u.type].name}】${u.title}（${u.phase}，${u.min} 分）\n目標：${u.goal}\n`+u.steps.map((x,i)=>`${i+1}. ${x.name}（${x.min} 分，${MODES[x.mode][0]}）\n   老師：${x.t}\n${x.ask.map(a=>`   問：${a.q}　→ ${a.a}`).join('\n')}${x.ask.length?'\n':''}   學生：${x.s}\n   檢核：${x.check}`).join('\n')).join('\n\n')+
  `\n\n【板書】\n${L.board.join('\n')}\n\n【預期偏誤】\n${L.errors.map(e=>`${e.err}：${e.fix}`).join('\n')}\n\n【差異化】\n延伸：${L.diff.up}\n鷹架：${L.diff.down}\n\n【作業】\n${L.hw.map((x,i)=>`${i+1}. ${x}`).join('\n')}`}

/* activities */
function renderActs(){
  const L=S.lesson;const acts=L.units.flatMap(u=>u.acts.map(a=>({...a,ut:u.type})));
  $('acts').innerHTML=acts.map(a=>`<article class="act"><div class="meta"><span class="tag gray">${ic(MODS[a.ut].icon)}${MODS[a.ut].name}</span>${pedTags(a.ped)}</div><h3>${esc(a.name)}</h3>
  <div class="facts"><span>${ic(/兩|pair/.test(a.group)?'users':/個/.test(a.group)?'user':'users-group')}${esc(a.group)}</span>${a.min?`<span>${ic('clock-hour-4')}${a.min} 分鐘</span>`:''}${a.goal?`<span>${ic('target')}${esc(a.goal)}</span>`:''}</div>
  <div class="why"><b>設計依據</b>${esc(a.why)}</div><ol>${a.steps.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>
  ${a.cards.length?`<div class="rcards">${a.cards.map(c=>`<div class="rcard"><b>${ic('id-badge')}${esc(c.role)}</b><div>${esc(c.text)}</div></div>`).join('')}</div>`:''}
  ${a.output?`<div class="outp">${ic('flag-2')}<span><b>成果：</b>${esc(a.output)}</span></div>`:''}</article>`).join('')||'<p class="hint">這份教案沒有獨立的課室活動</p>';
}

/* worksheet */
const clean=t=>String(t).replace(/[\s。，、！？：；,.!?:;「」『』"'（）()]/g,'');
const SKICON={'聽':'ear','詞彙':'cards','讀':'book','句型':'puzzle','情境':'messages','說':'microphone','寫':'pencil'};
function renderSheet(){
  const L=S.lesson;let h='';
  if(L.text.lines.length)h+=`<div class="blk"><h3>${ic(L.text.kind==='passage'?'book':'messages')}課文${L.text.title?`：${esc(L.text.title)}`:''}</h3><button type="button" class="lplay" data-playtext="all">${ic('player-play')}播放整段</button>${L.text.lines.map(l=>`<div class="line"><span class="sp">${esc(l.sp)}</span><div><span class="zh">${esc(l.zh)}</span>${S.showPy?`<span class="py2">${esc(l.py)}</span>`:''}<span class="tr">${esc(l.tr)}</span></div><button type="button" class="spk2" data-say="${esc(l.zh)}" aria-label="朗讀">${ic('volume')}</button></div>`).join('')}</div>`;
  if(L.vocab.length)h+=`<div class="blk"><h3>${ic('cards')}生詞（點一下聽發音）</h3><div class="vgrid">${L.vocab.map(v=>`<button type="button" class="vc" data-say="${esc(v.w)}">${ic(v.icon)}<span class="w">${esc(v.w)}</span><span class="p">${esc(v.py)} ${esc(v.pos)}</span>${S.teacher&&!S.stuPrev?lvBadge(v.w):''}<span class="t">${esc(v.tr)}</span></button>`).join('')}</div></div>`;
  const groups=SKILLS.map(k=>[k,S.qs.map((q,i)=>[q,i]).filter(([q])=>q.skill===k)]).filter(([,a])=>a.length);
  groups.forEach(([k,a])=>{h+=`<div class="blk"><h3>${ic(SKICON[k])}${k==='聽'?'聽力':k==='讀'?'閱讀理解':k}練習</h3>${a.map(([q,i])=>quizHtml(q,i)).join('')}</div>`});
  if(L.cando.length)h+=`<div class="blk"><h3>${ic('list-check')}自我檢核</h3><div class="cando">${L.cando.map((c,i)=>`<div class="cd"><span>${esc(c)}</span><div class="lv">${['還不會','有點會','我會了'].map((t,j)=>`<button type="button" data-cd="${i}" data-v="${j}" aria-pressed="${S.cando[i]===j}">${t}</button>`).join('')}</div></div>`).join('')}</div></div>`;
  if(L.rubric.length)h+=`<div class="blk"><h3>${ic('clipboard-text')}任務表現規準（老師評分用）</h3><table class="rub"><thead><tr><th>規準</th><th>優</th><th>可</th><th>待加強</th></tr></thead><tbody>${L.rubric.map(r=>`<tr><td data-l="規準"><b>${esc(r.c)}</b></td>${['優','可','待加強'].map((t,j)=>`<td data-l="${t}">${esc(r.lv[j]||'')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  $('sheet').innerHTML=h;O.sheetExtras();markModel($('sheet'));updScore();
}
function quizHtml(q,i){
  const a=S.ans[i],done=a&&a.done;let body='';if(a&&a.wait)return `<div class="q" data-qi="${i}"><div class="qh"><span class="qn">${i+1}.</span><span class="qt">${esc(q.q)}</span></div><p class="small">${ic('clock-hour-4')} 送出中…</p></div>`;
  if(q.type!=='order'){
    const opts=q.type==='fill'?q.bank:q.opts;
    body=`${q.type==='listen'?`<button type="button" class="lplay" data-sayq="${i}">${ic('player-play')}聽一聽</button>`:''}<div class="opts">${opts.map(o=>{const cls=done?(clean(o)===clean(q.ans)?'ok':(a.pick===o?'no':'')):'';return `<button type="button" class="opt ${cls}" data-q="${i}" data-o="${esc(o)}" ${done?'disabled':''}>${esc(o)}</button>`}).join('')}</div>`;
  }else{
    const built=a?.built||[];const pool=q.chunks.map((c,j)=>j).filter(j=>!built.includes(j));
    body=`<div class="built" aria-label="你的句子">${built.map(j=>`<button type="button" class="ck" data-q="${i}" data-back="${j}" ${done?'disabled':''}>${esc(q.chunks[j])}</button>`).join('')||'<span class="small" style="padding:10px">依序點下面的詞塊</span>'}</div>
    <div class="pool">${pool.map(j=>`<button type="button" class="ck" data-q="${i}" data-pick="${j}">${esc(q.chunks[j])}</button>`).join('')}</div>
    ${!done&&built.length===q.chunks.length?`<button type="button" class="btn pri" data-check="${i}">檢查</button>`:''}`;
  }
  const qt=q.type==='fill'&&done&&a.ok?q.q.replace(/＿+|_+/,`【${q.ans}】`):q.q;
  return `<div class="q" data-qi="${i}"><div class="qh"><span class="qn">${i+1}.</span><span class="qt">${esc(qt)}</span></div><div class="meta">${pedTags(q.ped)}</div>${body}${done?`<div class="fb ${a.ok?'ok':'no'}">${a.ok?'答對了！':`正確答案：${esc(q.ans)}`}　${esc(q.why)}</div>`:''}</div>`;
}
function updScore(){const n=S.qs.length,d=Object.values(S.ans).filter(a=>a.done),ok=d.filter(a=>a.ok).length;
  $('scoreTxt').textContent=d.length?`答對 ${ok} / ${n} 題`:`共 ${n} 題`;$('scoreBar').style.width=n?`${ok/n*100}%`:'0'}
function rerenderQ(i){const el=document.querySelector(`#sheet .q[data-qi="${i}"]`);if(el)el.outerHTML=quizHtml(S.qs[i],i);updScore()}

/* ---------- TBCL analysis ---------- */
function corpus(L){const sec={'課文':[],'簡報':[],'教師提問':[],'活動':[],'評量':[]};const T=L.text.lines.map(l=>l.zh);
  sec['課文'].push(...T);
  L.units.forEach(u=>{u.slides.forEach(x=>{sec['簡報'].push(x.title,x.prompt,x.form,...x.lines.map(l=>l.zh),...x.words,...x.qs.map(q=>q.q),...x.items,...x.moves.map(m=>m.zh));if(x.audio||x.usetext)sec['簡報'].push(...T)});
    u.steps.forEach(st=>sec['教師提問'].push(...st.ask.map(a=>a.q+'\n'+a.a)));
    u.acts.forEach(a=>sec['活動'].push(...a.steps,...a.cards.map(c=>c.text),a.output));
    u.quiz.forEach(q=>sec['評量'].push(q.q,q.say,...q.opts,...q.chunks,...q.bank))});
  return Object.fromEntries(Object.entries(sec).map(([k,v])=>[k,v.filter(Boolean).join('\n')]))}
const cnt=(str,w)=>w?str.split(w).length-1:0;
function analyzeLesson(L){
  const t=+L.tbcl,C=corpus(L),newW=L.vocab.map(v=>v.w),newSet=new Set(newW),bank=new Set(bankWords(L.id));
  const stu=[C['課文'],C['簡報'],C['活動'],C['評量']].join('\n');
  const T=L.text.lines.map(l=>l.zh),content=[...T];
  L.units.forEach(u=>{u.slides.forEach(x=>{content.push(...x.lines.map(l=>l.zh),...x.words,...x.qs.map(q=>q.q),...x.items,...x.moves.map(m=>m.zh));if(x.audio||x.usetext)content.push(...T)});
    u.acts.forEach(a=>content.push(...a.cards.map(c=>c.text)));u.quiz.forEach(q=>content.push(q.q,q.say,...q.opts,...q.chunks,...q.bank))});
  const toks=seg(content.filter(Boolean).join('\n').replace(new RegExp(L.text.lines.map(l=>l.sp).filter(Boolean).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')||'^$','g'),''),new Set([...newSet,...bank]));
  const cat={known:0,new:0,same:0,over:0,out:0},over=new Map(),out=new Map();
  for(const w of toks){const l=lvOf(w);
    if(newSet.has(w))cat.new++;else if(bank.has(w)||(S.lowerKnown&&l>0&&l<t))cat.known++;
    else if(l===t)cat.same++;else if(l>t){cat.over++;over.set(w,(over.get(w)||0)+1)}else{cat.out++;if(w.length>1)out.set(w,(out.get(w)||0)+1)}}
  const total=toks.length||1;
  const rec=newW.map(w=>{const by={};let n=0;for(const k of Object.keys(C)){by[k]=cnt(C[k],w);n+=by[k]}return{w,n,by}});
  const old=[...bank].map(w=>[w,cnt(stu,w)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);
  return{t,cat,total,cov:(cat.known+cat.new)/total,rec,old,over:[...over].sort((a,b)=>b[1]-a[1]),out:[...out].sort((a,b)=>b[1]-a[1]),bankSize:bank.size}
}
function renderAna(){
  const L=S.lesson,R=analyzeLesson(L),pc=x=>(x*100).toFixed(x>=.995||x<.1?0:1);
  const met=R.rec.filter(r=>r.n>=S.rec).length,avg=R.rec.length?R.rec.reduce((a,r)=>a+r.n,0)/R.rec.length:0;
  const mx=Math.max(S.rec*1.6,...R.rec.map(r=>r.n));
  let h=`<section class="unit"><h3>${ic('analyze')}TBCL 分級分析</h3><p class="small" style="margin:0">依《TBCL 華語文詞表 2026 修訂版》與《臺灣華語文能力基準語法點表》自動計算。可理解度只看學生要讀、要聽的語料（課文、簡報上的句子與題目、角色卡、學習單），不含給學生的操作指令。</p>
  <div class="kpis"><div class="kpi ${R.cov<.95?'warn':''}"><b>${pc(R.cov)}%</b><span>可理解度（已學詞＋本課生詞）<br>建議 95% 以上</span></div>
  <div class="kpi ${met<R.rec.length?'warn':''}"><b>${met}/${R.rec.length}</b><span>新詞達到 ${S.rec} 次復現</span></div>
  <div class="kpi"><b>${avg.toFixed(1)}</b><span>新詞平均出現次數</span></div>
  <div class="kpi"><b>${R.old.length}</b><span>回收的舊詞（前幾課＋自訂，共 ${R.bankSize} 個）</span></div></div>
  <div class="stack" role="img" aria-label="詞彙組成">${[['known','c-known'],['new','c-new'],['same','c-same'],['over','c-over'],['out','c-out']].map(([k,c])=>`<i class="${c}" style="width:${R.cat[k]/R.total*100}%"></i>`).join('')}</div>
  <div class="legend"><span><i class="c-known"></i>已學 ${pc(R.cat.known/R.total)}%</span><span><i class="c-new"></i>本課生詞 ${pc(R.cat.new/R.total)}%</span><span><i class="c-same"></i>同級未教 ${pc(R.cat.same/R.total)}%</span><span><i class="c-over"></i>超出第 ${R.t} 級 ${pc(R.cat.over/R.total)}%</span><span><i class="c-out"></i>表外 ${pc(R.cat.out/R.total)}%</span></div></section>`;
  h+=`<section class="unit"><h3>${ic('repeat')}新詞復現</h3><p class="small" style="margin:0 0 6px">每個生詞在課文、簡報、老師提問、活動、評量中出現的次數；直線是目標 ${S.rec} 次。</p>${R.rec.map(r=>{const v=vocabOf(r.w);return `<div class="rrow"><span class="w">${v?ic(v.icon):''}${esc(r.w)}</span><span class="rbar"><i style="width:${Math.min(100,r.n/mx*100)}%;background:${r.n>=S.rec?'var(--ok)':'var(--zhu)'}"></i><u style="left:${S.rec/mx*100}%"></u></span><span class="n">${r.n}</span><span class="rsec">${Object.entries(r.by).filter(x=>x[1]).map(([k,n])=>`${k} ${n}`).join('・')||'沒有出現'}　${lvBadge(r.w)}</span></div>`}).join('')}
  ${met<R.rec.length?`<p style="margin:10px 0 0"><button type="button" class="btn sm pri" data-boost="1">${ic('refresh')}補強復現（重新設計「總結檢核」，加入不足的詞與舊詞）</button></p>`:''}</section>`;
  h+=`<section class="unit"><h3>${ic('arrows-shuffle')}舊詞回收</h3>${R.old.length?`<div class="wchips">${R.old.map(([w,n])=>`<span class="wchip">${esc(w)}<small>×${n}</small></span>`).join('')}</div>`:`<p class="small" style="margin:0">${R.bankSize?'這課沒有用到前幾課的詞。':'還沒有已學詞資料：在「新教案」第 5 步加入，或發佈幾課之後會自動累積。'}</p>`}</section>`;
  h+=`<section class="unit"><h3>${ic('alert-triangle')}超出等級與表外詞</h3><p class="small" style="margin:0 0 6px">不是本課生詞、但等級高於第 ${R.t} 級的詞：上課時要加註解、換成較簡單的詞，或列為生詞。</p>${R.over.length?`<div class="wchips">${R.over.map(([w,n])=>`<span class="wchip">${esc(w)}<small>第 ${lvOf(w)} 級・×${n}</small></span>`).join('')}</div>`:'<p class="small">沒有超出等級的詞。</p>'}
  ${R.out.length?`<p class="small" style="margin:10px 0 6px">不在 TBCL 詞表中的詞（多為專有名詞、詞組或新詞）：</p><div class="wchips">${R.out.slice(0,30).map(([w,n])=>`<span class="wchip">${esc(w)}<small>×${n}</small></span>`).join('')}</div>`:''}</section>`;
  h+=`<section class="unit"><h3>${ic('puzzle')}語法點對應</h3>${L.cx.map(c=>{const g=gpFind(c.gp);return `<div style="padding:8px 0;border-bottom:1px solid var(--line)"><div class="form" style="font-size:20px;margin:0">${formHtml(c.form)}</div>${g?`<div><span class="lvb ${g[1]>R.t?'over':''}">TBCL 語法點・第 ${g[1]} 級</span> <b>${esc(g[0])}</b></div><div class="small">基準例句：${esc(g[2])}</div>`:`<div class="small">${c.gp?`AI 標註「${esc(c.gp)}」，但在語法點表中找不到相同名稱`:'沒有對應的 TBCL 語法點'}</div>`}</div>`}).join('')||'<p class="small">這課沒有句型模組。</p>'}</section>`;
  h+=`<section class="unit"><h3>${ic('hierarchy-2')}詞族延伸（差異化補充）</h3><p class="small" style="margin:0 0 6px">與生詞共用字、等級不超過第 ${R.t+1} 級的 TBCL 詞，可給程度較快的學生延伸。</p>${L.vocab.map(v=>{const f=family(v.w,R.t);return f.length?`<div style="padding:6px 0"><b class="kai" style="font-size:19px">${esc(v.w)}</b>　<span class="wchips" style="display:inline-flex">${f.map(([w,l,py])=>`<span class="wchip">${esc(w)}<small>${esc(py)}・${l}</small></span>`).join('')}</span></div>`:''}).join('')}</section>`;
  $('ana').innerHTML=h;
}
function boost(){
  const L=S.lesson;if(L.demo){toast('示範教案無法重新生成，請先建立自己的教案');return}
  const R=analyzeLesson(L),under=R.rec.filter(r=>r.n<S.rec);const i=L.units.findLastIndex(u=>u.type==='wrap');
  const bank=bankWords(L.id).slice(0,20);
  regenUnit(i<0?L.units.length-1:i,`以下本課新詞目前復現不足（括號內為目前整堂課的次數，目標 ${S.rec} 次）：${under.map(r=>`${r.w}（${r.n}）`).join('、')}。請在這個模組的老師提問、簡報（用 words 頁或 practice 頁）、活動與 quiz 中，讓每個詞至少再出現 ${Math.max(2,S.rec-Math.min(...under.map(r=>r.n)))} 次，用有意義的新例句而不是單純重複。${bank.length?`同時在例句中回收這些已學詞：${bank.join('、')}。`:''}`);
}

/* ---------- speech ---------- */
function markModel(root){const L=S.lesson;if(!root||!L)return;root.querySelectorAll('[data-say]').forEach(el=>el.classList.toggle('hasm',!!AU.modelPath(L,el.dataset.say)))}
function voices(){try{const v=speechSynthesis.getVoices();const tw=v.filter(x=>/zh[-_]TW/i.test(x.lang));return tw.length?tw:v.filter(x=>/^zh/i.test(x.lang))}catch(e){return[]}}
let playing=null,playTok=0;
function stopSpeak(){playTok++;try{speechSynthesis.cancel()}catch(e){}AU.stop();if(playing){setPlay(playing,false);playing=null}}
function tts(l,vs,spk){return new Promise(ok=>{
  if(!('speechSynthesis' in window)){toast('這個瀏覽器不支援朗讀');return ok()}
  const u=new SpeechSynthesisUtterance(l.zh);u.lang='zh-TW';u.rate=S.slow?.7:.92;const vi=spk.indexOf(l.sp||'');if(vs.length)u.voice=vs[vi%vs.length];if(spk.length>1&&vs.length<2)u.pitch=vi%2?1.25:.9;
  const t=setTimeout(ok,1500+String(l.zh).length*450/(S.slow?.7:.92));u.onend=u.onerror=()=>{clearTimeout(t);ok()};speechSynthesis.speak(u)})}
async function speakLines(lines,btn){
  // [平台] 有老師示範音就播示範音，沒有才用系統語音
  if(playing===btn&&btn){stopSpeak();return}
  stopSpeak();const tok=++playTok;playing=btn||null;btn&&setPlay(btn,true);
  const vs=voices();const spk=[...new Set(lines.map(l=>l.sp||''))];
  for(const l of lines){if(tok!==playTok)return;const path=AU.modelPath(S.lesson,l.zh)||TT.path(S.lesson,l.zh);
    if(path){try{await AU.playPath(path,S.slow?.75:1);continue}catch(e){}}
    if(tok!==playTok)return;await tts(l,vs,spk)}
  if(tok===playTok&&playing===btn){playing=null;btn&&setPlay(btn,false)}
}
function setPlay(btn,on){if(!btn.isConnected)return;btn.innerHTML=btn.innerHTML.replace(/<svg[\s\S]*?<\/svg>/,ic(on?'player-stop':'player-play'))}
const say=t=>speakLines([{zh:t}],null);

/* ---------- downloads ---------- */
const fname=x=>String(x).replace(/　/g,' ').replace(/[^\p{L}\p{N} ._-]/gu,'').trim().replace(/\s+/g,' ')||'lesson';
async function save(name,data){
  if(dlFn){try{await dlFn.save({filename:name,data});toast('已下載：'+name)}catch(e){if(e&&e.code!=='declined')toast('無法下載：'+(e.message||e.code))}return}
  try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/html'}));a.download=name;a.click();toast('已下載：'+name)}catch(e){toast('這裡無法下載檔案')}
}
const FONTS='<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.31.0/dist/tabler-icons-outline.min.css"><link href="https://fonts.googleapis.com/css2?family=LXGW+WenKai+TC:wght@400;700&family=Noto+Sans+TC:wght@400;700&display=swap" rel="stylesheet">';
function a4Html(key){
  const L=S.lesson,Q=S.qs;const grid=w=>[...w].map(ch=>`<span class="g"><i>${esc(ch)}</i></span><span class="g"></span><span class="g"></span>`).join('');
  let n=0;const secs=SKILLS.map(k=>[k,Q.filter(q=>q.skill===k)]).filter(([,a])=>a.length).map(([k,a])=>`<h3>${ic(SKICON[k])} ${k==='聽'?'聽力（聽老師念）':k==='讀'?'閱讀理解':k}</h3><ol start="${n+1}">${a.map(x=>{n++;let b='';
    if(x.type==='mc'||x.type==='listen')b=`<div class="op">${x.opts.map((o,j)=>`<span>(${'ABCDE'[j]}) ${esc(o)}</span>`).join('')}</div>`;
    if(x.type==='fill')b=`<div class="op">詞庫：${x.bank.map(esc).join('　')}</div>`;
    if(x.type==='order')b=`<div class="op">${x.chunks.map(c=>`<span class="bx">${esc(c)}</span>`).join(' ')}</div><div class="ln"></div>`;
    return `<li><div>${x.type==='mc'||x.type==='listen'?'(　　) ':''}${esc(x.q)}</div>${b}${key?`<div class="key">答案：${esc(x.ans)}　${esc(x.why)}${x.type==='listen'?`<br>聽力稿：${esc(x.say||'播放整段課文')}`:''}</div>`:''}</li>`}).join('')}</ol>`).join('');
  return `<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(L.title)} 學習單${key?'（解答）':''}</title>${FONTS}
<style>@page{size:A4;margin:14mm}body{font:12pt/1.6 "Noto Sans TC",sans-serif;color:#111;max-width:182mm;margin:auto;padding:10px}h1{font:700 20pt "LXGW WenKai TC",serif;margin:0}h2{font-size:13pt;border-bottom:1.5px solid #1d6f86;color:#1d6f86;margin:16px 0 8px;padding-bottom:2px}h3{font-size:12pt;margin:10px 0 4px;color:#1d6f86}.ico{width:16px;height:16px;vertical-align:-2px;font-size:16px}.vi .ico{width:26px;height:26px;color:#1d6f86;font-size:26px}.zh,.op,li>div:first-child{font-family:"LXGW WenKai TC",serif;font-size:14pt}.hd{display:flex;justify-content:space-between;align-items:end;gap:10px;border-bottom:2px solid #111;padding-bottom:6px}.who{font-size:11pt}.py{color:#1d6f86;font-size:10pt;display:block}table{width:100%;border-collapse:collapse;font-size:11pt}td,th{border:1px solid #999;padding:4px 6px;vertical-align:middle}.g{display:inline-block;width:11mm;height:11mm;border:1px solid #555;position:relative;margin-right:-1px;background:linear-gradient(#bbb,#bbb) center/100% 1px no-repeat,linear-gradient(90deg,#bbb,#bbb) center/1px 100% no-repeat}.g i{position:absolute;inset:0;display:grid;place-items:center;font:9mm "LXGW WenKai TC",serif;color:#999;font-style:normal}.cx{border:1.5px dashed #d4533b;border-radius:8px;padding:6px 10px;margin:6px 0}.op{display:flex;flex-wrap:wrap;gap:6px 18px;margin:4px 0}.bx{border:1px solid #777;border-radius:4px;padding:0 6px}.ln{border-bottom:1px solid #777;height:9mm}.key{color:#c2453a;font-size:11pt}ol>li{margin-bottom:10px;break-inside:avoid}.no-print{margin:10px 0}@media print{.no-print{display:none}}button{font-size:14pt;padding:8px 16px}</style></head><body>
<div class="no-print"><button onclick="print()">列印</button></div>
<div class="hd"><div><h1>${esc(L.title)}</h1><div>TBCL 第 ${esc(L.tbcl)} 級${key?'　教師解答版':''}</div></div><div class="who">姓名：＿＿＿＿＿＿　班級：＿＿＿＿　日期：＿＿＿＿</div></div>
${L.text.lines.length?`<h2>一、課文</h2>${L.text.lines.map(l=>`<p style="margin:4px 0"><span class="py">${esc(l.py)}</span><span class="zh">${l.sp?esc(l.sp)+'：':''}${esc(l.zh)}</span></p>`).join('')}`:''}
${L.vocab.length?`<h2>二、生詞與寫字練習</h2><table><tr><th></th><th>生詞</th><th>拼音</th><th>詞類</th><th>意思</th><th>寫寫看</th></tr>${L.vocab.map(v=>`<tr><td class="vi">${ic(v.icon)}</td><td class="zh">${esc(v.w)}</td><td>${esc(v.py)}</td><td>${esc(v.pos)}</td><td>${esc(v.tr)}</td><td style="white-space:nowrap">${v.use==='produce'?grid(v.w.slice(0,2)):'（認讀）'}</td></tr>`).join('')}</table>`:''}
${L.cx.length?`<h2>三、句型教學</h2>${L.cx.map(c=>`<div class="cx"><b class="zh">${esc(c.form)}</b>　${esc(c.meaning)}<div class="zh">例：${esc(c.ex[0]?.zh||'')}</div><div>換你說：<span class="ln" style="display:inline-block;width:70%;height:7mm"></span></div></div>`).join('')}`:''}
<h2>四、練習</h2>${secs}
${L.cando.length?`<h2>五、自我檢核</h2>${L.cando.map(c=>`<div>□ 還不會　□ 有點會　□ 我會了　${esc(c)}</div>`).join('')}`:''}
${key&&L.rubric.length?`<h2>任務表現規準</h2><table><tr><th>規準</th><th>優</th><th>可</th><th>待加強</th></tr>${L.rubric.map(r=>`<tr><td>${esc(r.c)}</td>${[0,1,2].map(j=>`<td>${esc(r.lv[j]||'')}</td>`).join('')}</tr>`).join('')}</table>`:''}
</body></html>`;
}
function deckHtml(){
  const L=S.lesson,n=S.slides.length,showPy=S.showPy;S.showPy=true;
  const body=S.slides.map((x,i)=>slideHtml(x,i,n).replace('class="slide','class="slide s').replace(/<button type="button" class="btn sm ansbtn"[^>]*>答案<\/button>/,'')+`<aside class="nt">${esc(x.note)}</aside>`).join('');
  S.showPy=showPy;
  const lines=JSON.stringify(L.text.lines.map(l=>({sp:l.sp,zh:l.zh}))).replace(/</g,'\\u003c');
  const css=[...document.querySelectorAll('style')].map(s=>s.textContent).join('\n');
  return `<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(L.title)}</title>${FONTS}<style>${css}
body{height:100vh;overflow:hidden;background:#0f1718}#dk{position:absolute;inset:2vh 2vw 9vh;display:flex;align-items:center;justify-content:center}#dk article{display:none;width:min(100%,calc(89vh*16/9));aspect-ratio:16/9}#dk article.on{display:flex}#dk article+aside{display:none}body.n #dk article.on+aside{display:block;position:fixed;left:2vw;right:2vw;bottom:9vh;background:#fff;color:#333;padding:8px 12px;border-radius:8px;font-size:15px}nav{position:fixed;bottom:1.5vh;left:0;right:0;display:flex;justify-content:center;gap:8px;flex-wrap:wrap}nav button{font-size:15px;padding:8px 14px;border-radius:10px;border:0;background:#1d6f86;color:#fff}body.h .py{display:none}</style></head><body><div id="dk">${body}</div>
<nav><button onclick="go(-1)">← 上一頁</button><button onclick="document.body.classList.toggle('h')">拼音</button><button onclick="document.body.classList.toggle('n')">老師提示</button><button onclick="document.querySelector('#dk article.on')?.classList.toggle('showa')">答案</button><button onclick="go(1)">下一頁 →</button></nav>
<script>const T=${lines};let i=0;const s=document.querySelectorAll('#dk article');function go(d){s[i].classList.remove('on');i=Math.max(0,Math.min(s.length-1,i+d));s[i].classList.add('on')}s[0].classList.add('on');
function sp(arr){speechSynthesis.cancel();const v=speechSynthesis.getVoices().filter(x=>/zh[-_]TW/i.test(x.lang));const who=[...new Set(arr.map(l=>l.sp||''))];arr.forEach(l=>{const u=new SpeechSynthesisUtterance(l.zh);u.lang='zh-TW';u.rate=.9;if(v.length)u.voice=v[who.indexOf(l.sp||'')%v.length];speechSynthesis.speak(u)})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-playtext],[data-say]');if(!b)return;if(b.dataset.say)sp([{zh:b.dataset.say}]);else sp(T)});
addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key===' ')go(1);if(e.key==='ArrowLeft')go(-1)});let x0=null;addEventListener('touchstart',e=>x0=e.touches[0].clientX);addEventListener('touchend',e=>{if(x0==null)return;const d=e.changedTouches[0].clientX-x0;if(Math.abs(d)>50)go(d<0?1:-1);x0=null})<\/script></body></html>`;
}

/* ---------- events ---------- */
document.addEventListener('click',e=>{
  const t=e.target.closest('button,[data-say]');if(!t)return;const d=t.dataset;
  if(d.playtext!==undefined){const x=d.playtext==='all'?null:S.slides[+d.playtext];speakLines(x&&x.lines.length&&!x.usetext&&x.kind!=='listen'?x.lines:S.lesson.text.lines,t);return}
  if(d.sayq!==undefined){const q=S.qs[+d.sayq];speakLines(q.say?[{zh:q.say}]:S.lesson.text.lines,t);return}
  if(d.say!==undefined&&d.q===undefined){say(d.say);return}
  if(d.ans!==undefined){t.closest('.slide').classList.toggle('showa');return}
  if(d.src){S.src=d.src;renderPrep();return}
  if(d.eng){S.eng=d.eng;saveSettings();renderPrep();return}
  if(d.tbcl){S.tbcl=d.tbcl;saveSettings();renderPrep();return}
  if(d.sess){S.sess=+d.sess;S.min=S.sess*60;saveSettings();renderPrep();return}
  if(d.mod){const k=d.mod;S.mods=S.mods.includes(k)?S.mods.filter(x=>x!==k):[...S.mods,k];saveSettings();renderPrep();return}
  if(d.ped){const k=d.ped;S.peds=S.peds.includes(k)?S.peds.filter(x=>x!==k):[...S.peds,k];saveSettings();renderPrep();return}
  if(d.rm!==undefined){const im=S.images.splice(+d.rm,1)[0];URL.revokeObjectURL(im.url);renderMaterial();updateBar();return}
  if(t.id==='rmFile'){S.fileName='';S.fileText='';S.pdfPages=[];renderMaterial();updateBar();return}
  if(d.regen!==undefined){regenUnit(+d.regen);return}
  if(d.tab){selTab(d.tab);return}
  if(d.rec){S.rec=+d.rec;saveSettings();renderPrep();return}
  if(d.openpub!==undefined){S.lesson=PUB[+d.openpub];S.ans={};S.cando={};S.slide=0;showOut();return}
  if(d.boost!==undefined){boost();return}
  if(d.cd!==undefined){S.cando[+d.cd]=+d.v;P.saveCando(+d.cd,+d.v);t.parentElement.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b===t));return}
  if(d.q!==undefined){const i=+d.q,q=S.qs[i];const a=S.ans[i]||(S.ans[i]={built:[]});
    if(d.o!==undefined&&P.serverGrades()){if(a.done||a.wait)return;a.pick=d.o;P.submit(i,d.o);return} // [平台] 由伺服器判分
    if(d.o!==undefined){a.pick=d.o;a.ok=clean(d.o)===clean(q.ans);a.done=true}
    else if(d.pick!==undefined)a.built.push(+d.pick);
    else if(d.back!==undefined)a.built=a.built.filter(j=>j!==+d.back);
    rerenderQ(i);return}
  if(d.check!==undefined&&P.serverGrades()){const i=+d.check,q=S.qs[i],a=S.ans[i];if(a.done||a.wait)return;P.submit(i,a.built.map(j=>q.chunks[j]).join(''));return}
  if(d.check!==undefined){const i=+d.check,q=S.qs[i],a=S.ans[i];a.ok=clean(a.built.map(j=>q.chunks[j]).join(''))===clean(q.ans);a.done=true;rerenderQ(i);return}
});
$('drop').addEventListener('dragover',e=>{e.preventDefault();$('drop').classList.add('on')});
$('drop').addEventListener('dragleave',()=>$('drop').classList.remove('on'));
$('drop').addEventListener('drop',e=>{e.preventDefault();$('drop').classList.remove('on');addFiles(e.dataTransfer.files)});
$('fileIn').addEventListener('change',e=>{addFiles(e.target.files);e.target.value=''});
document.addEventListener('input',e=>{if(e.target.id==='fileText')S.fileText=e.target.value});
document.addEventListener('change',async e=>{if(e.target.closest('#deckbar,#plat'))return;
  if(e.target.id==='tbclIn'){importTBCLFiles([...e.target.files]);return}
  const m=e.target.dataset&&e.target.dataset.imp;if(!m)return;const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const L=JSON.parse(await f.text());if(!L||!Array.isArray(L.units)||!L.text)throw 0;
    S.lesson=L;S.ans={};S.cando={};S.slide=0;
    if(m==='s'){S.teacher=false;PUB=[L];$('goPrep').classList.add('hide')}else{addHist(L);delete L.dbid;await P.persist(L)}
    showOut()}catch(err){toast('這不是華語備課通的教案檔',5000)}});
$('lang').addEventListener('change',e=>{S.lang=e.target.value;saveSettings()});
$('lowerKnown').addEventListener('click',()=>{S.lowerKnown=!S.lowerKnown;saveSettings();renderPrep()});
$('bp').addEventListener('click',e=>{if(e.target.closest('#bpGen'))$('genBtn').click()});
$('bankText').addEventListener('input',e=>{S.bankText=e.target.value;saveSettings()});
$('bankText').addEventListener('change',()=>renderPrep());
$('pubBtn').addEventListener('click',()=>{const L=structuredClone(S.lesson);delete L.demo;delete L.bank;save(fname(L.title)+' 教案.json',JSON.stringify(L))});
$('stuPrev').addEventListener('click',()=>{S.stuPrev=!S.stuPrev;renderAll()});
$('goList').addEventListener('click',showHome);
$('genBtn').addEventListener('click',generate);
$('stopBtn').addEventListener('click',()=>ctl&&ctl.abort());
$('goPrep').addEventListener('click',showPrep);
$('goOut').addEventListener('click',showOut);
$('openLast').addEventListener('click',()=>{if(!DEMO){toast('示範教案載入中，請稍候再試');return}S.lesson=structuredClone(DEMO);S.ans={};S.cando={};S.slide=0;showOut()});
$('resetWs').addEventListener('click',()=>{S.ans={};S.cando={};renderSheet()}); // 學生重做只影響練習回饋，伺服器保留第一次作答
$('dlStu').addEventListener('click',()=>save(fname(S.lesson.title)+' 學習單.html',a4Html(false)));
$('dlKey').addEventListener('click',()=>save(fname(S.lesson.title)+' 學習單 解答.html',a4Html(true)));
$('dlDeck').addEventListener('click',()=>save(fname(S.lesson.title)+' 簡報.html',deckHtml()));
$('copyPlan').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(planText());toast('已複製教案文字')}catch(e){toast('無法複製，請長按選取文字')}});

/* ---------- init ---------- */
// [平台] 先登入：老師看到備課與班級，學生看到老師派的課
if(import.meta.env.DEV)window.__S=S; // 開發測試用
const AU=initAudio({$,esc,ic,toast,getApi:()=>api});
const P=initPlatform({S,$,esc,ic,toast,store,MODS,PED,SKILLS,TBCL,clean,paintIcons,showOut,showPrep,showHome,selTab,renderSheet,rerenderQ,updScore,flatQuiz,addHist,getDemo:()=>DEMO,getApi:()=>api,bankWords});
const TT=initTTS({S,textKey,getApi:()=>api,P,toast});
const D=initDeck({S,$,esc,ic,toast,MODS,MODES,PED,pedTags,slideHtml,speakLines,say,vocabOf,renderSheet,P,AU,markModel,addScene,addArt,SCENE_TYPES,stopSpeak,TT,VOICES});
$('artChk').checked=!!S.art;$('artChk').addEventListener('change',e=>{S.art=e.target.checked;saveSettings()});
const O=initOral({S,$,esc,ic,toast,AU,P,textKey,getApi:()=>api,renderSheet,renderSlides:()=>D.render(),flatQuiz});
function renderSlides(){D.render()}
function goSlide(i){D.go(i)}
function updNote(){D.note()}
let api=null;
paintIcons();renderPrep();updateDemo();tbclStatus();
(async()=>{api=await loadApi();P.setApi(api);loadTBCL();loadDemo();await P.start()})();
}
