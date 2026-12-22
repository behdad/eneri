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
  - `paapiyon` (پاپیون, bow tie, added for the cat's wardrobe): the *y* written between the vowels, as in `piyaano`.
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
- **Groups categories** (`js/data/categories.js`): each word is in at most one
  category, so placement matters when two categories meet in a puzzle.
  - شیر is under food, though it also means lion;
  - ماهی, مرغ and جوجه are under animals, though they're also food;
  - چتر and عینک are under clothes (accessories), and کیف under school things.
- **Sentences** in `js/data/sentences.js`: most are lightly adapted from the book. Do
  they all sound natural?

## Vowel marks (derived from the Pinglish by `js/vowels.js`)

These are shown in lessons 1–15 (Settings: Automatic / Always / Never). A word
whose Pinglish aligns in more than one way gets no marks. Fix a wrong one by
correcting the word's Pinglish.

| word | Pinglish | with marks |
|---|---|---|
| آب | aab | آب |
| بابا | baabaa | بابا |
| نان | naan | نان |
| داد | daad | داد |
| باد | baad | باد |
| بار | baar | بار |
| باران | baaraan | باران |
| آرد | aard | آرد |
| انار | anaar | اَنار |
| دارد | daarad | دارَد |
| ندارد | nadaarad | نَدارَد |
| برادر | baraadar | بَرادَر |
| در | dar | دَر |
| ابر | abr | اَبر |
| بادام | baadaam | بادام |
| مادر | maadar | مادَر |
| من | man | مَن |
| مرد | mard | مَرد |
| آدم | aadam | آدَم |
| مار | maar | مار |
| دندان | dandaan | دَندان |
| آمد | aamad | آمَد |
| دانا | daanaa | دانا |
| داس | daas | داس |
| سبد | sabad | سَبَد |
| اسب | asb | اَسب |
| سرد | sard | سَرد |
| است | ast | اَست |
| دست | dast | دَست |
| تاب | taab | تاب |
| توت | toot | توت |
| او | oo | — (not derived) |
| دوست | doost | دوست |
| سیب | sib | سیب |
| سینی | sini | سینی |
| این | in | این |
| بستنی | bastani | بَستَنی |
| سوزن | soozan | سوزَن |
| زن | zan | زَن |
| بز | boz | بُز |
| اردک | ordak | اُردَک |
| نمک | namak | نَمَک |
| نمکدان | namakdaan | نَمَکدان |
| کتاب | ketaab | کِتاب |
| توپ | toop | توپ |
| پا | paa | پا |
| پدر | pedar | پِدَر |
| پسر | pesar | پِسَر |
| نانوا | naanvaa | نانوا |
| سه | se | سه |
| نامه | naame | نامه |
| آش | aash | آش |
| کشک | kashk | کَشک |
| کیف | kif | کیف |
| دفتر | daftar | دَفتَر |
| میخ | mikh | میخ |
| تخته | takhte | تَخته |
| پیچ | pich | پیچ |
| آچار | aachaar | آچار |
| قاشق | ghaashogh | قاشُق |
| بشقاب | boshghaab | بُشقاب |
| چای | chaay | چای |
| سگ | sag | سَگ |
| گرگ | gorg | گُرگ |
| گوسفند | goosfand | گوسفَند |
| برنج | berenj | بِرِنج |
| جوجه | jooje | جوجه |
| گل | gol | گُل |
| لانه | laane | لانه |
| لیوان | livaan | لیوان |
| صابون | saaboon | صابون |
| حوله | howle | حُوله |
| طناب | tanaab | طَناب |
| ظهر | zohr | ظُهر |
| ساعت | saa'at | ساعَت |
| مرغ | morgh | مُرغ |
| کلاغ | kalaagh | کَلاغ |
| مثلث | mosallas | مُثَلَّث |
| ذرت | zorrat | ذُرَّت |
| کاغذ | kaaghaz | کاغَذ |
| پاییز | paayiz | پاییز |
| ماه | maah | ماه |
| ستاره | setaare | سِتاره |
| خورشید | khorshid | خورشید |
| آفتاب | aaftaab | آفتاب |
| شب | shab | شَب |
| شیر | shir | شیر |
| کفش | kafsh | کَفش |
| فیل | fil | فیل |
| خانه | khaane | خانه |
| خروس | khoroos | خُروس |
| چتر | chatr | چَتر |
| دختر | dokhtar | دُختَر |
| پرنده | parande | پَرَنده |
| گربه | gorbe | گُربه |
| ماهی | maahi | ماهی |
| موش | moosh | موش |
| شتر | shotor | شُتُر |
| پروانه | parvaane | پَروانه |
| درخت | derakht | دِرَخت |
| غذا | ghazaa | غَذا |
| عسل | asal | عَسَل |
| زنبور | zanboor | زَنبور |
| موز | mowz | مُوز |
| هندوانه | hendevaane | هِندِوانه |
| انگور | angoor | اَنگور |
| کلید | kelid | کِلید |
| قلب | ghalb | قَلب |
| ماشین | maashin | ماشین |
| دوچرخه | docharkhe | دوچَرخه |
| اتوبوس | otoboos | اُتوبوس |
| تلفن | telefon | تِلِفُن |
| صندلی | sandali | صَندَلی |
| پنجره | panjare | پَنجَره |
| آتش | aatash | آتَش |
| برف | barf | بَرف |
| دریا | daryaa | دَریا |
| کوه | kooh | کوه |
| گاو | gaav | گاو |
| خرس | khers | خِرس |
| روباه | roobaah | روباه |
| خرگوش | khargoosh | خَرگوش |
| قورباغه | ghoorbaaghe | قورباغه |
| پنیر | panir | پَنیر |
| هویج | havij | هَویج |
| گوجه | gooje | گوجه |
| نارنگی | naarengi | نارِنگی |
| کیک | keyk | کِیک |
| شکلات | shokolaat | شُکُلات |
| چشم | cheshm | چِشم |
| گوش | goosh | گوش |
| بینی | bini | بینی |
| دهان | dahaan | دَهان |
| کلاه | kolaah | کُلاه |
| لباس | lebaas | لِباس |
| جوراب | jooraab | جوراب |
| مداد | medaad | مِداد |
| قلم | ghalam | قَلَم |
| مدرسه | madrese | مَدرِسه |
| بادکنک | baadkonak | بادکُنَک |
| عروسک | aroosak | عَروسَک |
| زمین | zamin | زَمین |
| برگ | barg | بَرگ |
| کره | kare | کَره |
| نوزاد | nowzaad | نُوزاد |
| سلام | salaam | سَلام |
| خواب | khaab | — (not derived) |
| خواهر | khaahar | — (not derived) |
| بچه | bachche | بَچّه |
| پول | pool | پول |
| کبوتر | kabootar | کَبوتَر |
| کوزه | kooze | کوزه |
| کاسه | kaase | کاسه |
| چنگال | changaal | چَنگال |
| چاقو | chaaghoo | — (not derived) |
| تخت | takht | تَخت |
| شمع | sham' | شَمع |
| طوطی | tooti | طوطی |
| جغد | joghd | جُغد |
| حلزون | halazoon | حَلَزون |
| حمام | hammaam | حَمّام |
| صبح | sobh | صُبح |
| لاله | laale | لاله |
| نهنگ | nahang | نَهَنگ |
| پلنگ | palang | پَلَنگ |
| ببر | babr | بَبر |
| میمون | meymoon | مِیمون |
| مگس | magas | مَگَس |
| مورچه | moorche | مورچه |
| عنکبوت | ankaboot | عَنکَبوت |
| هواپیما | havaapeymaa | هَواپِیما |
| کشتی | keshti | کِشتی |
| قطار | ghataar | قَطار |
| موشک | mooshak | موشَک |
| قهوه | ghahve | قَهوه |
| شیرینی | shirini | شیرینی |
| چراغ | cheraagh | چِراغ |
| آینه | aayene | آیِنه |
| مسواک | mesvaak | مِسواک |
| عینک | eynak | عِینَک |
| تابستان | taabestaan | تابِستان |
| زمستان | zemestaan | زِمِستان |
| بهار | bahaar | بَهار |
| سبز | sabz | سَبز |
| قرمز | ghermez | قِرمِز |
| زرد | zard | زَرد |
| آبی | aabi | آبی |
| سیاه | siyaah | — (not derived) |
| سفید | sefid | سِفید |
| یک | yek | یِک |
| دو | do | دو |
| چهار | chahaar | چَهار |
| پنج | panj | پَنج |
| شش | shesh | شِش |
| هفت | haft | هَفت |
| هشت | hasht | هَشت |
| نه | noh | نُه |
| ده | dah | دَه |
| بزرگ | bozorg | بُزُرگ |
| کوچک | koochak | کوچَک |
| زیبا | zibaa | زیبا |
| آسمان | aasemaan | آسِمان |
| آبان | aabaan | آبان |
| ژاکت | zhaakat | ژاکَت |
| ژاله | zhaale | ژاله |
| ژله | zhele | ژِله |
| ضرب | zarb | ضَرب |
| قاضی | ghaazi | قاضی |
| سؤال | so'aal | سُؤال |
| رئیس | ra'is | رَئیس |
| جزء | joz' | جُزء |
| تأسف | ta'assof | تَأَسُّف |
| بادبان | baadbaan | بادبان |
| بدن | badan | بَدَن |
| مامان | maamaan | مامان |
| مربا | morabbaa | مُرَبّا |
| آناناس | aanaanaas | آناناس |
| تبر | tabar | تَبَر |
| سر | sar | سَر |
| بادبادک | baadbaadak | بادبادَک |
| زرافه | zarraafe | زَرّافه |
| اختاپوس | okhtaapoos | اُختاپوس |
| پنگوئن | pangoo'an | پَنگوئَن |
| دلفین | dolfin | دُلفین |
| کوسه | koose | کوسه |
| سنجاب | sanjaab | سَنجاب |
| گوزن | gavazn | گَوَزن |
| اژدها | ezhdehaa | اِژدِها |
| خفاش | khoffaash | خُفّاش |
| کرم | kerm | کِرم |
| تمساح | temsaah | تِمساح |
| کانگورو | kaangoroo | — (not derived) |
| هلو | holoo | — (not derived) |
| گیلاس | gilaas | گیلاس |
| لیمو | limoo | — (not derived) |
| خیار | khiyaar | — (not derived) |
| قارچ | ghaarch | قارچ |
| پیاز | piyaaz | — (not derived) |
| سیر | sir | سیر |
| نارگیل | naargil | نارگیل |
| گیتار | gitaar | گیتار |
| پیانو | piyaano | — (not derived) |
| طبل | tabl | طَبل |
| ویولن | viyolon | — (not derived) |
| تاج | taaj | تاج |
| پاپیون | paapiyon | — (not derived) |
| سبیل | sebil | سِبیل |
| زنگ | zang | زَنگ |

## All words

| lesson | Persian | Pinglish | English | emoji | Groups category |
|---|---|---|---|---|---|
| 1 | آب | aab | water | 💧 | food |
| 1 | بابا | baabaa | dad | 👨‍🍼 | people |
| 2 | نان | naan | bread | 🍞 | food |
| 3 | داد | daad | gave | — |  |
| 3 | باد | baad | wind | 🌬️ | nature |
| 4 | بار | baar | load | — |  |
| 4 | باران | baaraan | rain | 🌧️ | nature |
| 4 | آرد | aard | flour | <img class="pic" src="pics/aard.svg?v=a3e726d350" alt="flour"> |  |
| 4 | انار | anaar | pomegranate | <img class="pic" src="pics/anaar.svg?v=5630391354" alt="pomegranate"> | food |
| 4 | دارد | daarad | has | — |  |
| 4 | ندارد | nadaarad | does not have | — |  |
| 4 | برادر | baraadar | brother | (👦, shown only) | people |
| 4 | در | dar | door | 🚪 | things |
| 4 | ابر | abr | cloud | ☁️ | nature |
| 5 | بادام | baadaam | almond | 🌰 | food |
| 5 | مادر | maadar | mother | 👩‍🍼 | people |
| 5 | من | man | I, me | — |  |
| 5 | مرد | mard | man | 👨 | people |
| 5 | آدم | aadam | person | 🧍 | people |
| 5 | مار | maar | snake | 🐍 | animals |
| 3 | دندان | dandaan | tooth | 🦷 | body |
| 5 | آمد | aamad | came | — |  |
| 3 | دانا | daanaa | wise | — |  |
| 6 | داس | daas | sickle | <img class="pic" src="pics/daas.svg?v=9f03e0d947" alt="sickle"> |  |
| 6 | سبد | sabad | basket | 🧺 | things |
| 6 | اسب | asb | horse | 🐎 | animals |
| 6 | سرد | sard | cold | 🥶 |  |
| 7 | است | ast | is | — |  |
| 7 | دست | dast | hand | ✋ | body |
| 7 | تاب | taab | swing | <img class="pic" src="pics/taab.svg?v=339afa3e6c" alt="swing"> |  |
| 8 | توت | toot | mulberry | <img class="pic" src="pics/toot.svg?v=4ad2007592" alt="mulberry"> | food |
| 8 | او | oo | he, she | — |  |
| 8 | دوست | doost | friend | 🧑‍🤝‍🧑 | people |
| 9 | سیب | sib | apple | 🍎 | food |
| 9 | سینی | sini | tray | <img class="pic" src="pics/sini.svg?v=c2d998bcc6" alt="tray"> | things |
| 9 | این | in | this | — |  |
| 9 | بستنی | bastani | ice cream | 🍦 | food |
| 10 | سوزن | soozan | needle | 🪡 |  |
| 10 | زن | zan | woman | 👩 | people |
| 10 | بز | boz | goat | 🐐 | animals |
| 11 | اردک | ordak | duck | 🦆 | animals |
| 11 | نمک | namak | salt | 🧂 | food |
| 11 | نمکدان | namakdaan | salt shaker | (🧂, shown only) |  |
| 11 | کتاب | ketaab | book | 📖 | school |
| 12 | توپ | toop | ball | ⚽ |  |
| 12 | پا | paa | foot | 🦶 | body |
| 12 | پدر | pedar | father | (👨‍🍼, shown only) | people |
| 12 | پسر | pesar | boy | 👦 | people |
| 8 | نانوا | naanvaa | baker | 🧑‍🍳 | people |
| 13 | سه | se | three | 3️⃣ | numbers |
| 13 | نامه | naame | letter (mail) | ✉️ |  |
| 14 | آش | aash | soup | 🍲 | food |
| 14 | کشک | kashk | whey | — | food |
| 15 | کیف | kif | bag | 👜 | school |
| 15 | دفتر | daftar | notebook | 📓 | school |
| 16 | میخ | mikh | nail | <img class="pic" src="pics/mikh.svg?v=57ba7f41d1" alt="nail"> |  |
| 16 | تخته | takhte | board | <img class="pic" src="pics/takhte.svg?v=ce46e47ed9" alt="board"> |  |
| 17 | پیچ | pich | screw | 🔩 |  |
| 17 | آچار | aachaar | wrench | 🔧 |  |
| 18 | قاشق | ghaashogh | spoon | 🥄 | things |
| 18 | بشقاب | boshghaab | plate | 🍽️ | things |
| 17 | چای | chaay | tea | 🍵 | food |
| 19 | سگ | sag | dog | 🐕 | animals |
| 19 | گرگ | gorg | wolf | 🐺 | animals |
| 19 | گوسفند | goosfand | sheep | 🐑 | animals |
| 20 | برنج | berenj | rice | 🍚 | food |
| 20 | جوجه | jooje | chick | 🐤 | animals |
| 21 | گل | gol | flower | 🌹 | nature |
| 21 | لانه | laane | nest | 🪺 |  |
| 21 | لیوان | livaan | glass | <img class="pic" src="pics/livaan.svg?v=7093f991b9" alt="glass"> | things |
| 23 | صابون | saaboon | soap | 🧼 | things |
| 24 | حوله | howle | towel | <img class="pic" src="pics/hoole.svg?v=1161e451c4" alt="towel"> | things |
| 25 | طناب | tanaab | rope | 🪢 |  |
| 26 | ظهر | zohr | noon | 🕛 | time |
| 27 | ساعت | saa'at | clock | ⏰ | things |
| 28 | مرغ | morgh | hen | 🐔 | animals |
| 28 | کلاغ | kalaagh | crow | <img class="pic" src="pics/kalaagh.svg?v=3df2f4f367" alt="crow"> | animals |
| 29 | مثلث | mosallas | triangle | 🔺 |  |
| 30 | ذرت | zorrat | corn | 🌽 | food |
| 30 | کاغذ | kaaghaz | paper | 📄 | school |
| 12 | پاییز | paayiz | autumn | 🍂 | seasons |
| 13 | ماه | maah | moon | 🌙 | nature |
| 13 | ستاره | setaare | star | ⭐ | nature |
| 16 | خورشید | khorshid | sun | ☀️ | nature |
| 15 | آفتاب | aaftaab | sunshine | 🌞 | nature |
| 14 | شب | shab | night | 🌃 | time |
| 14 | شیر | shir | milk, lion | 🥛 | food |
| 15 | کفش | kafsh | shoe | 👞 | clothes |
| 21 | فیل | fil | elephant | 🐘 | animals |
| 16 | خانه | khaane | house | 🏠 |  |
| 16 | خروس | khoroos | rooster | 🐓 | animals |
| 17 | چتر | chatr | umbrella | ☂️ | clothes |
| 16 | دختر | dokhtar | girl | 👧 | people |
| 13 | پرنده | parande | bird | 🐦 | animals |
| 19 | گربه | gorbe | cat | 🐈 | animals |
| 13 | ماهی | maahi | fish | 🐟 | animals |
| 14 | موش | moosh | mouse | 🐭 | animals |
| 14 | شتر | shotor | camel | 🐫 | animals |
| 13 | پروانه | parvaane | butterfly | 🦋 | animals |
| 16 | درخت | derakht | tree | 🌳 | nature |
| 30 | غذا | ghazaa | food | 🍛 | food |
| 27 | عسل | asal | honey | 🍯 | food |
| 10 | زنبور | zanboor | bee | 🐝 | animals |
| 10 | موز | mowz | banana | 🍌 | food |
| 13 | هندوانه | hendevaane | watermelon | 🍉 | food |
| 19 | انگور | angoor | grapes | 🍇 | food |
| 21 | کلید | kelid | key | 🔑 | things |
| 21 | قلب | ghalb | heart | ❤️ | body |
| 14 | ماشین | maashin | car | 🚗 | transport |
| 17 | دوچرخه | docharkhe | bicycle | 🚲 | transport |
| 8 | اتوبوس | otoboos | bus | 🚌 | transport |
| 21 | تلفن | telefon | phone | 📞 |  |
| 23 | صندلی | sandali | chair | 🪑 | things |
| 20 | پنجره | panjare | window | 🪟 | things |
| 14 | آتش | aatash | fire | 🔥 | nature |
| 15 | برف | barf | snow | ❄️ | nature |
| 9 | دریا | daryaa | sea | 🌊 | nature |
| 13 | کوه | kooh | mountain | ⛰️ | nature |
| 19 | گاو | gaav | cow | 🐄 | animals |
| 16 | خرس | khers | bear | 🐻 | animals |
| 13 | روباه | roobaah | fox | 🦊 | animals |
| 19 | خرگوش | khargoosh | rabbit | 🐇 | animals |
| 28 | قورباغه | ghoorbaaghe | frog | 🐸 | animals |
| 12 | پنیر | panir | cheese | 🧀 | food |
| 20 | هویج | havij | carrot | 🥕 | food |
| 20 | گوجه | gooje | tomato | 🍅 | food |
| 19 | نارنگی | naarengi | tangerine | 🍊 | food |
| 11 | کیک | keyk | cake | 🍰 | food |
| 21 | شکلات | shokolaat | chocolate | 🍫 | food |
| 17 | چشم | cheshm | eye | 👁️ | body |
| 19 | گوش | goosh | ear | 👂 | body |
| 9 | بینی | bini | nose | 👃 | body |
| 13 | دهان | dahaan | mouth | 👄 | body |
| 21 | کلاه | kolaah | hat | 🧢 | clothes |
| 21 | لباس | lebaas | clothes | 👕 | clothes |
| 20 | جوراب | jooraab | socks | 🧦 | clothes |
| 5 | مداد | medaad | pencil | ✏️ | school |
| 21 | قلم | ghalam | pen | 🖊️ | school |
| 13 | مدرسه | madrese | school | 🏫 |  |
| 11 | بادکنک | baadkonak | balloon | 🎈 |  |
| 27 | عروسک | aroosak | doll | 🪆 |  |
| 10 | زمین | zamin | earth, ground | 🌍 | nature |
| 19 | برگ | barg | leaf | 🍃 | nature |
| 13 | کره | kare | butter | 🧈 | food |
| 10 | نوزاد | nowzaad | baby | 👶 | people |
| 21 | سلام | salaam | hello | 👋 |  |
| 16 | خواب | khaab | sleep | 😴 |  |
| 16 | خواهر | khaahar | sister | (👧, shown only) | people |
| 17 | بچه | bachche | child | 🧒 | people |
| 21 | پول | pool | money | 💰 |  |
| 11 | کبوتر | kabootar | pigeon | 🕊️ | animals |
| 13 | کوزه | kooze | jug | 🏺 | things |
| 13 | کاسه | kaase | bowl | 🥣 | things |
| 21 | چنگال | changaal | fork | 🍴 | things |
| 18 | چاقو | chaaghoo | knife | 🔪 | things |
| 16 | تخت | takht | bed | 🛏️ | things |
| 27 | شمع | sham' | candle | 🕯️ | things |
| 25 | طوطی | tooti | parrot | 🦜 | animals |
| 28 | جغد | joghd | owl | 🦉 | animals |
| 24 | حلزون | halazoon | snail | 🐌 | animals |
| 24 | حمام | hammaam | bath | 🛁 |  |
| 24 | صبح | sobh | morning | 🌅 | time |
| 21 | لاله | laale | tulip | 🌷 | nature |
| 19 | نهنگ | nahang | whale | 🐋 | animals |
| 21 | پلنگ | palang | leopard | 🐆 | animals |
| 4 | ببر | babr | tiger | 🐅 | animals |
| 9 | میمون | meymoon | monkey | 🐒 | animals |
| 19 | مگس | magas | fly | 🪰 | animals |
| 17 | مورچه | moorche | ant | 🐜 | animals |
| 27 | عنکبوت | ankaboot | spider | 🕷️ | animals |
| 13 | هواپیما | havaapeymaa | airplane | ✈️ | transport |
| 14 | کشتی | keshti | ship | 🚢 | transport |
| 25 | قطار | ghataar | train | 🚆 | transport |
| 14 | موشک | mooshak | rocket | 🚀 | transport |
| 18 | قهوه | ghahve | coffee | ☕ | food |
| 14 | شیرینی | shirini | sweets | 🍬 | food |
| 28 | چراغ | cheraagh | lamp | 💡 | things |
| 13 | آینه | aayene | mirror | 🪞 | things |
| 11 | مسواک | mesvaak | toothbrush | 🪥 | things |
| 27 | عینک | eynak | glasses | 👓 | clothes |
| 7 | تابستان | taabestaan | summer | 🏖️ | seasons |
| 10 | زمستان | zemestaan | winter | ⛄ | seasons |
| 13 | بهار | bahaar | spring | 🌸 | seasons |
| 10 | سبز | sabz | green | 🟩 | colors |
| 18 | قرمز | ghermez | red | 🟥 | colors |
| 10 | زرد | zard | yellow | 🟨 | colors |
| 9 | آبی | aabi | blue | 🟦 | colors |
| 13 | سیاه | siyaah | black | ⬛ | colors |
| 15 | سفید | sefid | white | ⬜ | colors |
| 11 | یک | yek | one | 1️⃣ | numbers |
| 8 | دو | do | two | 2️⃣ | numbers |
| 17 | چهار | chahaar | four | 4️⃣ | numbers |
| 20 | پنج | panj | five | 5️⃣ | numbers |
| 14 | شش | shesh | six | 6️⃣ | numbers |
| 15 | هفت | haft | seven | 7️⃣ | numbers |
| 14 | هشت | hasht | eight | 8️⃣ | numbers |
| 13 | نه | noh | nine | 9️⃣ | numbers |
| 13 | ده | dah | ten | 🔟 | numbers |
| 19 | بزرگ | bozorg | big | — |  |
| 17 | کوچک | koochak | small | — |  |
| 10 | زیبا | zibaa | beautiful | — |  |
| 6 | آسمان | aasemaan | sky | (🌤️, shown only) | nature |
| 2 | آبان | aabaan | Aban (the 8th month) | — |  |
| 22 | ژاکت | zhaakat | jacket | 🧥 | clothes |
| 22 | ژاله | zhaale | dew | (💧, shown only) |  |
| 22 | ژله | zhele | jelly | 🍮 |  |
| 31 | ضرب | zarb | multiplication | ✖️ |  |
| 31 | قاضی | ghaazi | judge | 🧑‍⚖️ | people |
| 32 | سؤال | so'aal | question | 🙋 |  |
| 32 | رئیس | ra'is | boss | 🕴️ | people |
| 32 | جزء | joz' | part | — |  |
| 32 | تأسف | ta'assof | regret | — |  |
| 3 | بادبان | baadbaan | sail | ⛵ |  |
| 3 | بدن | badan | body | — | body |
| 5 | مامان | maamaan | mom | (👩‍🍼, shown only) | people |
| 5 | مربا | morabbaa | jam | 🫙 | food |
| 6 | آناناس | aanaanaas | pineapple | 🍍 | food |
| 7 | تبر | tabar | axe | 🪓 |  |
| 6 | سر | sar | head | — | body |
| 11 | بادبادک | baadbaadak | kite | 🪁 |  |
| 15 | زرافه | zarraafe | giraffe | 🦒 | animals |
| 16 | اختاپوس | okhtaapoos | octopus | 🐙 | animals |
| 32 | پنگوئن | pangoo'an | penguin | 🐧 | animals |
| 21 | دلفین | dolfin | dolphin | 🐬 | animals |
| 13 | کوسه | koose | shark | 🦈 | animals |
| 20 | سنجاب | sanjaab | squirrel | 🐿️ | animals |
| 19 | گوزن | gavazn | deer | 🦌 | animals |
| 22 | اژدها | ezhdehaa | dragon | 🐉 |  |
| 16 | خفاش | khoffaash | bat | 🦇 | animals |
| 11 | کرم | kerm | worm | 🐛 | animals |
| 24 | تمساح | temsaah | crocodile | 🐊 | animals |
| 19 | کانگورو | kaangoroo | kangaroo | 🦘 | animals |
| 21 | هلو | holoo | peach | 🍑 | food |
| 21 | گیلاس | gilaas | cherries | 🍒 | food |
| 21 | لیمو | limoo | lemon | 🍋 | food |
| 16 | خیار | khiyaar | cucumber | 🥒 | food |
| 18 | قارچ | ghaarch | mushroom | 🍄 | food |
| 12 | پیاز | piyaaz | onion | 🧅 | food |
| 9 | سیر | sir | garlic | 🧄 | food |
| 21 | نارگیل | naargil | coconut | 🥥 | food |
| 19 | گیتار | gitaar | guitar | 🎸 | music |
| 12 | پیانو | piyaano | piano | 🎹 | music |
| 25 | طبل | tabl | drum | 🥁 | music |
| 21 | ویولن | viyolon | violin | 🎻 | music |
| 20 | تاج | taaj | crown | 👑 |  |
| 12 | پاپیون | paapiyon | bow tie | <img class="pic" src="pics/paapiyon.svg?v=d130081f19" alt="bow tie"> | clothes |
| 21 | سبیل | sebil | moustache | <img class="pic" src="pics/sebil.svg?v=694850ce82" alt="moustache"> |  |
| 19 | زنگ | zang | bell | 🔔 | music |

## All sentences

| lesson | Persian | English | key word |
|---|---|---|---|
| 3 | بابا آب داد. | Dad gave water. | آب |
| 3 | بابا نان داد. | Dad gave bread. | نان |
| 5 | باران آمد. | The rain came. | باران |
| 5 | مادر در باران آمد. | Mother came in the rain. | باران |
| 5 | من بادام دارم. | I have almonds. | بادام |
| 5 | مادر نان دارد. | Mother has bread. | نان |
| 6 | آن مرد اسب دارد. | That man has a horse. | اسب |
| 7 | سارا سبد در دست دارد. | Sara has a basket in her hand. | سبد |
| 7 | آن مار است. | That is a snake. | مار |
| 9 | این سیب است. | This is an apple. | سیب |
| 9 | من سیب دوست دارم. | I like apples. | سیب |
| 10 | این بز است. | This is a goat. | بز |
| 11 | اردک در آب است. | The duck is in the water. | اردک |
| 11 | این نمک است. | This is salt. | نمک |
| 12 | اکرم توپ دارد. | Akram has a ball. | توپ |
| 11 | این کتاب من است. | This is my book. | کتاب |
| 14 | مادر آش می‌پزد. | Mother is cooking soup. | آش |
| 15 | این کیف من است. | This is my bag. | کیف |
| 17 | من چای دوست دارم. | I like tea. | چای |
| 19 | سگ در خانه است. | The dog is in the house. | سگ |
| 19 | گربه شیر می‌خورد. | The cat drinks milk. | شیر |
| 18 | پدر با قاشق آش می‌خورد. | Father eats soup with a spoon. | قاشق |
| 20 | جوجه دانه می‌خورد. | The chick eats seeds. | جوجه |
| 13 | ماه در آسمان است. | The moon is in the sky. | ماه |
| 13 | ستاره در آسمان است. | The star is in the sky. | ستاره |
| 21 | فیل بزرگ است. | The elephant is big. | فیل |
| 21 | گل زیبا است. | The flower is beautiful. | گل |
| 16 | درخت سبز است. | The tree is green. | درخت |
| 24 | صابون در حمام است. | The soap is in the bathroom. | صابون |
| 25 | طوطی حرف می‌زند. | The parrot talks. | طوطی |
| 27 | عینک بابا کجاست؟ | Where are Dad’s glasses? | عینک |
| 30 | مرغ تخم گذاشت. | The hen laid an egg. | مرغ |
| 21 | پرنده در لانه است. | The bird is in the nest. | لانه |
| 13 | ماهی در دریا است. | The fish is in the sea. | ماهی |
| 15 | برف سفید است. | Snow is white. | برف |
| 14 | موش پنیر دوست دارد. | The mouse likes cheese. | پنیر |
| 5 | بابا آمد. | Dad came. | بابا |
| 5 | مادر آمد. | Mother came. | مادر |
| 5 | مار آمد. | The snake came. | مار |
| 5 | من نان دارم. | I have bread. | نان |
| 5 | بابا بادام دارد. | Dad has almonds. | بادام |
| 6 | اسب آمد. | The horse came. | اسب |
| 7 | در سبد نان است. | There is bread in the basket. | سبد |
| 9 | این دست من است. | This is my hand. | دست |
| 5 | من دندان دارم. | I have teeth. | دندان |
| 7 | آب سرد است. | The water is cold. | سرد |
| 10 | بز در باران است. | The goat is in the rain. | بز |
| 7 | مار در آب است. | The snake is in the water. | مار |
| 12 | این توپ من است. | This is my ball. | توپ |
| 14 | پدر نامه نوشت. | Father wrote a letter. | نامه |
| 13 | من سه سیب دارم. | I have three apples. | سه |
| 14 | شب‌ها ماه درمی‌آید. | The moon comes out at night. | ماه |
| 16 | خورشید در آسمان است. | The sun is in the sky. | خورشید |
| 20 | کفش من کجاست؟ | Where is my shoe? | کفش |
| 25 | فیل خرطوم دارد. | The elephant has a trunk. | فیل |
| 19 | گاو شیر می‌دهد. | The cow gives milk. | گاو |
| 20 | خرگوش هویج می‌خورد. | The rabbit eats a carrot. | هویج |
| 10 | میمون موز دوست دارد. | The monkey likes bananas. | موز |
| 27 | زنبور عسل می‌سازد. | The bee makes honey. | عسل |
| 25 | قطار تند می‌رود. | The train goes fast. | قطار |
| 13 | هواپیما در آسمان است. | The airplane is in the sky. | هواپیما |
| 21 | لباس من سبز است. | My clothes are green. | لباس |
| 21 | کلید در کیف است. | The key is in the bag. | کلید |
| 16 | پرنده آواز می‌خواند. | The bird sings. | پرنده |
| 15 | ماشین بابا سفید است. | Dad’s car is white. | ماشین |
| 17 | دوچرخه دو چرخ دارد. | A bicycle has two wheels. | دوچرخه |
| 27 | من عینک دارم. | I have glasses. | عینک |
| 27 | ساعت روی دیوار است. | The clock is on the wall. | ساعت |
| 24 | آینه در حمام است. | The mirror is in the bathroom. | آینه |
| 27 | شمع روشن است. | The candle is lit. | شمع |
| 22 | ژاکت من گرم است. | My jacket is warm. | ژاکت |
| 22 | ژاله روی گل است. | There is dew on the flower. | گل |
| 24 | صبح زود بیدار شدم. | I woke up early in the morning. | صبح |
| 24 | حلزون آرام می‌رود. | The snail moves slowly. | حلزون |
| 25 | طناب بلند است. | The rope is long. | طناب |
| 26 | ظهر ناهار خوردیم. | We ate lunch at noon. | ظهر |
| 27 | عسل شیرین است. | Honey is sweet. | عسل |
| 27 | خرس عسل دوست دارد. | The bear likes honey. | خرس |
| 30 | غذا آماده است. | The food is ready. | غذا |
| 31 | مثلث سه ضلع دارد. | A triangle has three sides. | مثلث |
| 30 | ذرت زرد است. | Corn is yellow. | ذرت |
| 31 | قاضی در دادگاه است. | The judge is in court. | قاضی |
| 32 | پنگوئن روی یخ راه می‌رود. | The penguin walks on the ice. | پنگوئن |
| 32 | سؤال من این است. | This is my question. | سؤال |
| 21 | زرافه گردن بلندی دارد. | The giraffe has a long neck. | زرافه |
| 16 | اختاپوس هشت پا دارد. | An octopus has eight legs. | اختاپوس |
| 14 | کوسه در دریا شنا می‌کند. | The shark swims in the sea. | کوسه |
| 21 | کانگورو خیلی خوب می‌پرد. | The kangaroo jumps very well. | کانگورو |
| 11 | بادبادک در آسمان است. | The kite is in the sky. | بادبادک |
| 8 | من آناناس دوست دارم. | I like pineapple. | آناناس |

## Stories

### نان و آب (Bread and water), after lesson 5

- بابا آمد. (Dad came.)
- بابا نان دارد. (Dad has bread.)
- مادر آب دارد. (Mother has water.)
- بابا نان داد. (Dad gave bread.)
- مادر آب داد. (Mother gave water.)

### دوست من (My friend), after lesson 9

- سارا دوست من است. (Sara is my friend.)
- سارا سیب دارد. (Sara has an apple.)
- من نان دارم. (I have bread.)
- ما سیب و نان داریم. (We have apples and bread.)
- ما دوستیم. (We are friends.)

### اردک (The duck), after lesson 11

- این اردک است. (This is a duck.)
- اردک در آب است. (The duck is in the water.)
- اردک نان دوست دارد. (The duck likes bread.)
- من برای اردک نان بردم. (I took bread for the duck.)
- اردک زود آمد. (The duck came quickly.)

### سیب سارا (Sara’s apple), after lesson 13

- این سارا است. (This is Sara.)
- سارا یک سیب دارد. (Sara has an apple.)
- سیب سارا زرد است. (Sara’s apple is yellow.)
- سارا سیب را به بابا داد. (Sara gave the apple to Dad.)
- بابا سیب را دوست دارد. (Dad likes the apple.)

### شب (Night), after lesson 14

- شب است. (It is night.)
- ماه در آسمان است. (The moon is in the sky.)
- ستاره‌ها زیبا هستند. (The stars are beautiful.)
- من ماه و ستاره‌ها را دوست دارم. (I love the moon and the stars.)

### باران (Rain), after lesson 17

- امروز باران آمد. (Today it rained.)
- من چتر دارم. (I have an umbrella.)
- مادر چتر ندارد. (Mother doesn’t have an umbrella.)
- من و مادر زیر چتر رفتیم. (Mother and I went under the umbrella.)
- ما خیس نشدیم. (We didn’t get wet.)

### دایی بهداد (Uncle Behdad), after lesson 19

- آیرین دو دایی دارد. (Irene has two uncles.)
- اسم یکی از آنها بهداد است. (One of them is called Behdad.)
- دایی بهداد برای آیرین یک بازی ساخت. (Uncle Behdad made a game for Irene.)
- اسم بازی، اِنِری است. (The game is called Eneri.)
- در بازی یک گربه هست. (There is a cat in the game.)
- آیرین گربه را دوست دارد. (Irene loves the cat.)

### گربه و موش (The cat and the mouse), after lesson 21

- یک گربه در خانه بود. (There was a cat in the house.)
- یک موش هم در خانه بود. (There was a mouse in the house too.)
- موش پنیر دوست داشت. (The mouse liked cheese.)
- گربه موش را دید. (The cat saw the mouse.)
- موش زود به لانه رفت. (The mouse quickly went to its hole.)

### تولد (The birthday), after lesson 21

- امروز تولد آرش است. (Today is Arash’s birthday.)
- مادر کیک درست کرد. (Mother made a cake.)
- دوستان آرش آمدند. (Arash’s friends came.)
- آنها برای آرش بادکنک آوردند. (They brought balloons for Arash.)
- همه شاد بودند. (Everyone was happy.)

### طوطی ما (Our parrot), after lesson 25

- ما یک طوطی داریم. (We have a parrot.)
- طوطی ما سبز و زرد است. (Our parrot is green and yellow.)
- طوطی حرف می‌زند. (The parrot talks.)
- او می‌گوید: «سلام!» (It says: “Hello!”)
- من طوطی را خیلی دوست دارم. (I love the parrot very much.)

### صبح (Morning), after lesson 27

- صبح شد. (Morning came.)
- حسن از خواب بیدار شد. (Hasan woke up.)
- او دست و صورتش را با صابون شست. (He washed his hands and face with soap.)
- بعد صبحانه خورد. (Then he ate breakfast.)
- حسن به مدرسه رفت. (Hasan went to school.)

### حمام (Bath time), after lesson 27

- حسن به حمام رفت. (Hasan went to the bathroom.)
- او با آب گرم و صابون خودش را شست. (He washed himself with warm water and soap.)
- بعد با حوله خودش را خشک کرد. (Then he dried himself with a towel.)
- حسن تمیز شد. (Hasan was clean.)

### کلاغ و روباه (The crow and the fox), after lesson 28

- کلاغ یک تکه پنیر داشت. (The crow had a piece of cheese.)
- روباه پنیر را دید. (The fox saw the cheese.)
- روباه گفت: «چه صدای زیبایی داری! آواز بخوان.» (The fox said: “What a beautiful voice you have! Sing a song.”)
- کلاغ دهانش را باز کرد و پنیر افتاد. (The crow opened its beak and the cheese fell.)
- روباه پنیر را برداشت و رفت. (The fox took the cheese and left.)

### ناهار (Lunch), after lesson 30

- ظهر شد. (It was noon.)
- مادر غذا درست کرد. (Mother made food.)
- غذا برنج و مرغ بود. (The food was rice and chicken.)
- ما با هم ناهار خوردیم. (We ate lunch together.)
- غذا خیلی خوشمزه بود. (The food was very tasty.)

### مزرعه (The farm), after lesson 30

- پدربزرگ یک مزرعه دارد. (Grandpa has a farm.)
- در مزرعه گاو و گوسفند و مرغ هست. (On the farm there are cows, sheep and hens.)
- پدربزرگ ذرت و گندم می‌کارد. (Grandpa grows corn and wheat.)
- تابستان ما به مزرعه می‌رویم. (In summer we go to the farm.)

### باغ‌وحش (At the zoo), after lesson 32

- ما به باغ‌وحش رفتیم. (We went to the zoo.)
- در باغ‌وحش فیل و زرافه دیدیم. (At the zoo we saw an elephant and a giraffe.)
- میمون موز می‌خورد. (The monkey was eating a banana.)
- شیر خواب بود. (The lion was asleep.)
- من پنگوئن را خیلی دوست دارم. (I like the penguin very much.)

### سؤال آرش (Arash’s question), after lesson 32

- آرش یک سؤال دارد. (Arash has a question.)
- او از معلم پرسید: «پنگوئن کجا زندگی می‌کند؟» (He asked the teacher: “Where does the penguin live?”)
- معلم گفت: «پنگوئن در جای خیلی سرد زندگی می‌کند.» (The teacher said: “The penguin lives in a very cold place.”)
- آرش گفت: «پس پنگوئن ژاکت لازم ندارد؟» (Arash said: “So the penguin doesn’t need a jacket?”)
- همه خندیدند. (Everyone laughed.)
