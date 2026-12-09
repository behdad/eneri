# Content review

Everything here was written overnight without a native speaker checking it.
Fix anything wrong directly in `js/data/*.js` and run `npm test`.

## Things I was unsure about

- **Letter order after گ** (ج, ل, ژ, ص, ح, ط, ظ, ع) comes from the book pages. The
  order of the last five (غ ث ذ ض ء) is my guess, because I didn't read those pages closely.
- **Short-vowel lessons:** the book teaches اَ / اُ / اِ and و-as-o as separate steps.
  Here they are only notes on the intro cards (units ر, ک, ه), not lessons of their own.
- **Pinglish edge cases:**
  - `saa'at`, `sham'`, `so'aal`, `ra'is`, `joz'`, `ta'assof`: is an apostrophe for ع/ء what you want?
  - `keyk` (کیک), `meymoon` (میمون), `havaapeymaa` (هواپیما): `ey` for the diphthong.
  - `chaay` (چای): is `aay` right, or would you prefer `aai`?
  - `zorrat`, `hammaam`, `bachche`, `mosallas`: tashdid written as a doubled consonant.
  - `naanvaa` (نانوا): the written form; people say *naanvaa* anyway.
  - `noh` (نه, nine): written form; could be confused with *na* ("no").
- **Emoji choices that are only approximate:**
  - 🌰 for بادام (it's a chestnut);
  - 👨‍👧 for بابا;
  - 🧍 for آدم;
  - 🥶 for سرد;
  - 🔩 for پیچ;
  - 🕛 for ظهر;
  - 🧑‍🤝‍🧑 for دوست;
  - 🟩🟥… for the colours;
  - 3️⃣ etc. for the numbers.
- **Words with no emoji** (they appear only in text exercises): انار، توت، تاب، داس،
  سینی، پدر، میخ، تخته، لیوان، حوله، کلاغ, plus a few verbs. انار and توت are
  central to the book, so they'd be worth drawing.
- **شیر** is glossed "milk, lion" with 🥛.
- **Hamze unit** words: سؤال، رئیس، جزء، تأسف. Should this unit be dropped from the
  path entirely?
- **Sentences** in `js/data/sentences.js`: most are lightly adapted from the book. Check
  the naturalness of عینک بابا کجاست؟ and مرغ تخم گذاشت.

## All words

| unit | Persian | Pinglish | English | emoji |
|---|---|---|---|---|
| 1 | آب | aab | water | 💧 |
| 1 | بابا | baabaa | dad | 👨‍👧 |
| 2 | نان | naan | bread | 🍞 |
| 3 | داد | daad | gave | — |
| 3 | باد | baad | wind | 🌬️ |
| 4 | بار | baar | load | — |
| 4 | باران | baaraan | rain | 🌧️ |
| 4 | آرد | aard | flour | — |
| 4 | انار | anaar | pomegranate | — |
| 4 | دارد | daarad | has | — |
| 4 | ندارد | nadaarad | does not have | — |
| 4 | برادر | baraadar | brother | — |
| 4 | در | dar | door | 🚪 |
| 4 | ابر | abr | cloud | ☁️ |
| 5 | بادام | baadaam | almond | 🌰 |
| 5 | مادر | maadar | mother | 👩‍👧 |
| 5 | من | man | I, me | — |
| 5 | مرد | mard | man | 👨 |
| 5 | آدم | aadam | person | 🧍 |
| 5 | مار | maar | snake | 🐍 |
| 3 | دندان | dandaan | tooth | 🦷 |
| 5 | آمد | aamad | came | — |
| 3 | دانا | daanaa | wise | — |
| 6 | داس | daas | sickle | — |
| 6 | سبد | sabad | basket | 🧺 |
| 6 | اسب | asb | horse | 🐎 |
| 6 | سرد | sard | cold | 🥶 |
| 7 | است | ast | is | — |
| 7 | دست | dast | hand | ✋ |
| 7 | تاب | taab | swing | — |
| 8 | توت | toot | mulberry | — |
| 8 | او | oo | he, she | — |
| 8 | دوست | doost | friend | 🧑‍🤝‍🧑 |
| 9 | سیب | sib | apple | 🍎 |
| 9 | سینی | sini | tray | — |
| 9 | این | in | this | — |
| 9 | بستنی | bastani | ice cream | 🍦 |
| 10 | سوزن | soozan | needle | 🪡 |
| 10 | زن | zan | woman | 👩 |
| 10 | بز | boz | goat | 🐐 |
| 11 | اردک | ordak | duck | 🦆 |
| 11 | نمک | namak | salt | 🧂 |
| 11 | نمکدان | namakdaan | salt shaker | — |
| 11 | کتاب | ketaab | book | 📖 |
| 12 | توپ | toop | ball | ⚽ |
| 12 | پا | paa | foot | 🦶 |
| 12 | پدر | pedar | father | — |
| 12 | پسر | pesar | boy | 👦 |
| 8 | نانوا | naanvaa | baker | 🧑‍🍳 |
| 13 | سه | se | three | 3️⃣ |
| 13 | نامه | naame | letter (mail) | ✉️ |
| 14 | آش | aash | soup | 🍲 |
| 14 | کشک | kashk | whey | — |
| 15 | کیف | kif | bag | 👜 |
| 15 | دفتر | daftar | notebook | 📓 |
| 16 | میخ | mikh | nail | — |
| 16 | تخته | takhte | board | — |
| 17 | پیچ | pich | screw | 🔩 |
| 17 | آچار | aachaar | wrench | 🔧 |
| 18 | قاشق | ghaashogh | spoon | 🥄 |
| 18 | بشقاب | boshghaab | plate | 🍽️ |
| 17 | چای | chaay | tea | 🍵 |
| 19 | سگ | sag | dog | 🐕 |
| 19 | گرگ | gorg | wolf | 🐺 |
| 19 | گوسفند | goosfand | sheep | 🐑 |
| 20 | برنج | berenj | rice | 🍚 |
| 20 | جوجه | jooje | chick | 🐤 |
| 21 | گل | gol | flower | 🌹 |
| 21 | لانه | laane | nest | 🪺 |
| 21 | لیوان | livaan | glass | — |
| 23 | صابون | saaboon | soap | 🧼 |
| 24 | حوله | hoole | towel | — |
| 25 | طناب | tanaab | rope | 🪢 |
| 26 | ظهر | zohr | noon | 🕛 |
| 27 | ساعت | saa'at | clock | ⏰ |
| 28 | مرغ | morgh | hen | 🐔 |
| 28 | کلاغ | kalaagh | crow | — |
| 29 | مثلث | mosallas | triangle | 🔺 |
| 30 | ذرت | zorrat | corn | 🌽 |
| 30 | کاغذ | kaaghaz | paper | 📄 |
| 12 | پاییز | paayiz | autumn | 🍂 |
| 13 | ماه | maah | moon | 🌙 |
| 13 | ستاره | setaare | star | ⭐ |
| 16 | خورشید | khorshid | sun | ☀️ |
| 15 | آفتاب | aaftaab | sunshine | 🌞 |
| 14 | شب | shab | night | 🌃 |
| 14 | شیر | shir | milk, lion | 🥛 |
| 15 | کفش | kafsh | shoe | 👞 |
| 21 | فیل | fil | elephant | 🐘 |
| 16 | خانه | khaane | house | 🏠 |
| 16 | خروس | khoroos | rooster | 🐓 |
| 17 | چتر | chatr | umbrella | ☂️ |
| 16 | دختر | dokhtar | girl | 👧 |
| 13 | پرنده | parande | bird | 🐦 |
| 19 | گربه | gorbe | cat | 🐈 |
| 13 | ماهی | maahi | fish | 🐟 |
| 14 | موش | moosh | mouse | 🐭 |
| 14 | شتر | shotor | camel | 🐫 |
| 13 | پروانه | parvaane | butterfly | 🦋 |
| 16 | درخت | derakht | tree | 🌳 |
| 30 | غذا | ghazaa | food | 🍛 |
| 27 | عسل | asal | honey | 🍯 |
| 10 | زنبور | zanboor | bee | 🐝 |
| 10 | موز | mooz | banana | 🍌 |
| 13 | هندوانه | hendevaane | watermelon | 🍉 |
| 19 | انگور | angoor | grapes | 🍇 |
| 21 | کلید | kelid | key | 🔑 |
| 21 | قلب | ghalb | heart | ❤️ |
| 14 | ماشین | maashin | car | 🚗 |
| 17 | دوچرخه | docharkhe | bicycle | 🚲 |
| 8 | اتوبوس | otoboos | bus | 🚌 |
| 21 | تلفن | telefon | phone | 📞 |
| 23 | صندلی | sandali | chair | 🪑 |
| 20 | پنجره | panjare | window | 🪟 |
| 14 | آتش | aatash | fire | 🔥 |
| 15 | برف | barf | snow | ❄️ |
| 9 | دریا | daryaa | sea | 🌊 |
| 13 | کوه | kooh | mountain | ⛰️ |
| 19 | گاو | gaav | cow | 🐄 |
| 16 | خرس | khers | bear | 🐻 |
| 13 | روباه | roobaah | fox | 🦊 |
| 19 | خرگوش | khargoosh | rabbit | 🐇 |
| 28 | قورباغه | ghoorbaaghe | frog | 🐸 |
| 16 | تخم | tokhm | egg | 🥚 |
| 12 | پنیر | panir | cheese | 🧀 |
| 20 | هویج | havij | carrot | 🥕 |
| 20 | گوجه | gooje | tomato | 🍅 |
| 19 | نارنگی | naarengi | tangerine | 🍊 |
| 11 | کیک | keyk | cake | 🍰 |
| 21 | شکلات | shokolaat | chocolate | 🍫 |
| 17 | چشم | cheshm | eye | 👁️ |
| 19 | گوش | goosh | ear | 👂 |
| 9 | بینی | bini | nose | 👃 |
| 13 | دهان | dahaan | mouth | 👄 |
| 21 | کلاه | kolaah | hat | 🧢 |
| 21 | لباس | lebaas | clothes | 👕 |
| 20 | جوراب | jooraab | socks | 🧦 |
| 5 | مداد | medaad | pencil | ✏️ |
| 21 | قلم | ghalam | pen | 🖊️ |
| 13 | مدرسه | madrese | school | 🏫 |
| 11 | بادکنک | baadkonak | balloon | 🎈 |
| 27 | عروسک | aroosak | doll | 🪆 |
| 10 | زمین | zamin | earth, ground | 🌍 |
| 19 | برگ | barg | leaf | 🍃 |
| 13 | کره | kare | butter | 🧈 |
| 10 | نوزاد | noozaad | baby | 👶 |
| 21 | سلام | salaam | hello | 👋 |
| 16 | خواب | khaab | sleep | 😴 |
| 16 | خواهر | khaahar | sister | — |
| 17 | بچه | bachche | child | 🧒 |
| 21 | پول | pool | money | 💰 |
| 11 | کبوتر | kabootar | pigeon | 🕊️ |
| 13 | کوزه | kooze | jug | 🏺 |
| 13 | کاسه | kaase | bowl | 🥣 |
| 21 | چنگال | changaal | fork | 🍴 |
| 18 | چاقو | chaaghoo | knife | 🔪 |
| 16 | تخت | takht | bed | 🛏️ |
| 27 | شمع | sham' | candle | 🕯️ |
| 25 | طوطی | tooti | parrot | 🦜 |
| 28 | جغد | joghd | owl | 🦉 |
| 24 | حلزون | halazoon | snail | 🐌 |
| 24 | حمام | hammaam | bath | 🛁 |
| 24 | صبح | sobh | morning | 🌅 |
| 21 | لاله | laale | tulip | 🌷 |
| 19 | نهنگ | nahang | whale | 🐋 |
| 21 | پلنگ | palang | leopard | 🐆 |
| 4 | ببر | babr | tiger | 🐅 |
| 9 | میمون | meymoon | monkey | 🐒 |
| 19 | مگس | magas | fly | 🪰 |
| 17 | مورچه | moorche | ant | 🐜 |
| 27 | عنکبوت | ankaboot | spider | 🕷️ |
| 13 | هواپیما | havaapeymaa | airplane | ✈️ |
| 14 | کشتی | keshti | ship | 🚢 |
| 25 | قطار | ghataar | train | 🚆 |
| 14 | موشک | mooshak | rocket | 🚀 |
| 18 | قهوه | ghahve | coffee | ☕ |
| 14 | شیرینی | shirini | sweets | 🍬 |
| 28 | چراغ | cheraagh | lamp | 💡 |
| 13 | آینه | aayene | mirror | 🪞 |
| 11 | مسواک | mesvaak | toothbrush | 🪥 |
| 27 | عینک | eynak | glasses | 👓 |
| 7 | تابستان | taabestaan | summer | 🏖️ |
| 10 | زمستان | zemestaan | winter | ⛄ |
| 13 | بهار | bahaar | spring | 🌸 |
| 10 | سبز | sabz | green | 🟩 |
| 18 | قرمز | ghermez | red | 🟥 |
| 10 | زرد | zard | yellow | 🟨 |
| 9 | آبی | aabi | blue | 🟦 |
| 13 | سیاه | siyaah | black | ⬛ |
| 15 | سفید | sefid | white | ⬜ |
| 11 | یک | yek | one | 1️⃣ |
| 8 | دو | do | two | 2️⃣ |
| 17 | چهار | chahaar | four | 4️⃣ |
| 20 | پنج | panj | five | 5️⃣ |
| 14 | شش | shesh | six | 6️⃣ |
| 15 | هفت | haft | seven | 7️⃣ |
| 14 | هشت | hasht | eight | 8️⃣ |
| 13 | نه | noh | nine | 9️⃣ |
| 13 | ده | dah | ten | 🔟 |
| 19 | بزرگ | bozorg | big | — |
| 17 | کوچک | koochak | small | — |
| 10 | زیبا | zibaa | beautiful | — |
| 6 | آسمان | aasemaan | sky | — |
| 2 | آبان | aabaan | Aban (the 8th month) | — |
| 22 | ژاکت | zhaakat | jacket | 🧥 |
| 22 | ژاله | zhaale | dew | — |
| 22 | ژله | zhele | jelly | — |
| 31 | ضرب | zarb | multiplication | ✖️ |
| 31 | قاضی | ghaazi | judge | 🧑‍⚖️ |
| 32 | سؤال | so'aal | question | ❓ |
| 32 | رئیس | ra'is | boss | — |
| 32 | جزء | joz' | part | — |
| 32 | تأسف | ta'assof | regret | — |