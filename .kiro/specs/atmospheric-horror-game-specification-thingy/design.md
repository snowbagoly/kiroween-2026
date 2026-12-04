# Design: Night Shift -- 1903 (Telegraph Operator Game)

This document explains how the requirements in `requirements.md` are built. Requirement numbers (R1 to R20) are written in brackets.

## 1. Overview

- One browser page. Vanilla JavaScript (ES modules), SVG, CSS, and the Web Audio API. No libraries, no files from other sites [R11]. The only package in the project is the dev-only test library `fast-check`.
- Source lives in `src/`. A small Node script, `build.mjs`, with no packages, copies everything into one file, `dist/index.html`. That file is what gets published [R11.1, R14.1]. The three fonts in `fonts/` are inlined into it as base64 `@font-face` rules [R11.2].
- All game rules live in plain JavaScript with no browser calls. The browser parts (keys, SVG, audio) sit around it. This lets us test the rules with `node --test` and no browser.
- Time and random numbers are passed in (a `clock` and a seeded `rng`). Tests and Judge mode can then control them.

## 2. Project layout

```
index.html              page shell, base styles, mode colours and the tab icon (N in Morse, an inline SVG); loaded by dev server and inlined by the build
build.mjs               inlines src/ and fonts/ into dist/index.html (and the dev pages)
fonts/                  Special Elite, IM Fell English SC, Caveat (.woff2), fonts.css, licences  [R11.2]
dev/                    manual check pages for sound (audio.html, night.html), built to dist/dev-*.html
src/
  main.js               boots the app, wires everything; also the game over sequence, the dawn and the endings [R5.5, R9.9]
  core/                 pure rules, no DOM, no audio
    events.js           the tiny event bus (on, emit)
    morse.js            letter table, decoder, a message as code and its marks on a tape (encodeText, tapeMarks)
    hand.js             learns the player's hand: threshold, letter gap, wpm     [R3.3]
    send.js             sending flow (uses hand.js)
    receive.js          receiving flow: replay counter, pauses
    day-clock.js        game clock, arrivals, spike, speed-ups, dawn             [R9.7]
    idle.js             lives lost while idling, and the late drain               [R9.7f, R9.7h]
    message-pool.js     the 1903 telegrams as data                                [R12.5]
    messages.js         day builder: picks and places a day's messages            [R9.2]
    lives.js            lives, streak, refill
    stats.js            counters, wpm
    game.js             state machine (screens and day flow)
    tutorial.js         instruction sheets
    morning.js          a morning's things, looked-at marks and riddle            [R20]
    settings.js         settings and saved data
    rng.js              seeded random numbers
  input/
    keyboard.js         Space and letter keys; pressStart() and pressEnd() for any input
    pointer.js          touch Morse key                       [R15]  (T27)
  audio/
    engine.js           AudioContext, buses, compressor, mute, volume
    voices.js           telegraph tone, sounder, tick, tock, static, bells, stamp, rustle
    office-sound.js     room tone, rain, wind, wires, hum; the phonograph's waltz as the night music
    fault-sound.js      the line spitting, the snap, knocks, phantom clicks, the figure, robin
    horror-voices.js    one-shots: thunder, barn owl, knocking                    [R6.1]
    phonograph.js       period record sound: needle, warp, crackle, reverb, sticking
    piano.js            plain piano for the story's nocturne and the Day Shift waltz
    scores.js           the waltz and the nocturne as note data
    music-day.js        the night waltz in major, and birdsong                   [R7.3]
    sequencer.js        plays a letter as tones on the audio clock
    captions.js         sound name to caption text
  director/
    horror.js           intensity and random one-shot scheduling
    dread.js            unease that builds through the night                      [R6.7]
    faults.js           what a mistake does, by lives left; omens; last warning   [R6.4]
    thoughts.js         character thoughts and fact picking
    thoughts-data.js    the thoughts and facts as data                            [R12]
    order.js            the order on Day 3, the end of the story (pure)           [R18]
    order-scene.js      the open order seen and heard: sounder, heart, waltz, dark, the zoom, the answer [R18.3, R18.5]
  office/               the one room, at night and by day                         [R6, R11.4]
    drawings.js         calendar, clock, window, lamp, galvanometer, key, figure (drawn once)
    scenery.js          grass, reeds, trees, raindrops grown from a seed
    room.js             builds the room, fitRoom(), room-hidden
    forms.js            telegram form, spike, SENT/RECEIVED stamp, paper tape
    galvanometer.js     springy needle driven by lives
    light.js            lamp light, stutter, dim-around-the-needle, dark corners, dawn light
    daylight.js         the office by day: the bird past the window                 [R7.2a]
    codebook.js         the codebook card                                          [R3.1a]
    vane-notes.js       Vane's notes on the wall from Day 2 (notesShown)           [R20.9]
    letter.js           the letter to Ada on the desk from Day 1 (letterShown)    [R20.15]
    order-card.js       the order's card in the form's place while it is open     [R18.3]
    pile.js             the pile of finished forms on the desk; the laid-out forms with the shining words [R18.1a, R18.4]
    order-list.js       the list of words and questions, and the "Ask it" card   [R18.4b]
    morning.js          the morning: date card, its scene (slide 6's office, or the marsh) with things to click, close-ups, the lock, the tape  [R20]
  story/                the magic-lantern show                                    [R17]
    intro.js            slide data (STORY_SLIDES: the letter's lines and sounds), slide player, letter writer, Space / Esc
    ambience.js         every story sound's settings in one place
    story-sound.js      each slide's sound picture
    slides/             hall.js, room.js, advert.js, train.js, station.js, office.js
    arc.js              MORNINGS (things, close-ups, riddles), VANE_NOTES, the cutscenes' slides (ARC_SLIDES)  [R20]
    slides/             also logbook.js, label.js (Morning 1's cutscene); marsh.js (Morning 2's causeway and what Vane left there, MARSH_FINDS; mended, with the marker, for the epilogue), tape.js, dawn-letter.js (Morning 2's cutscene); printed.js (the epilogue's waltz in print)
  ui/
    screens.js          start card, story offer, tutorial dialog and sheets, day intro card, notices
    options.js          Options menu and "Line Held"
    effects-fx.js       one-shot overlays (static)
  css/                  office, notices, start, story, morning (colours as variables, set per mode in index.html)
  judge/
    judge.js            Judge panel: the chapters, four buttons, the welcome card
test/                   node:test unit tests; test/props/ property tests (fast-check, shared arbitraries.js)
tools/shots.mjs         headless Chrome screenshots (always --mute-audio)
```

## 3. Architecture

```
 input (keys, touch)            audio (Web Audio)
        |                              ^
        v                              |
   +----------+   events    +----------------------------------+
   |  game.js | ----------> | directors + office/ui + audio     |
   |  (rules) | <---------- | (listen and show)                 |
   +----------+   input     +----------------------------------+
        |
        v
   core/lives, stats, messages, morse, hand, day-clock, idle
```

- `game.js` owns one state object and one function, `dispatch(event)`. Input turns into events such as `PRESS_END`, `LETTER_TYPED`, `TICK`, `NEXT_DAY`. The rules change the state and emit output events such as `LETTER_OK`, `LETTER_WRONG`, `LIFE_LOST`, `ARRIVED`, `MESSAGE_DONE`, `DAWN`, `DAY_ENDED`.
- UI, audio and the directors only listen to output events. They never change the rules. This keeps Judge mode simple: cheats are just extra input events.
- A tiny event bus (`on`, `emit`) connects the parts. No framework.
- **One office, night and day.** Every mode is played in the office (`office/room.js`). Day Shift mounts it with `daylight: true`: the `.office.daylight` class shows the day sky, clouds, sunlight and bird (`.day-only`) and hides the lamp's flame, the rain and the drops. The lamp light, the faults, the dread, the dying line and the dawn are only mounted at night.
- **One scope.** The bundler puts all modules in one scope, so top-level names must be unique across modules (the build checks this). The office's galvanometer class is `OfficeGalvanometer` and its sound class is `OfficeSound`, so they do not clash with the Day Shift ones.

## 4. Screens and flow [R1, R2, R5, R8, R9, R17, R20]

The screens are `SCREENS` in `core/game.js`. Each `go(screen)` emits a `SCREEN` event, and `main.js` draws it.

```
boot -> start -> (storyOffer) -> (story) -> (tutorialDialog) -> (tutorial) -> dayIntro -> playing
playing -> messageDone -> playing (next form on the spike) | waiting (desk empty, or all done)
waiting -> playing (ARRIVED) | dayStats (DAWN: all 5 done, clock at 06:00)
dayStats -> dayIntro (next day) | closing (after Day 3)
dayStats -> morning (Night Shift, after Day 1 and after Day 2) -> dayIntro (next day)
dayStats -> epilogue (Night Shift, after Day 3) -> closing
playing / messageDone / waiting (0 lives, or TIME_UP at 06:00 with work left) -> gameOver
gameOver -> dayIntro ("Restart this day") | start ("Main menu")
closing -> start
Options "End game" (during a run) -> confirm -> start
```

| Screen | What it shows | Leaves when |
|---|---|---|
| `start` | company card over the empty office: name, Station 7, roster, mode buttons, Judge | a mode is picked (`PICK_MODE`) |
| `storyOffer` | "Read the letter", "Go straight to the desk", tick "Always go straight to the desk" | a button (`STORY_CHOICE`) |
| `story` | the lantern show | last slide ends, or Esc (`STORY_DONE`) |
| `tutorialDialog` | "Start tutorial", "Not now", "Never" | a button (`TUTORIAL_CHOICE`) |
| `tutorial` | the desk with instruction sheets | all sheets done or "Put the sheets away" (`TUTORIAL_DONE`) |
| `dayIntro` | a card: "Day N", its date under it in italics (`DAY_DATES` in `ui/screens.js`, every mode), that day's line (`DAY_INTROS`), "Start the day" | the button (`CONTINUE`) |
| `playing` | office, form, spike, tape, galvanometer, codebook, wall clock | the message is done, 0 lives, or `TIME_UP` |
| `messageDone` | the stamp on the form (no card in the office) | by itself after 1.6 s (`NEXT_MESSAGE`; waits while Options is open) |
| `waiting` | the office with an empty desk, the clock running at 4x or 6x | a form arrives, or `DAWN` |
| `dayStats` | "SHIFT ENDED 06:00" company notice with stats, "Next day" | "Next day" (`NEXT_DAY`) |
| `gameOver` | snap, dark, "THE LINE IS DEAD", dismissal telegram with buttons (Day Shift: the calm "A rest is ordered" telegram, R5.6) | a button (`RESTART_DAY`, `MAIN_MENU`) |
| `orderLost` | black, then a company notice: Head Office to "Night Operator, Station 7", "WHY HAVE YOU NOT REPORTED", with "Restart this day" and "Back to the start", and in Judge mode "Ask again" [R18.7] | a button (`RESTART_DAY`, `MAIN_MENU`, and in Judge mode `ORDER_RETRY`) |
| `morning` | the date card, then the office (Morning 2: a note over the office, then the marsh): things to click, close-ups, the riddle (no button skips it); then the cutscene | the cutscene ends, or Esc in it (`MORNING_DONE`) |
| `epilogue` | the epilogue's lantern slides and the end of the letter | last slide ends, or Esc (`STORY_DONE`) |
| `closing` | closing company notice and best stats | `CONTINUE` |

The game clock ticks (`TICK`) in `playing`, `messageDone` and `waiting` (`CLOCK_SCREENS`).

**The dawn** is not a screen of its own. On `DAWN` the game goes to `dayStats` at once, and `main.js` (Night Shift only) plays the dawn in the office: the `at-dawn` class, the lamp out, the bell striking six. It shows the notice 6 s later, while the bell is still striking, and a robin sings at 10.5 s and 14 s. In Day Shift the notice comes straight away.

**Game over** is played by `main.js`: the snap, the figure, the dark and "THE LINE IS DEAD" in the player's hand, then the notice from `ui/screens.js`. The whole line and the notice are on the page from the start but hidden, so they already take their space: the words appear where they stay and do not move up when the notice shows. Under each letter its dots and dashes show as the sounder taps them (a dash grows for as long as it is held), and the letter surfaces as it ends.

Skipping rules: `storyOffer` and `story` are skipped in Judge mode [R13.5]. `morning` and `epilogue` only come in Night Shift, and Judge mode keeps them both (`storyOn` in `core/game.js`): playing on from a night leads into its morning, as in normal play [R13.5, R20.1, R20.11, R20.12]. `tutorialDialog` is skipped in Judge mode and when the tutorial setting is "Never".

Day dates: Day 1 is Wednesday, 4 November 1903 (the newspaper on slide 3 is dated Tuesday, 3 November). Day 2 and Day 3 follow. In Day Shift the calendar on the wall is on November, crossed off up to the day before (`crossedTo(day)` in `office/room.js`). In Night Shift it is Mr Vane's October sheet every night (`VANE_CALENDAR` in `story/arc.js`), the same sheet as story slide 6 and Morning 1's close-up; `calendarFor(mode, day)` picks it [R9.8, R20.9]. The roster on the start card shows the dates, and the `dayIntro` card shows the day's date in full ("Wednesday, 4 November 1903"), in every mode (`DAY_DATES` in `ui/screens.js`).

Checkpoint [R5.6a]: when a day starts, `game.js` keeps `checkpoint = { day, days, messages, arrivals }` in memory only: copies of the earlier days' stats, and that day's messages and arrival times. "Restart this day" restores it with full lives, zeroed stats for that day and a fresh clock at 22:00, so the same telegrams arrive at the same times. Nothing is written for it, so a reload drops the run [R5.6b]. The learned hand is not part of the checkpoint; it keeps learning. The checkpoint is taken at `dayIntro`, after the morning, so "Restart this day" never plays the morning again [R20.13]. Vane's notes hang on the wall from Day 2 in Night Shift whether or not Morning 1 was played [R20.12].

## 5. Morse engine [R3]

**Letter table.** An object `A..Z` to strings of `.` and `-`.

**The hand** (`core/hand.js`) [R3.3]:

```
state: { dot, dash, recent[] }          new player: dot 120, dash 360
threshold = (dot + dash) / 2            new player: 240 ms
unit      = (dot + dash / 3) / 2        new player: 120 ms
letterGap = clamp(unit * 6, 450, 1600)  new player: 720 ms
wpm       = round(1200 / unit)
classify(ms): push clamp(ms, 30, 2000) to recent (keep last 20);
              if recent has 4 or more, learn(); return ms >= threshold ? '-' : '.'
learn(): sort the logs of recent; pick the split that best separates two groups
         (largest n1 * n2 * (mean1 - mean2)^2); short = median of group 1, long = median of group 2;
         if long / short >= 1.8: dot = short, dash = long
         else: one kind only; move whichever symbol it resembles, keep the other at least 2x apart
```

Medians keep one stray press (a key held for seconds) from throwing the hand off. The hand is pure: no clock, no storage. `main.js` loads `{dot, dash}` from settings at boot and saves it after each letter (not in Judge mode) [R3.3a]. "Forget my hand" resets it to the new player's hand.

**Sending input** (`core/send.js` and `input/keyboard.js`):

1. On `keydown` of Space with `event.repeat === false` and no press active, store `t0 = clock.now()`, start the tone, press the key [R3.2, R3.8]. Ignore `event.repeat === true` events completely [R3.8].
2. On `keyup`, compute `d = now - t0`. `hand.classify(d)` gives the dot or dash and learns from it. Stop the tone. Append to the current pattern and to the tape. Start a letter-gap timer of `hand.letterGap` [R3.4].
3. A new press cancels the timer. When the timer fires, `decode(pattern)` returns a letter or `null`. The tape pencils the letter (or a red `?`) under the group [R3.4a].
3a. **The line moves for the wanted symbol** [R3.3c]: the reader asks `expected()` (from `main.js`: the form's next letter in play, A on the tutorial's letter sheet, else null). `wantedSymbol(pattern, expected)` (`core/morse.js`) is the symbol that letter needs next, or null when there is none or the pattern has left the letter's path. `pressLine(threshold, wanted)` is this press's line: `threshold * 0.9` for a dash, `threshold * 1.1` for a dot (`NEAR_LINE` = 0.1), else the threshold. A new player's line is then 216 or 264 ms. `hand.classify(d, line)` reads the press against it and learns the real length. The reader's `line` gives it to the hold meter, which draws `meterFill(ms, line, threshold)`: the mark stays in the middle, and the bar fills a touch faster or slower up to it, so it turns into a dash exactly at the mark. On release it is drawn once more at the real length, so the bar always agrees with the symbol read.
4. If `pattern.length > 4` the pattern is decoded at once as wrong, since no letter has more than 4 symbols.
5. The window `blur` event cancels any running press, so a held key never gets stuck.
6. Compare with the expected letter. Right: the letter fades on the form, move on [R3.5]. Wrong: `LIFE_LOST`, red strike on the tape, red tally on the form, same letter again [R3.6].

The hold meter shows the current press growing, with a mark at `hand.threshold`, during the tutorial and in play [R2.3]. It is drawn against the press's own line (step 3a) [R3.3c].

**Touch** (`input/pointer.js`, T27) uses `pointerdown` and `pointerup` on the key and the sounder, and the same `hand.classify` [R15.1]. Both inputs call the same `pressStart()` and `pressEnd()` functions. One finger holds the key; a second finger is ignored, and a cancelled touch drops the press so the key never sticks. A mouse click on the key works too.

**Receiving** [R4]: `audio/sequencer.js` plays one letter at a time using the audio clock (`ctx.currentTime`). Timings stay fixed at dot 120 ms, dash 360 ms, 120 ms between symbols: the other station has its own hand, not the player's.

```
play letter -> wait for typed letter
   right: fill blank, 400 ms pause, play next letter
   wrong: LIFE_LOST, play same letter again (free)
   15 s no input: replay once (free)
   Replay button: replays; counts 1 of 3 in Night Shift, free in Day Shift, free after a mistake
```

The sounder arm and the "click" and "clack" are scheduled from the same list of tone times as the tones [R4.1]. In the office the received message fills a blank telegram form [R4.2], stamped RECEIVED at the end [R4.5b].

**Tape.** Backspace tears the tape off [R3.4a]. The tape keeps at most 120 items. Backspace is ignored while the game waits for a typed letter.

## 6. Data

### Messages [R9, R12.5, R6.3]

`core/messages.js` holds plain data, written for 1903: routine traffic (births, deaths, freight prices), people's lives, quiet small-hours telegrams that are faintly off, threads (small stories in parts) and strange messages. Each message:

```js
{ id: "d1-03", to: "J. Pell, Harbour Office", from: "Capt. Wren",
  text: "ARRIVING TUESDAY TRAIN STOP", day: 1 | 2 | 3,
  kind: "send" | "receive" | "either",
  strange: false, abbreviations: false, thread: null | { id: "ship", part: 1 },
  hand: null | "vane" | "operator",   // whose hand: VN's (ink and timing) or the operator's own [R20.5a]
  order: false, extra: false }         // the order on Day 3, and Vane's last telegram after it [R18]
```

`to` and `from` are written on the form; only `text` is keyed. Derived: `letters` (spaces removed), `length` class: `short` (up to 10 letters), `long` (20 or more), else `medium`.

**Day builder** `buildDay(day, mode, rng)` picks 5 messages (6 on Day 3 in Night Shift: `messagesPerDay(day, mode)` replaces the constant `MESSAGES_PER_DAY`, and the HUD, the stats and the day's end read it) and their arrival times:

1. Choose from the pool of that day and mode (Day Shift uses `strange: false` only [R7.2]).
2. Rules to satisfy: at least one short and one long [R9.2]; lengths not sorted [R9.2]; no long message among the last two [R9.2]; on Day 1 a short first message and every message within two lines of the form (`formLines`, 17 characters a line) [R9.2a]; Night Shift strange counts: Day 1 only the 5th, Day 2 at least 2, Day 3 at least 3 [R6.3, R6.7]; Day 3 at least 2 send and 2 receive [R9.2].
3. The 5th message of Day 1 in Night Shift is the fixed telegram to "Mr E. Vane, Station 7": `WHY HAVE YOU NOT REPORTED` (it counts as strange and long) [R6.3a]. In Day Shift it is a normal message.
4. A day may hold one thread, and its parts keep their order [R12.5].
4a. The story's telegrams (Night Shift only) [R20.3 to R20.5]: Day 2 gets one message from VN (`hand: "vane"`, received), Mrs M. Vane's "IS HE WITH YOU" (received) and the echo: Day 1's last telegram, Head Office's question to Vane (R6.3a), received from "Station 7" with `hand: "operator"` (the player's own hand on the sounder and the ink of the letter to Ada), with the operator's thought "That is the telegram I sent last night. In my hand. It sends just as I do." [R20.4]; Day 3 gets its six messages in a fixed order, not placed at random [R20.5]: (1) Mrs M. Vane's "HIS GOODNIGHT CAME TONIGHT STOP IS HE THERE" (received, `s3-wife`: earlier that night the thing sent Vane's goodnight to her again, in his hand; tonight, so its copy is never on Morning 2's spike); (2) a doctor's telegram to send, from "Dr Hollis" to "Miss R. Marsh, Kingsport": "MOTHER WILL FEEL BETTER AT HOME" (`s3-home`, holding FEEL and HOME; ordinary, `strange: false`); (3) "WHO DO YOU WRITE TO" received from "Station 7" with `hand: "operator"`, with the operator's thought "It knows every telegram on this line, and still it has to ask. Has it ever had anyone?"; (4) the order (R18, design 19); (5) a sweetheart's telegram to send, from "J. Finch" to "Miss E. Lark, Fenton": "ARRIVE TOMORROW STOP ALL MY LOVE" (`s3-love`, holding TOMORROW and LOVE; `hand: null`, ordinary ink, `strange: false`; it is also the telegram of love the thing gives back, design 19); (6) a send form with `hand: "operator"`, to "Mr E. Vane, Station 7", from "Station 7": "I AM STILL HERE", with the operator's thought "That is my writing. I never wrote this." Then the sign. The doctor's and the sweetheart's telegrams are ordinary; the other four count as strange. None is among the random picks (`story: true`, `STORY` in `core/message-pool.js`): on Day 2 the story's three are the day's strange messages, among two of the day's work; on Day 3 all five are fixed (`STORY[3]`), so `buildDay` picks nothing and the length rules of step 2 do not apply to it. The four words of the order (`ORDER_WORDS`, design 19) are in the 2nd and the 5th and in no other form; `messages.test.js` checks it. A story telegram may carry `thought`: the operator's thought on it, shown when a form to send appears or once a received one is all written down, never dropped for a reaction, and keeping its place in the day's two (`createThoughts().newDay(messages)`, `story(message)`) [R12.2]. No telegram ever carries the word ADA, in its text, address or signature (`messages.test.js`): the thing never learns who the operator writes to [R20.2a].
5. Arrival times: the first at 22:00, the rest spread to 04:00 with a little seeded jitter, in order [R9.7b].
6. Shuffle with the seeded `rng` and retry (up to 200 times) until all rules hold. A test checks this for 1000 seeds.

Pool size: at least 12 messages per day. Text is at most 30 letters on Day 1.

### Thoughts [R12]

As before, plus: every fact is checked to be true for 1903 (some lines were written for 1873), the operator is "they", and up to 2 thoughts may compare the work to music [R12.1a, R12.4].

The thought line (`.office-stage .thought-line`) sits in the middle of the room, centred, in the open wall just above the key (66% down the stage), where the eye already is; not on the desk's edge, where it was easy to overlook [R12.1]. It is larger than the rest of the room's text (1.05 to 1.4 rem) on a dark band with a soft shadow, and fades in and out over 8 s as before. On a phone it sits at the same height of its column.

### Story [R17]

`STORY_SLIDES` in `story/intro.js` holds the six slides as data (the mornings' and the epilogue's slides are in `story/arc.js`, design 21): `{ scene, lines[], sounds: [[atMs, name, repeatMs?]], music, wind, rain, drips, indoors, … }`. The sounds are the one-off moments of a slide's sound picture (a bill flapping, a cab passing), and their settings are in `story/ambience.js`. Moments that are seen (the shade at the window, the crow) are timed in `story.css`. `story/slides/*.js` each export a function that returns the slide's SVG.

The letter is written out a line at a time, at `WRITE_MS_PER_CHAR` (55 ms) a character, with `LINE_PAUSE_MS` (700) between lines. A line that wraps is laid out first with `text-wrap: balance`, split into the rows its words fall on, and each row is written after the one above it (`writeLine`, `.intro-letter .row`), so two rows are never written at once. The wipe ends a little outside each row, so the last letter's flourish and the glow are not cut off [R17.1].

### Saved data [R8.4, R2, R3.3a]

One localStorage key `nightshift.v1`. Saves under the game's old key are not read.

```js
{ version: 1,
  settings: { musicVol, sfxVol, mute, music: true, reduceFlashing, captions,
              showLivesNumber, tutorial: "ask" | "never" },
  hand: { dot: 120, dash: 360 },
  best: { night: Stats|null, day: Stats|null } }
```

`settings.js` wraps storage in `load()` and `save()`. In Judge mode `save()` does nothing [R13.5]. If localStorage is blocked or full, the game keeps working with defaults in memory.

## 7. Lives, stats, game clock, idling [R5, R8, R9.7]

`core/lives.js` and `core/stats.js` are unchanged (max 10, refill after 3 clean messages, wpm). There is no rank: the notices show the numbers only, and the best run is the one with the higher accuracy, then speed.

**A run of mistakes** [R5.4a]: `game.js` keeps `graceUntil`. A wrong letter at time `t` (the `t` of its `LETTER` event) with `t < graceUntil` emits `LETTER_WRONG { free: true }` and nothing else: no life, no stats mistake, no faults (they run on `LIFE_LOST`), and the message stays clean or not as it was. Otherwise it costs a life as before and sets `graceUntil = t + FAULT_GRACE_MS` (3000). A right letter, a new message and a new day set it back to `-Infinity`. In sending, a misread burst is one fault; in receiving, typing through the alphabet still costs a life every 3 s. `drainLife` (idling, the late drain) ignores it.

**Game clock** (`core/day-clock.js`, pure: it gets `tick(realMs)` calls and returns events) [R9.7]:

```
day = { realMinutes: 10 | 16 | 16 (20 on Day 3 in Night Shift), arrivals: 5 times (6 on Day 3 in Night Shift) from 22:00 to 04:00 }
base speed: 480 game minutes per realMinutes     (22:00 to 06:00 at 1x)
speed: 1x while a message is in hand
       4x while nothing is waiting; after 2 real seconds of an empty desk the next one
          is handed in at once, the clock jumping to its time (EMPTY_DESK_MS)
       6x once all 5 are done, until 06:00
events: ARRIVED(message) -> counter bell; to the desk, or onto the spike if busy
        DAWN             -> all 5 done; the clock runs on at 6x to 06:00
        TIME_UP          -> 06:00 with a message in hand or waiting: the day is lost
state:  minutes, waiting[], started, held
```

The clock starts on the first key press or typed letter of the day, and stops while held [R9.7a]. The stamp on a finished form uses the current time [R3.7]. The wall clock's hands show the same time as the HUD on every tick: main.js sends each `CLOCK` to `office.setTime`, and the hands glide to it in 0.2 s, linearly, as long as one tick. `windOn` in `office/room.js` counts the hands' minutes on past the hour and past midnight, so the angles only grow and the hands never wind back a whole turn from :59 to :00 [R9.7]. The day always ends at 06:00 [R9.7e]. `game.js` treats `TIME_UP` like 0 lives: the game over plays, with "TELEGRAMS NOT SENT" on the dismissal telegram [R9.7g].

**Late drain** (in `core/idle.js`) [R9.7h]: past 04:00 with a message not done, it emits `LATE_LIFE_LOST` every 20 s of real time, every 10 s from 05:00. It stops while held, and is off in Day Shift. It runs beside the idle rule; both count, so a slow, idle player loses lives fast. `game.js` treats it like `IDLE_LIFE_LOST`.

**Idling** (`core/idle.js`, pure: `tick(realMs, { waiting, started, mode, held })`) [R9.7f]: after 6 s with no press or typed letter while a message waits, it emits `IDLE_LIFE_LOST`, then again every 17 s. Any press or typed letter resets it. It is off in Day Shift, while held, and before the first input of the day. The 15 s receive auto-replay [R4.5a] is not input, so it does not reset the idle time. `game.js` treats `IDLE_LIFE_LOST` like a mistake for lives, the clean streak and the faults, but not for the stats' mistake count.

## 8. Visuals [R1, R3, R4, R5, R7, R9, R11.4]

### The office (Night Shift) [R11.4]

Laid out at a 900 px design height and scaled as a whole with CSS `zoom` (`fitOffice()` in `office/room.js`, on load and resize). Design width is from the screen's aspect, up to 1700 px. On a wider screen the office still fills it: `fitOffice` gives `side`, the extra on each side, and the office pads its sides by it (`--side`), so the room keeps 1700 px in the middle and the wallpaper and the desk run to the edges. The lamp and the room's lights (the lamp glow, the dawn light) are placed in the room with `calc()` from `--side`. `#app` has no width cap, so nothing leaves a band beside the office or scrolls [R11.4].

| Area | What is there |
|---|---|
| Left wall | the window (rain, the marsh, the pole the wires run to, a bare tree; clinging drops as an HTML layer), 290 px tall, a little larger than the wall clock (235 px), and the codebook card below it, 260 px wide so it clears the lamp (enlarged, it is as large as before: zoom 1.85) |
| Centre | the calendar, the paper tape, the hold meter, the key on the desk |
| Right wall | the wall clock (regulator, swinging pendulum), the galvanometer, the telegram form, the spike and the pile of finished forms (design 19) on the desk |
| Front left | the oil lamp, the largest thing in the room; the room's light comes from it |

Below 1050 px wide the room becomes one scrolling column without the window, clock, calendar and lamp. This is also the phone layout [R15.3]. There the game clock is shown as text.

**The key and the sounder** (`drawKey`, `drawSounder` in `office/drawings.js`): each has two brass binding posts with knurled nuts, and every wire is a cloth-covered cord whose end goes under a nut. On the desk the key's far post is wired across to the sounder's near post (`toSounder`, `fromKey`); the cord sags to the desk between them. Every other lead loops back and drops through the desk. Below 1050 px the two do not stand side by side, so the cable is hidden and that lead drops through the desk too (`.to-sounder`, `.to-desk`, `.from-key` in `office.css`). The close-ups and story slide 6 draw only the drops. The sounder's stop screw hangs from a bracket on its pillar, over the arm. The galvanometer's two wires are the same cord: `fit()` in `office/room.js` measures the desk's back edge (the top of `.station::before`) and runs them down the wall to it (`gauge.wires(y)`, `galvanometerWires` in `office/drawings.js`), so they go down behind the desk at any screen size. Where there is no desk line (one column, phone) and in the close-up, they loop up behind the board.

**Codebook** (`office/codebook.js`): a printed card, 2 columns (A to M, N to Z) [R3.1a]. Click enlarges it to the middle of the screen; click again or Esc puts it back. No letter shortcut.

**Vane's notes** (`office/vane-notes.js`) [R20.9]: from Day 2 in Night Shift, a torn logbook page (ledger paper with blue rules and a red margin, torn along the top, 150 px wide) pinned up and to the right of the codebook, above the calendar, with his rules (five lines, among them the hedged one about feeling, and, below them in a shakier hand, "I have no questions left.") in Caveat in his dark ink (`--ink-vane`). It is mounted in every Night Shift office and shown by `setDay` (`notesShown(mode, day)`), so it hangs whether or not Morning 1 was played [R20.12]. Click holds it up close like the codebook (`toggleCodebook(true, card)` in `main.js`), in larger type rather than zoomed; Esc or a click puts it back. In the one-column layout it sits under the codebook. On an upright phone it hangs small under the codebook, beside the form.

**The letter to Ada** (`office/letter.js`) [R20.15]: in Night Shift from Day 1, the operator's letter lies on the desk beside the key, a sheet folded open, "Dearest Ada," at its top in their ink (the ink of the letter to Ada) and a few lines below too small to read. It is part of the room, not a button (`role="img"`, its label says how it begins). The sheet lies in perspective to the left of the key, in the lamplight. While the order is open it stays lit with the key, and its first line catches the light (`light(on)`, the `.lit` class) [R18.3]. Day Shift has none. In the one-column layout it lies under the key; on an upright phone, between the lamp and the galvanometer.

**Inks** [R20.5a]: the form writes `hand: "vane"` messages in a dark, heavy ink (`--ink-vane`) and `hand: "operator"` messages in the ink of the letter to Ada (`--ink-letter`). Both are checked for 4.5:1 on the form [R10.4].

**Telegram form**: a Marsh & Western form in IM Fell English SC, with `to`, `from` and the text in Caveat handwriting. Words never break across lines. The next letter is underlined in pencil; sent letters fade; a wrong letter gets a red tally mark. A finished form gets a red SENT or RECEIVED stamp with the time and slides off; the next waiting form slides in [R3.1, R3.7, R4.5b, R9.7c]. Waiting forms show as a stack on the spike.

**Galvanometer** (`office/galvanometer.js`): a springy needle driven by `lives / max`. The dial has 10 marked steps and a red zone. The needle trembles more near the red zone. Each step down jolts it with a "tock"; 0 lives flings it against the zero stop [R5.1-5.3]. Its glass can carry the crack [R6.4b].

**Light** (`office/light.js`): the lamplight is a gradient layer. It can stutter, dim the room except the galvanometer (a cut-out around it), close the dark in from the corners, go out, and at dawn give way to the window's light shaft. With "Reduce flashing" every stutter is a 600 ms fade [R6.6].

**Window sky**: from 60% of the night (the game clock from 22:00 to 06:00 as 0 to 1) it lightens toward dawn [R9.9].

**Room hidden**: while the start card or the story covers the office, `body.room-hidden` stops drawing it and pauses its animations [R11.6].

**The wall** [R11.4]: papered as in story slide 6, with one wallpaper for both (`WALLPAPER` and `wallpaperTile` in `office/drawings.js`): a dark ground, a broad stripe a shade lighter and a small leaf twice up the narrow band, on an 80 px tile. The office gets it as `--wallpaper` (a data URI, `wallpaperCss`), the night or the day colours, and `css/office.css` lays it under the lamp's glow and a dark that deepens down the wall, from `--wall-shade` at the top (0.15 at night, 0.1 by day). The header and "your hand" stay at 4.5:1 on its lightest colour [R10.4]. Each glow on the wall (the lamp's, the sun's, the dawn's) is sized as a share of `--room-w`, the room's width between the sides, which `fitOffice`'s caller sets in px next to `--side` (100% when there are no sides). A gradient size never mixes % and px in one `calc()`: Chrome drops such a gradient, and with it the whole background, so the wall showed the bare page colour instead of the wallpaper (a test checks `office.css` for it).

### The start card [R1.1]

A second copy of the story's office slide (drawn with its own id prefix), dimmed, drifting sideways at one zoom (zooming made Chrome flicker on a busy graphics card). Over it, a printed company card with the roster. The mode buttons are printed lines on the card. The Options button stays in the upper right.

### The office by day [R7.2a]

The same room for Day Shift (`.office.daylight`). The window has a pale sky and clouds in two copies that drift and loop; the marsh is green-brown, with no rain and no drops on the glass. Sunlight comes through the panes as a beam (a clipped gradient with 14 dust motes) and a skewed patch on the desk with the cross of the window bars in it. The lamp stands unlit. `office/daylight.js` flies a bird across the window every 25 to 70 s, either way, above the marsh; if a letter is being keyed or sounding when one is due it tries again 3 s later, and with reduced motion it never flies. The wall clock and the notices use 10:00 to 18:00 (`startHourFor(mode)` in `core/day-clock.js`). On a narrow screen the sunlight is not drawn, like the window.

**Palette**: CSS variables per mode. All text pairs are checked for 4.5:1 [R10.4], including the new ones (ink on the form, pencil on the tape, the notices, the letter under the slides).

## 9. Audio [R4, R6, R7, R17, R20]

All sound is synthesized. No sample files.

**Engine** (`audio/engine.js`):

```
voices, office-sound -> sfxBus -----+
                                    +-> compressor -> masterGain -> destination
phonograph, piano, music -> musicBus+
```

Every sound module takes `{ ctx, sfxBus, musicBus }` from `engine.js`, so one volume, one mute and one "Music" switch rule everything [R6.8].

**Office voices**: `audio/office-sound.js` (`createNightSound`) keeps the room going: rain, room tone (rumble and mains hum), wind gusts, singing wires, the sour drone, and the phonograph. `audio/fault-sound.js` has the one-offs of a failing line: the line spitting (crackle on the sounder, a dull "tock", a low sour swell on E♭ with a tritone), the line repeating a wrong letter, the snap (crack, thump, jammed tone), knocks, phantom clicks, the figure, the robin, and the last warning's swell and glassy cluster. `audio/voices.js` has the counter bell, the church bell striking six, the stamp and the rustle of a new form. `audio/horror-voices.js` has the horror one-shots [R6.1]: thunder, knocking, and a barn owl (`playOwl`, in place of a crow, which roosts and keeps quiet after dark): one or two long hissing screeches from out on the marsh, noise through three formant bands (about 1.7, 2.9 and 4.8 kHz) that rise a little and then droop, with a rough flutter (about 30 Hz) and a faint voiced edge, dulled by distance, with the marsh's echo. Every knock is one door knock (`doorKnockInto`): for each blow the knuckle's crack (a few ms of noise through a band at 2.4 kHz) and the panel's short ring (`DOOR_MODES`: five damped wood modes from 210 Hz to 1.35 kHz, each gone in a few hundredths of a second), a small 165 Hz thump for the panel's weight, never a boom, and one dark echo off the passage (34 ms). `playKnock` (the director's knocking at the door) gives two or three blows 0.22 s apart, the middle one softer, a little to the right; `knock` in `fault-sound.js` (three knocks behind the operator, below 3 lives and at the last warning) gives three slow, harder ones close by. Until 03.12.2026 the knocking was a falling 110 to 55 Hz sine, too dull.

**Music** [R6.2]:

- Night Shift: `phonograph.js` plays the waltz in E♭ minor from `scores.js` through the period sound (needle, crackle, warp, reverb), as if from the next room. The key's tone is tuned to E♭.
- `music-night.js` (drone, hoo tones, heartbeat) is removed: its notes sit around D, a half step off the waltz's E♭, and the record and the room tone fill that space.
- The record can wobble, sag, drag flat and stick (one 0.8 s turn repeated 4 times), on calls from `dread.js` and `faults.js`.
- Story: `piano.js` plays the nocturne from the hall to the station, then fades [R17.4]. In the epilogue it plays to its close instead [R20.11]: `cadence()` jumps, after the bars already booked, to the score's last three bars (`CADENCE_BARS`: Bb, Ebm, and the low Ebm chord rolled and left to ring) and says how many seconds until that last chord (`pianoUntilLast`, with the same breathing as the score, `pianoBarBeat`).
- Day Shift: `music-day.js` [R7.3]: the night's waltz (scores.js) in Eb major, its Gb, Cb and Db raised, so the tune that is sad on the record at night is glad by day. Chords Eb, Ab, Bb7, Gm, Cm, Bb; AABA, 32 bars, about 80 s at 75 beats a minute, on the story's piano without the record. The left hand plays the bass on one and the chord on two. The tune is legato: each note is held into the next, and `Piano.playNote(..., { held: 3 })` lets the strings ring three times as long with a softer touch. It plays round and round with a 3 s breath between plays, with the birdsong chirps over it.

**Vane's hand** [R20.5a]: the sequencer takes its timing per message. VN's messages use a slower, heavier hand (`VANE_HAND` in `audio/sequencer.js`): dot 150 ms, dash 540 ms, 180 ms between symbols, a little louder (level 0.4), and 600 ms after a right letter instead of 400. It is a detail for those who listen: most players will not notice it, so nothing in the story, the hints or the order depends on it. Every other station keeps 120 / 360 / 120 and 400 [R4.1]. `hand: "operator"` messages play in the player's learned hand (`hand.dot`, `hand.dash`, `hand.unit`). The sign of the order (R18.2) taps in the player's own hand (`hand.dot`, `hand.dash`), with the tapper the game over uses for "THE LINE IS DEAD".

**The morning** [R20.6]: no music and no directors. The story's sound (`createStorySound`) plays the room tone, a little wind, light rain and drips on the glass and the clock ticking, all quiet. A close-up opening rustles like a form. The clock key scrapes into its lock, the bolt clicks, and the case door creaks open (`keyTurn`) [R20.9]. Out on the marsh (Morning 2, after "Follow him", `onScene`) the room goes: no rain, drips, ticking or room tone; the wind in the open (0.4), the wires singing (0.7), and a curlew far off after 6 s. Each letter pencilled onto the tape is a short pencil scratch (`pencilScratch(0.22)`) [R20.10]. With an ear to the ninth pole (`wireWaltz({ near: true })`) the same three notes come 4.5 times as loud, and half a second after them one dry click (`wireClick`: a short burst of noise at 1.9 kHz with a faint ring). Every 22 to 40 s (the first after 14 s), and 2.5 s after the test set is opened, the wire's singing settles into the waltz's first three notes (`wireWaltz`: Bb, Gb, B, two beats, one, two, at 0.8 s a beat, thin beating tones gliding from note to note) while the wire's own singing dips under it: it gives back what it has heard. Once the tape is read the wind drops to almost nothing and the wire falls silent (no more waltz); when the tape is taken the heron croaks far off and lifts away on a few slow wingbeats (`heronTakesOff`), and the wind and the wire come back. The same sound goes on into the cutscene, which disposes of it at the end. Under the cutscenes and the epilogue the nocturne (R17.4) plays again from its start and fades with the last slide.

**Captions** [R10.3]: each new voice gets a caption ("[the counter bell]", "[the line crackles]", "[a knock behind you]", "[a church bell strikes six]", "[the record sticks]"). The open order adds "[the sounder taps by itself]", "[a heartbeat, quickening]", "[the waltz, slow and out of tune]" "[the sounder taps: you are mine now]" and "[pipe smoke drifts past the lamp]" [R18.8].

## 10. Directors [R6]

**Horror** (`director/horror.js`): unchanged. `intensity` from day and lives; random one-shots (thunder, owl, knocking; the scream was dropped on 02.12.2026, R6.1) at least 8 s apart (4 s on Day 3), never while a key is down or a letter is being keyed. The knocking is only now and then [R6.1]: its weight is `knockWeight(intensity)` = 0.25 to 0.6 against 1 for thunder and the owl, and none comes within `KNOCK_GAP_MS` (90 s) of the last. On Day 3 that is about one knock every two minutes.

**Dread** (`director/dread.js`) [R6.7]: effects fade in at set points of the night (the game clock as 0 to 1) and grow until dawn. Day 1 uses the points below, Day 2 starts each effect at 70% of them, and Day 3 has every effect at full strength from 22:00.

| From (Day 1) | Effect |
|---|---|
| 15% | the light stutters (late on, a second of near-total dark) |
| 30% | wind gusts against the window |
| 50% | a second hum throbs against the mains |
| 55% | the record wobbles and sags |
| 60% | the sounder clicks once by itself, the needle twitches |

The dread does not knock: the knocking at the door is the horror director's alone, so it stays rare (until 03.12.2026 the dread knocked too, up to 1.5 times a minute, and the night sounded like constant knocking).

Dread one-offs share the one-shot gap with the horror director, so two never come together.

**Faults** (`director/faults.js`) [R6.4]: listens to `LIFE_LOST`, `IDLE_LIFE_LOST` and `LATE_LIFE_LOST`.

| Lives (of 10) | Adds |
|---|---|
| any | line spits, light stutters, room dims around the needle; all stronger the lower |
| below 7 | sour drone, dark closing in (while lives stay low) |
| below 5 | the line repeats the wrong letter, faint, in the player's hand (not on idling) |
| below 3 | the light goes out after the stutter; three knocks behind |
| first fall to 7, 5, 3 | one omen not yet seen today, 2.5 to 5 s later, in a quiet moment |
| fall to 1 | the last warning; the crack stays until the day ends |

Omens: blue flame, heavy air, record sticks (only if music is on). Nothing touches the key, tape, codebook or form [R6.4c].

Day Shift starts none of the directors [R7.1].

## 11. Options and settings [R10]

The Options button and Esc open one panel (`role="dialog"`, focus trapped, Esc closes), drawn as a company card. Content: music and effects sliders, mute, "Music", "Reduce flashing", "Captions", "Show lives as a number", "Full screen", "Forget my hand", "Start with tutorial", and "End game" during a run [R10.1a].

During a run the card reads "Line Held" and the game is held: the game clock, idling, the letter-gap timer, the 15 s timer, the directors, the clock's hands, the record and all sound stop (the `AudioContext` is suspended). Leaving the tab does the same [R10.1b]. Closing the card resumes it.

## 12. Tutorial [R2]

As before: 5 sheets as data. The sheet for the letter gap uses `hand.letterGap`. The hold meter is shown with the threshold mark. The sheets lie on the office desk, at night or by day. The game clock and idling do not run in the tutorial. Tutorial presses teach the hand [R2.7].

## 13. Kiroween Judge mode [R13]

The panel is for judges, not for debugging (cleaned up on 03.12.2026, T56). `judge/judge.js` draws it; `main.js` gives it a small `ctx`.

- **Chapters** (`CHAPTERS`, in story order) [R13.3a]:

  | Button | Does |
  |---|---|
  | The story | `JUDGE_STORY`, from slide 1 [R13.3g] |
  | Night 1: sending | `JUDGE_JUMP_DAY { day: 1, mode: 'night' }` |
  | Morning 1 | `JUDGE_MORNING { n: 1 }`: the nights before it count as played, with sample numbers |
  | Night 2: receiving | `JUDGE_JUMP_DAY { day: 2, mode: 'night' }` |
  | Morning 2 | `JUDGE_MORNING { n: 2 }` |
  | Night 3: the last puzzle | `JUDGE_ORDER { step: 'receive' }`: Day 3's order on the desk, from its first message; "Skip" counts a message as done and piles its form [R18.9, R13.3c] |
  | Epilogue | `JUDGE_JUMP_DAY { day: 'epilogue' }`, always Night Shift [R20.11] |
  | Game over | `JUDGE_FORCE_GAMEOVER` [R13.3f] |

- **From anywhere** [R13.3a]: before every chapter the panel calls `ctx.cut()`. `judgeCut()` in `main.js` takes down the story, the epilogue and a cutscene (`playStory`'s `cut()`: gone at once, no fade) and the morning, clearing each handle first, so a show's own end does not move the game on. Then the chapter's event; `render()` draws the new screen. `render()` also takes the story down whenever the game leaves the `story` screen (`leaveStory()`). "Game over" off a night desk opens the night first, then the game over 400 ms later. There is no "Dawn" chapter; `?dawn` still plays the dawn of the night on the desk (`JUDGE_DAWN`, Night 1 first if none), then its notice with sample numbers, for checks.
- **On the desk**: "Send it for me" / "Receive it for me" keys the whole message with the game's own sequencer at `SOLVE_SPEED` (2), tones and all [R13.3b]. "Mark as done" is `JUDGE_FINISH` [R13.3c]: the position goes to the end, `JUDGE_FILLED` fills in the form, and the message finishes as usual, so the stamp comes down and `scheduleNextMessage` brings the next one after `NEXT_MESSAGE_MS`. "Bring the next telegram" is `JUDGE_SKIP` on the empty desk; during a slide show the button is the show's own skip, as Esc. In a morning "Solve the riddle" is `JUDGE_SKIP` too: the drawer opens, or the tape is copied out. "Make a mistake" sends one wrong letter (E, or T where E is wanted) on the message in hand; a received letter is marked as heard first [R13.3e]. `deskTools(view)` in `judge/judge.js` gives each tool's label for the screen, or `null` to hide it; `main.js` gives the panel `ctx.view()` (the screen, the message's role, the slide show playing, whether "Send it for me" is running, the riddle, an arrival to come). The panel refreshes after every click and every 200 ms, since shows end and telegrams arrive by themselves; the "On the desk" section goes when no tool works. The `?dread=` query string still sets the director's override, for screenshots [R13.4].
- **Lives** [R13.3d]: `main.js` sends `JUDGE_INFINITE { on: true }` when the panel mounts. Lives fall as usual; at 0 they are set back to 1 (`LIVES_SET`), so the last warning and the faults at one life play, but no game over. It also covers idling and the late drain, and holds the clock before 06:00 until the work is done. The game clock runs at normal speed.
- **Look** [R13.2]: the panel is a printed company card like the start card (`.judge-panel` in `index.html`): the paper gradient, "Kiroween Judge" in IM Fell English SC, a "Running order" of the chapters with their dates in Special Elite (Wed. 4 Nov. to Spring 1904) and the notes ("sending", "receiving", "the last puzzle") pencilled in Caveat. It sits low on the left, over the lamp. The chapter the game is in is underlined, with a tick in the operator's ink in the margin: `chapterOf(view)` in `judge/judge.js` names it from the screen, the mode, the day and the morning on every refresh, so it follows the game as it goes on by itself, not only a click (no chapter in Day Shift, the start or the tutorial: the tick stays where it was). The running order is always open (it no longer folds; the tick shows where the game is), so the panel covers part of the codebook on the wall, which can still be held up close. "On the desk" holds the usable buttons as outlined plates; "Sending…" is the same plate, faded.
- **Welcome card** [R13.6]: what the game is, what the panel does, how lives work, Space and letters, captions in Options. "Start from the beginning" plays the story; under "or jump to a chapter", one plate per other chapter (`w-<chapter id>`), two to a row (one on a narrow screen), opens it. Each closes the card first.
- The learned hand is used but not saved; the story, the mornings, the epilogue and the tutorial are skipped unless jumped to [R13.5].
- The other `JUDGE_*` events in `core/game.js` (`JUDGE_SET_MODE`, `JUDGE_SET_MESSAGE`, `JUDGE_LIVES`, `JUDGE_SHOW_STATS`, `JUDGE_ORDER { step: 'list' }`) have no button; `JUDGE_ORDER { step: 'sign' }` is "Skip to the last puzzle", shown on Night 3 before the sign (`view.beforeSign`) [R13.3i], and `JUDGE_ORDER { step: 'ask', word: ORDER_RIGHT_WORD }` is "Ask the right question", shown while the order is open with no question on the desk (`view.choosing`) [R13.3j]. They stay for the tests and screenshots.
- Dev query strings for checks, not shown to players: `?story=5` (slide 5), `?mode=day` (Day Shift first), `?dawn` (ten to six, work done), `?dread=0.9` (late-night room at once), `?morning=N` (`&cutscene` goes on to its cutscene) and `?epilogue`. With any of them but `?dread` and `?mode`, the welcome card is not shown.

## 14. Accessibility and phones [R10, R15]

As before. New: the story's letter is real text with `aria-live="polite"`, so a screen reader reads each line. The counter bell, the figure, the omens and the dawn have captions. The upright phone office never scrolls: `fitPhone` in `office/room.js` scales it down with a transform to fit the screen's height (never up; CSS `zoom` and the phone's own text sizing are not used, since phone browsers handle them differently), and fits it again when the browser's bars come and go, the A to Z keys come in, or a longer message makes the form taller. On any touch screen no text can be selected and a quick second tap does not zoom (`touch-action: manipulation`), so a long press is only ever a dash [R15.4]. Safari on iPhone starts its selection and zoom from the touch itself, so the key and the A to Z keys also cancel `touchstart`, and a `selectstart` on a touch screen is cancelled. The form's ruled lines follow its line height, so the writing sits on them at any text size. On an upright phone (up to 600 px wide, `css/phone.css`) the office uses draft B of `.kiro/phone-mockup/upright.html` [R15.3]: the room stays on top with the window and the clock, the telegram form is pinned on the wall over the window, and the desk runs across the bottom with the tape, the sounder, the lamp, the galvanometer and the key under the thumb. While a message is received (and on the tutorial's typing sheet) the office gets the class `typing`, and the A to Z keys (`ui/touch-keys.js`, three typewriter rows, 32 by 44 px) take the key's place [R15.2]. They hand each letter to the page as a typed key, so receiving reads it the same way as a real keyboard. The story says "Tap for the next picture" and has a Skip button instead of Esc [R15.7]. The codebook hangs small on the wall beside the clock; a tap holds it up close, as a click does on a computer. The tutorial's sheets speak of the key and taps instead of Space, and of the dial on the desk instead of on the wall (`touchText` in `core/tutorial.js`), and the dial sheet goes on with a tap anywhere. A press is timed by its events' timestamps, so the first touch, which starts the sound, is not read as a dash. In the morning the room scrolls sideways on an upright screen; on a phone its hint says to swipe, the lock's help says to tap a wheel, and each close-up fits the screen below the Options button with smaller writing, so none of them scrolls. Other narrow screens, and phones held sideways, still use the one-column layout (landscape is not done yet).

## 15. Errors and edge cases

| Case | Behavior |
|---|---|
| Tab loses focus during a press | press is cancelled, no symbol is added, the game is held |
| Audio blocked or unsupported | game runs silent; captions on by default; one small notice |
| localStorage blocked | defaults in memory, no crash; the hand is learned fresh each visit |
| A saved hand is broken (NaN, out of range) | reset to a new player's hand |
| Two keys at once (Space and a letter) | Space is ignored while the game waits for a typed letter, and letters are ignored while it waits for Morse |
| Window resized or rotated | `fitRoom()` rescales; no state change |
| Page reload | run is dropped; settings, hand and best stats stay [R5.6b] |
| `AudioContext` suspended (iOS) | resumed on the next touch |
| A very long tick (laptop asleep) | the clock and idling cap one tick at 1 s, so no lives vanish at once |

## 16. Testing

**Unit tests** (`node --test`), new and changed:

- `hand.test.js`: a new hand has threshold 240 and letter gap 720; after 20 presses of 100 and 300 ms the threshold is 200; one stray 2 s press does not move it much; "forget" resets; letter gap is clamped to 450 and 1600.
- `day-clock.test.js`: starts at 22:00 only on the first input; 1x, 4x and 6x speeds; an empty desk gets the next message after 2 real seconds, never sooner, and never while one is in hand or waiting; arrivals go to the spike while busy; dawn when all done, at 06:00; `TIME_UP` at 06:00 with a message left, never later; held stops it.
- `office.test.js` and `clock.props.test.js` (the wall clock, `windOn`): the hands show the game clock's time on every tick and never turn back while it runs on, past the hour and past midnight; a new day goes back the short way [R9.7].
- `day-clock.test.js` and `hear-first.test.js` (idling, in `core/idle.js`): first life after 6 s, then every 17 s; input resets; off in Day Shift, while held and before the first input; a long tick is capped; late drain every 20 s past 04:00 and every 10 s past 05:00, only while work is left.
- `messages.test.js`: adds the Vane telegram as Day 1's 5th in Night Shift, threads in order, arrival times in order from 22:00 to 04:00.
- `faults.test.js`: which effects are on for each lives count; each omen at most once a day; the last warning only at 1.
- `faults.test.js` (dread too): start points per day; Day 3 full from 22:00; nothing fires while a key is down; the dread never knocks.
- `horror.test.js` (the knocking) [R6.1]: a smaller share than thunder or the owl, none while the last knock is too recent; a simulated half hour of Day 3 at full intensity has knocks, and none within 90 s of another.
- `order.test.js` (the typing) [R18.4a]: the question is sent by its last right letter and by nothing else; a wrong letter costs one life and is struck through; time alone never sends, answers or marks anything (`order.props.test.js`); after a game over in the order, "Restart this day" restarts Day 3 from its first message, and "Ask again" lands at the list with the words found and the lives of the sign.
- `audio.test.js` (the door knock) [design 9]: no wood mode in the boom range, each ringing out in a few hundredths of a second, the blows a firm knock-knock apart.
- `story.test.js`: six slides, each with at least one line; Esc ends; skip rules for Judge mode.
- `settings.test.js`: new key; a broken hand resets.
- `morning.test.js` [R20]: each morning's riddle solves only with its answer (1411; ROOMS PIANIST from the tape, spaces and case ignored, and not ROOMS or PIANIST alone, which get their own nudge); the tape's last answer decodes to ROOMS PIANIST and its marks keep the code's timing; Morning 2's note, its things in the order he left them (the broken tenth pole after the ninth), no two areas overlapping, every close-up drawn (the 12 slots, the codebook, the letters in once solved), the marsh drawing every thing it lifts and its poles smaller back towards the station; the turf, ruts, clutter, bog cotton and crows (no mile post but the ninth's); the torn tape: no reading it until its three pieces are found (a try before is `missing` and not counted), each piece taken only from its thing once looked at, the pieces making up the last answer letter for letter, a scrap for each in the scene, a scrap on its find's card until taken, a gap with no slot for each letter still out there; the cutscene's tape holding WHO and then the same three pieces, the wet one last; the whole ninth pole covered by areas, and its `listen`; the turf in 12 paths at most, none of it in the dyke or at the ninth pole's foot, the same every time; his prints stopping at the boots and none in the water, no birds on the last span, the tenth pole broken above and whole in the water, the poles back towards the station all staying (none fade); the boots without water under them in the scene; the Judge "Morning 2" jump and solve onto Day 3; the advert's "A musical ear an advantage."; the clue chain holds (the log says a date he never forgets and holds the clock key, the letter whose and the photograph, the photograph 14. XI., the calendar only "Nov."), and her name is nowhere in the room; the clock stays locked until the key is turned in it (`MORNING_UNLOCK`), the key only from an opened logbook; the locked clock draws its case door, keyhole and key; the key lies on the page until taken; the phonograph's areas cover its horn, cabinet and table; the calendar's crosses get wilder day by day (the late ones lean and drift far more than the early ones), the same every time; the likely wrong guesses get their own nudge; looking at a thing marks it; no morning has a skip button, the lock's card has "Back to the room", and an opened clock offers no "Turn the key" (`morningCloseUp`); 1901 gets a plain thought; `MORNING_DONE` leads to the next `dayIntro`; no morning in Day Shift or with the story skipped, and in Judge mode playing on from Night 1 goes into Morning 1; "End game" from a morning; the Judge jump and solve; the cutscene's slides and every close-up draw.
- `vane-notes.test.js` [R20.9, R20.12, R20.15]: the notes only from Day 2 in Night Shift and never by day; the five lines in order (the first three rules, the hedged line about feeling fourth, the terms with "It cannot lie." fifth) and the last line; his ink at 4.5:1 on the page; the letter only in Night Shift, "Dearest Ada," its only words, in the operator's ink at 4.5:1; the log's eight entries in order, with the tests behind the rules (14 Oct ten more calls, 25 Oct the blotter, 26 Oct, later, NOT KNOWN).
- `props/morning.props.test.js` [R20]: the morning comes only in Night Shift with the story on, in Judge mode too; the lock opens with 1411 and nothing else; the tape's word riddle opens with ROOMS PIANIST, in any case and spacing, and nothing else; in any order of looks, takes and unlocks, the clock is locked exactly until the key is turned in it, the key can be turned only once taken, and taken only after the logbook is opened; any run of morning events leaves only through the cutscene, onto Night 2, with no clock or lives, and a restart never brings it back.
- `game.test.js` (story flow) [R20]: in Night Shift, `NEXT_DAY` after Day 1 and Day 2 goes to `morning`, and after Day 3 to `epilogue`; never in Day Shift; "Restart this day" does not go back to the morning.
- `messages.test.js` (story) [R20.4, R20.5]: for 1000 seeds, Night Shift Day 2 has a VN message, Mrs Vane's and the echo of Day 1's last telegram, Day 3 has Mrs Vane's, the doctor's "MOTHER WILL FEEL BETTER AT HOME" (FEEL, HOME, to send), "WHO DO YOU WRITE TO", the order, "ARRIVE TOMORROW STOP ALL MY LOVE" (TOMORROW, LOVE, to send) and "I AM STILL HERE" in the operator's hand, always in that order, six in all; the four words are in the doctor's and the sweetheart's forms and in no other form of the day; Day 1, Day 2 and Day Shift still have five; Day Shift has none of them; the strange counts still hold; no telegram carries ADA.
- `order.test.js` [R18]: the sign comes only when the order and every other message are done, and once; the pile holds one form per finished message, is empty on a new day, and takes clicks only after the sign; `keyWordsIn` finds exactly TOMORROW, HOME, FEEL and LOVE in the five forms, whole words only (not HOMER, not FEELING); clicking a key word collects it once, any other word collects nothing; the list shows only when all four are found, holds four rows with the right questions, in the seeded order and the same order each time; "No" returns to the list with nothing marked, "Yes" starts the typing with that question; the answers row by row (NOT KNOWN, THE LINE, ANGRY STOP CURIOUS, then "I TAKE YOU WITH ME STOP YOU ARE MINE NOW"), none after LOVE; LOVE gives back Vane's goodnight, Mrs Vane's question and `s3-love`, each with its signature struck; kept sets the lives to full (`ORDER_RELIEF`) and hands in Vane's last telegram, which ignores wrong letters and is not in the stats, and then the dawn; any other word ends in `orderLost`, and "Ask again" returns to the list with all four found, nothing marked and the lives of the sign; at most once a run, Day 3 only, never by day; switching to Day Shift drops the order; a restarted day or a Judge jump never hears a telegram twice; with "Reduce flashing" the words have no wave; no thought, light or sound change comes from time alone after the sign (the old 20 s and 90 s thoughts are gone).
- `epilogue.test.js` [R20.11, R8.3]: after Day 3 in Night Shift `NEXT_DAY` counts the run and goes to `epilogue`, and `STORY_DONE` to `closing`; never in Day Shift (Judge mode plays it, as normal play does); the Judge jump plays it in Night Shift from any mode, and "End game" leaves it; its three slides (station, marsh, printed) and the letter's lines as below, with the nocturne under each; the station drawn at dawn; mile nine mended (the standing poles, the birds on the last span and the next, the marker, none of Vane's things, while Morning 2's marsh keeps all of them, every number drawn, the same every time); the waltz in print the same every time; the player draws each slide its own way, with no id used twice; the nocturne goes on to its own last three bars (Bb, Ebm, the last chord) after the bars already booked, slows into its last chord, says truly when that chord comes, plays nothing after it, and is left alone when already in its close.
- `screens.test.js` (the cards): the day intros, the day card with "Day N" and its date in every mode (real 1903 weekdays, the same days as the start card's roster, the mornings' date cards and the wall calendar; in Night Shift the wall shows Mr Vane's October sheet, the same as Morning 1's) [R9.8], the notices' buttons and rows.
- `setup.test.js` (the build): every page bundles with no top-level name declared twice; no `http://` or `https://` link to another site [R11.2]. (That the fonts are inlined is checked by eye in the shots, not by a test.)
- The old 299/300 ms and 699/700 ms edge tests are replaced by edges at the hand's threshold and letter gap.

**Property-based tests** (`fast-check`), changed and new:

| Property (for any random input) | Covers |
|---|---|
| For any hand, a press below its threshold is a dot and at or above it is a dash | R3.3 |
| For any 1 to 3 presses and expected letter, each press is read as typed, or as the wanted symbol when within 10% of the line | R3.3c |
| For any letter and step, the wanted symbol is the letter's next one, the line moves at most 10%, and the meter is past its mark exactly when the press is a dash, and never shrinks | R3.3c |
| For any steady hand (dot d from 60 to 300 ms, dash at 2.5 to 4 times d, with 10% jitter), after 20 presses the threshold lies between d and the dash | R3.3 |
| For any list of presses, the dash is always at least 1.8 times the dot, and neither is NaN | R3.3 |
| The letter gap is always between 450 and 1600 ms | Glossary |
| For any list of tick lengths and inputs, the game clock never goes back, messages arrive in order, and the day never ends with a message left | R9.7 |
| For any idle run in Night Shift, lives lost = 0 before 6 s, then 1 + floor((t - 6) / 17) | R9.7f |
| For any run, no late life is lost before 04:00 or once all 5 are done | R9.7h |
| For any run of lives lost and refilled, each omen plays at most once a day and the last warning only on reaching 1 | R6.4a, R6.4b |
| For any order of clicks on the words of the six forms, the list shows exactly when the four key words are all found, and never otherwise | R18.4 |
| For any pick, the question typed is the question picked, and the ending is the loss for every word but LOVE | R18.5, R18.7 |
| For any number of tries in Judge mode, "Ask again" returns to the same list, with the same order and nothing marked | R18.7 |
| The pressure stays between 0 and 1 and never falls; the room's darkness rises in steps and stays under 85 % | design 19, R18.3 |
| It gives back two loves, or three when one passed the player's hands, each slower and cut sooner | R18.6 |
| For any keys, letters and pauses, the order stays open until a question is typed to its last letter | R18.3, R18.4a |
| All earlier properties, with the 300 ms rule replaced by the hand's threshold | as before |

**Screenshots** (`tools/shots.mjs`): headless Chrome with `--mute-audio`, `--no-sandbox` and a fresh `--user-data-dir`. It freezes every animation at a set moment (`document.getAnimations()` paused at a set time) and shoots: the start card, each story slide, the office at Day 1 start, late at night (`?dread=0.9`), the last warning, the game over notice, the dawn, the dawn notice, the one-column layout at 360 px, and the office by day (with the bird mid-flight, and at 360 px). For Morning 1 (shots 21 to 38, `?morning=1`): the date card, the room, each close-up, the lock, the open drawer, a thing lit up (29, 36, 44: the whole phonograph), the clock opened (33), the clock locked (42), the log after the key is taken (43), the locked clock with the key in hand (46), the key turning (45) and the door swung open (47), the four handbook pages (34, 35, 37, 38), the room at 360 px and both cutscene slides. For Morning 2 (shots 50 to 65, `?morning=2`): the date card, the note over the office, the marsh, each close-up (53 to 57), the tape half copied, the "ROOMS" nudge, the tape solved, the watch lit up, the marsh and the tape card at 360 px, both cutscene slides, the heron lifting off (67), the marsh on a wide screen (68), the broken pole's close-up (69), the torn tape with one piece found (70), the page by the boots with the wet scrap (71) and an ear to the pole (72). The shots that copy the tape find its pieces first. The marsh's shots `pause` its one-off animations, so the heron is caught where it is. For the rest of the story [R20]: Day 2 with Vane's notes on the wall, a VN form, a form in the operator's hand, the open order at its height and its failed answer, each morning's office and close-ups (the open drawer, the test set's tape at mile nine), each cutscene slide and each epilogue slide. The story's inks (73, 74): Day 3's order half written down in Vane's ink, and "I AM STILL HERE" in the operator's. What the story leaves in the office (75 to 78): Vane's notes on the wall on Day 2, held up close, and at 360 px, and the letter to Ada on the desk on Day 1. The log's close-up at 360 px (79), with 23 at 1440 px. The order (80 to 85, through the Judge's `JUDGE_ORDER`): open at its height, an answer (STATION 7) on the card, the Ada answer with its thought, the three loves given back with their signatures struck, Vane's last telegram with the pipe smoke and its thought, and the open order at 360 px. The epilogue (86 to 89, `?epilogue`): each slide with its letter written, and the last at 360 px. The day card with its date (90, 91: Night Shift Day 2, and Day Shift Day 3 at 360 px, through "Restart this day"). The order's question written but not sent, its Send button live (92), and the thought line in the middle of the room at 1100 px, 1920 px and 360 px (93 to 95). Shots are taken before and after each visual task.

**Manual checklist** as before, plus: the story with sound, the dawn with sound, "Reduce flashing" through the snap and the last warning, a slow day that runs out at 06:00.

## 17. Build, publish, repository [R14]

- `node build.mjs` writes `dist/index.html`: inline CSS, JS and fonts (base64 woff2), no network calls. The tab icon is an SVG data URI in `index.html`, so it needs no file either. The build fails on any link to another site [R11.2].
- The font licences (SIL Open Font License for IM Fell English SC and Caveat, Apache 2.0 for Special Elite) are kept in `fonts/` and named in the README.
- Publish `dist/` to a static host (GitHub Pages) [R14.1].
- The game is called "Night Shift" in the page title, the start card, the README, the Judge welcome card and the storage key.

## 18. Order of work and cuts

Build in this order, each step ending with something playable:

1. Fonts, CSS, `drawings.js`, `scenery.js`, `room.js`: the empty office behind the game (Night Shift only).
2. The hand: `hand.js` replaces the 300 / 700 ms rules.
3. Forms, spike, tape, codebook, galvanometer: the desk works in the office.
4. Game clock, arrivals, idling, wall clock, window sky.
5. Office sound and the phonograph waltz.
6. Faults, omens, last warning, dread.
7. Game over sequence and dawn, company notices.
8. Start card and "Line Held".
9. The story.
10. Messages for 1903; thoughts checked; the name.
11. Judge additions, accessibility pass, screenshots.

If late, cut in this order:

1. Story slides 1 to 5 (keep slide 6, the office, as a short opening) [R17].
1a. The story across the nights [R20], in this order: the mile nine slide (the letter tells it over the letter slide); the looking around in the mornings (each morning is only its cutscene); the epilogue's slides (the end of the letter is written on the closing notice). Never cut the story's telegrams, Vane's notes or the order (R18): they carry the story at little cost. The morning light (T53) was cut on 02.12.2026: the mornings stay at night.
2. Dread's second hum, record wobble and phantom clicks [R6.7]; the light's stutter stays.
3. Horror one-shot sounds (owl, knocking, thunder) [R6.1].
4. Day Shift music [R7.3].
5. Phone support [R15].

Never cut: Morse sending, receiving, lives, the hand, the game clock, the office, the game over, the dawn, Judge mode (R13), and the story thoughts (R12).

## 19. The order on Day 3 [R18]

The order is the end of the story (design 21). `director/order.js` (pure) runs a small state machine. The player does not ask what they like: they collect four words from the day's forms, pick one of four questions, type it, and watch what the thing writes.

```
idle -> given (the order message is done) -> sign (every message of the day done, 3 s later)
sign -> pile (the player opens the pile) -> list (all four words collected) -> confirm (a row clicked)
confirm -> list (No) | typing (Yes)
typing -> answered (the last letter right: input locked, the zoom)
answered -> kept (the question was LOVE: it fails, stops dead) -> last (Vane's telegram to send) -> idle; the clock runs on to the dawn
answered -> lost (any other question: its answer, then "I TAKE YOU WITH ME STOP YOU ARE MINE NOW") -> notice -> restart Day 3 | start | list (Ask again, Judge mode only)
```

- **The words and questions** (`ORDER_WORDS` in `core/message-pool.js`, one place for all four):

  | Word | Question | Answer | Where the word is | Its hint for the player |
  |---|---|---|---|---|
  | TOMORROW | WHAT COMES TOMORROW | NOT KNOWN | `s3-love`, "ARRIVE TOMORROW STOP ALL MY LOVE" | Vane's log, 26 Oct, later (Morning 1) |
  | HOME | WHERE IS YOUR HOME | THE LINE | `s3-home`, "MOTHER WILL FEEL BETTER AT HOME" | the page by the boots, 17 Oct (Morning 2) |
  | FEEL | WHAT DO YOU FEEL | ANGRY STOP CURIOUS | `s3-home` | Vane's notes, the rule that it feels something (from Day 2) |
  | LOVE | WHO IS YOUR LOVED ONE | none: it fails (below) | `s3-love` | none: the player works it out |

  `keyWordsIn(messages)` finds the four in the day's six forms (whole words only, any case) and nowhere else; a test checks it for 1000 seeds, and that no other form of Day 3 holds one. The answers are made only of words that were on the line, and are true as far as it knows (design 21).
- `buildDay` gives Day 3 in Night Shift its six fixed messages (design 6, step 4a), among them the order: `{ from: "VN", hand: "vane", text: "ASK IT WHAT IT CANNOT ANSWER", kind: "receive", strange: true, order: true }`: the thing's own terms. Nothing about the other four is marked.
- **The pile** (`office/pile.js`) [R18.1a]: in Night Shift, every day, `messageDone` hangs the form's copy on a nail in the wall to the right of Vane's notes (`PILE_ADD { id }`, mounted in `.codebook-spot`), swung a little about the nail, at most six, drawn in the office's own SVG with a fixed seed so it looks the same every time. The nail shows from the first night. It hangs near the middle of the room, out of the corners that go dark at few lives (R6.4); in the one-column layout it hangs under the notes. It is emptied by `DAY_STARTED`. Before the sign it has no lift, no glow and no click. Once the sign's demand, ASK NOW, has been tapped out after `ORDER_SIGN` (the scene's `onSignRead()`), it catches the light and takes clicks, and Tab and Enter: a warm halo breathing on the wall behind it, the paper brighter, a glowing edge, over 2.6 s (with "Reduce flashing" or reduced motion, steady); and the operator thinks `ORDER_THOUGHTS.forms` [R18.3].
- **The laid-out forms** (`office/pile.js`, `pileSheet`) [R18.4]: a click on the pile opens a card over the desk with the six forms of the day, as written (a received form as the player wrote it down, a sent one as sent), large and readable, with a button "Put them back" and Esc. On an upright phone (`isPhoneUpright`, R15.3) the order's card covers the wall: the scene calls `onSignRead()` once ASK NOW has been tapped out, and `main.js` sends `ORDER_PILE_OPEN` `PHONE_FORMS_MS` (4 s, time to read the thought) later, if the sign is still up; the forms and the list are then mounted with `closable: false` (no "Put them back", no Esc). The forms' words are each a button (`<button class="pw">`), so the page reads and works by mouse, tap and keyboard. The four key words carry `data-key`; their glow is a slow wave: each letter's brightness and 1 px lift follow one phase, 90 ms apart, over 3.2 s, which with "Reduce flashing" or reduced motion is a steady underline. Nothing about the glow tells the four apart, and no other word glows. A click on a key word adds it to `s.order.found` (the set, in the order found) and marks it with a pencil circle; a click on any other word gives it a faint underline that fades in 1.2 s, and does nothing else (`ORDER_WORD { word }`). When `found` holds all four, `ORDER_LIST` shows the list.
- **The list** (`office/order-list.js`) [R18.4b]: a card in the style of a printed company form: two columns, word on the left and the question on the right, four rows. Their order is `listOrder(seed)`, a permutation drawn from the run's seed (so a test can fix it), and the same on every return to the list. A row is a button. A click shows the confirm card: "Ask it:" and the question in typewriter type, under it the line "This might be the last question you ever ask." (the same on every row, so no clue), with "Yes" and "No" (`ORDER_PICK { word }`, `ORDER_CONFIRM`, `ORDER_BACK`). The list holds no mark of a row asked before.
- **The typing** [R18.4a]: `ORDER_CONFIRM` makes the question the message in hand: `{ kind: "send", text, extra: true, order: true, hand: "operator", to: "Station 7", from: "Night Operator" }`. It goes through the usual send path (`core/game.js`: expected letters, the hand's threshold, a wrong letter struck through and one life, R3, R5), and as an `extra` message it is not one of the 5, not in the stats, and not in the combo count for refilling lives. The order card (`office/order-card.js`) takes the form's place: the order in VN's ink at the top, below it the question's form in the player's own ink. The sounder's advertisement stops tapping while a key is down (`sounderHush`), and starts again a second after the last press. Space does not part words (the question is typed to the expected letter, as any message). The game clock, idling and the late drain are held. No Enter and no Send button: the last right letter sends it (`ORDER_ASKED { word, question }`).
  If the lives run out, `gameOver` plays as ever, and "Restart this day" restarts Day 3 from its first message (R5.6a). In Judge mode only the card also has "Ask again" (`ORDER_RETRY`): it restores the sign state from `s.order.atSign` (`found`, the list's seed, the lives the player had when the sign came), and returns to the list.
- **The pressure** (`pressure(t)` in `director/order.js`, pure: 0 to 1, rising over the first minute and then holding; `answered` no longer enters it). It drives the same things as before, with no clock to beat and no thought or hint tied to time (R20.2a):
  - a heartbeat (two low thumps) on the effects bus, from 50 beats a minute to 115;
  - the sounder taps the advert in the player's hand once, louder and faster with the pressure, and then falls quiet, the advert staying written on the card;
  - the waltz from `scores.js` comes back through the phonograph voice, at 0.8 speed, a quarter tone flat and warping more with the pressure, quietly under the sounder;
  - the light layer dims the room in steps towards 85 % dark, around the key, the codebook, Vane's notes, the pile and the letter to Ada, and the lamp stutters; the pools of light follow the room when it is resized or scrolled, and the dark from the corners at few lives (R6.4) keeps the same pools, so the pile in the corner still shows at one life;
  - the figure (as at the game over) shows at the window from the sign and steps nearer the glass with the pressure's steps, up to pressing against it; it comes in only in the lost ending.
  While the card for the forms or the list is open, the whole mix passes through a low-pass at 600 Hz and sits 9 dB down (`engine.muffle` in `audio/engine.js`: a biquad filter before the master gain); it goes back at once when the card closes. "Reduce flashing": no stutter, the dimming eased in over 4 s a step, no wave on the words.
  The three old thoughts (20 s, 90 s, every minute after) and the light on "Dearest Ada," are removed.
- **The zoom** [R18.5]: at `ORDER_ASKED` all input is dropped (`s.order.locked`); the room's scale, from the whole office, eases over 2.4 s to the order card filling about 80 % of the screen, the rest going dark (`order-scene.js`, `zoomTo(card)`, a CSS transform on the room wrapper, ease-in-out). With reduced motion: a cut, with a 0.4 s fade. The thing then answers on the card, in the player's hand, letter by letter as the sounder taps, quickly: its answer from `ORDER_WORDS`. For HOME, FEEL and TOMORROW, the answer is followed by 2 s of silence (the sounder stops, the heartbeat stops) and then `I TAKE YOU WITH ME STOP YOU ARE MINE NOW` (one telegram: STOP between the sentences, none after the last), tapped slowly and heavily, the same hand, the second sentence after a further 1.5 s. No operator thought is shown while zoomed.
- **Kept (LOVE)**: no answer. The sounder tries, in turn, Vane's "GOODNIGHT DEAREST STOP E", Mrs Vane's "IS HE WITH YOU" and the telegram of love the player sent that night, `s3-love`, "ARRIVE TOMORROW STOP ALL MY LOVE" (`LOVE_IDS`: the first two, `s3-love`; the other love telegrams of the pool are not used here), each slower and breaking off sooner (speeds 0.9, 0.7 and 0.55, tapped 1.5 times faster on the sounder, and like everything the thing keys in the order twice as fast again (`ORDER_TAP_SPEED`), so it all takes about a quarter of a minute; cut at 75 %, 55 % and 40 % of its letters), then stops dead mid-letter. Each attempt is written on the card's answer line as it is tapped, in its sender's ink (`hand: "vane"` for Vane's goodnight, the ordinary form ink for the others), and when it breaks off its signature is struck through. When it stops dead the sounder, the warped waltz and the figure stop at once, the heartbeat slows and stops, the zoom eases back out over 2.4 s and the light comes back, with the thought "Every one of them was someone else's. It has no one, and it does not even know it." [R18.6] 4.5 s later the scene calls `onRelief()`: `ORDER_RELIEF` sets the lives to full (`LIVES_SET`, which eases the faults: no dark corners, drone or warp), and main.js sets `relieved`, which takes the crack out of the glass, holds the night's dread at its starting calm (wind, hum, no flickers or phantom clicks) and the tension at 0 until the next day; the thought `ORDER_THOUGHTS.free`, "It cannot answer. It is over. For the first time in three nights, I can breathe.", comes 0.6 s later, and 5.5 s after it `ORDER_STOPPED`. Vane's last telegram arrives with the counter bell: `{ to: "Mrs M. Vane", from: "E. Vane", hand: "vane", text: "DO NOT WAIT STOP EVER YOURS", kind: "send", extra: true }`. Vane has no hand left, so the operator sends it for him. As the form lands, a thin curl of pipe smoke (`.pipe-smoke`) rises off it and drifts up past the lamp over 6 s, with the thought "The bell, and no one at the counter. Only Mr Vane’s pipe smoke, and his goodbye to his wife. I will send it for him."; with reduced motion, a faint haze fades in and out over the form. An `extra` message is not one of the 5, is not counted in the stats, and a wrong letter on it is simply not taken (`LETTER_IGNORED`: no mark, no fault, no life). Then the clock runs on, `DAWN` comes, and the epilogue.
- **Lost** [R18.7]: after `YOU ARE MINE NOW`, the sounder races (speed 1.6) for 2 s, the lamp goes out, the figure is at the window and then in the room (the game over's figure, `figureIn`), the black comes over, and the `orderLost` screen shows a company notice (the same printed card as `dayStats`): a telegram from "Head Office" to "Night Operator, Station 7": "WHY HAVE YOU NOT REPORTED", with two buttons: "Restart this day" (`RESTART_DAY`: Day 3 from its first message) and "Back to the start" (`MAIN_MENU`), and in Judge mode only "Ask again" (`ORDER_RETRY`). `ORDER_RETRY` puts the game in the `list` state: `found` full, the same list order, the sign's pressure and light as they were, the zoom undone, and the figure back at the glass. A try is never marked (`s.order.tries` counts them for the tests and the Judge panel only). The run is not counted: no stats, no best stats, no epilogue.
- Events: `PILE_ADD`, `ORDER_GIVEN`, `ORDER_SIGN { advert, thought }`, `ORDER_TICK { openMs, pressure }`, `ORDER_WORD { word, key }`, `ORDER_LIST`, `ORDER_PICK { word }`, `ORDER_CONFIRM`, `ORDER_BACK`, `ORDER_LETTER`, `ORDER_ASKED { word, question }`, `ORDER_ANSWER { word, text }`, `ORDER_KEPT { attempts, thought }`, `ORDER_LOST`, `ORDER_RETRY`, `ORDER_LAST { message }`, `ORDER_DONE`. In the `order` screen `game.js` takes the pile and list events, `LETTER` and `INPUT` (only while typing), and `ORDER_STOPPED` (the scene has played the failed answer to its end).
- `director/order-scene.js` plays it all in the office. It only listens, and main.js hands it what it needs (the light, the record, the letter, a way to tap a letter on the sounder, the zoom's wrapper). `office/order-card.js` draws the card. The old `answerFor` table, `isAboutLove`, `inQuestion`, `ORDER_SPACE`, `ORDER_CLEAR`, `ORDER_SEND`, `SEND_HINT_MS`, the ADA rule (`ADA_NOT`), the hint timers and the Send button are removed.
- The old random orders and their signs (knocks at the door, the blue flame, the clock striking thirteen, the wires falling silent) stay dropped.
- Judge [R18.9]: the chapter puts the six forms, `s3-wife` to `s3-still`, on the pile, jumps to the sign, and holds the last life; "Send it for me" types the question the judge picked at twice the speed. A judge can reach both endings by picking.

## 20. The Day Shift story [R19]

The show itself is the one from R17 (`story/intro.js`): the same slide player, letter writer, fades, Space and Esc. What changes is the data and the pictures.

- `story/intro.js` gets a second set of six slides beside `STORY_SLIDES`, `DAY_STORY_SLIDES`, with the same scenes in the same order and their own lines and sounds. `playStory(parent, sound, { day: true })` picks it. The game passes `day` when the run is Day Shift.
- Each slide drawing in `story/slides/*.js` takes `{ day }`. The layouts stay. By day, `story/slides/day.js` turns the drawing's colours into daylight ones (`inDaylight`, with a colour map per slide for the parts that need their own colour), the night's details carry `night-only` and are not drawn (`.slide.by-day .night-only`), and the day's own details are laid into `<!--day:name-->` marks in the drawing (`withDayParts`). The projector's flicker is the night's: by day the picture holds steady. Each slide adds its own happy details:

| Slide | By night | By day |
|---|---|---|
| hall | shut for the season, rain, the bill flapping | sunshine from the top right, "SOLD OUT" pasted across the bill, glare in the windows, a carriage at the kerb |
| room | a bare room, the last coins counted | fine rooms, a gilt mirror, velvet curtains, a spa town in the window, a heap of sovereigns and bundles of notes on the table |
| advert | "WANTED, a NIGHT OPERATOR", circled | the same page in the sun, "WANTED, a DAY OPERATOR", circled; only happy news (an engagement, the Excelsior Rooms sold out, a regatta, a flower show, a birth) |
| train | the dark marsh, rain on the glass | the marsh in sunshine, wild flowers going by, no trees, no pools |
| station | alone in the rain, a lamp lit, crows | a clear morning, a whitewashed house sitting in the grass, swallows on the wires, wild flowers, no lamp, no reeds or water |
| office | the coat on the hook, the record on the phonograph | the sun through the window, the lamp unlit, a fresh calendar, a crate of his records by the phonograph, the chair set at the desk facing it |

- Sounds: the day slides use birdsong, the street, the train and paper; no rain and no crows. Under the show the nocturne plays in Eb major (`DAY_NOCTURNE` in `audio/scores.js`): the same tune with its Gb, Cb and Db raised, a little quicker (0.95 s a beat), with long-short rhythms in the middle of each phrase. On the last slide the needle goes down on his own record: the phonograph plays the Day Shift waltz (`DAY_RECORD` in `audio/phonograph.js`) instead of the night's waltz.
- The card before the story says "Before your first day" in Day Shift.
- The letter's lines:

| Slide | Lines |
|---|---|
| hall | Dearest Ada, / every night at the Excelsior Rooms has sold out again. |
| room | I have more money than I know what to do with, / and I confess I am a little bored. |
| advert | Then in Tuesday's paper I saw it. / A day operator wanted, and they will teach me the key. |
| train | The line runs out past the last town and across the marshes, / and the sun came with me all the way. |
| station | The station stands quite alone, with only the birds for company. |
| office | It is a dear little office, but very quiet. / So I brought some of my own records. / I set the needle down, Ada. / Now the work can begin. |

- The window (`drawWindow`) by day has wild flowers in the marsh (`.window-flowers`).
- The rainbow (`office/daylight.js`, `mountRainbow`): one foot of a bow, rising from the marsh on the right and fading into the sky to the left, drawn behind the clouds (`.window-rainbow`, `.day-only`), hidden by default. Like the bird, it comes now and then: every 2 to 5 minutes it fades in over 4 s, stays 20 s and fades out over 6 s (office.css). Not with reduced motion. It is never drawn on the story's slides.

## 21. The story across the three nights [R20]

### The story in short

Something in the wire at mile nine has no hand of its own. It learns an operator's hand until it can send as them, and then it has them. It can only give back what it has heard. Operators of 1903 really did know each other by their "fist", so the horror is about the job.

| Who | What |
|---|---|
| The operator | a pianist out of work, writing to their sister Ada, always by post, never by wire; they wrote the waltz and never published it |
| Mr E. Vane | the operator before; fought the thing for a month, stopped on 27 October; now only a hand on the line, signing "VN"; the player is never told whether a VN telegram is Vane pushing through or the thing using his hand, but he is still in there, which is why he can go free |
| Mrs M. (Maud) Vane | his wife, in the city; wires the station asking for him |
| The thing | never named or explained; the tall figure of the game over |

Vane and Maud danced to the waltz at the Excelsior Rooms. A man from a gramophone company recorded the pianist there one night in June 1899; the record was never sold, and Vane kept the one copy.

### The rules: a bargain with the devil

The thing is very strong, but like the devil of the old stories it is bound by rules, and the player beats it by keeping to them better than it does. The rules come from what it is: it is made of what it has heard on the line, so it keeps the operators' own code, as an echo cannot refuse to echo.

1. It must answer every call. It cannot keep silent.
2. It can only give back what it has heard. It cannot make anything.
3. It knows only what has come down the wire: what was sent and what was received, never what an operator thinks. (So it knows every word of love that was ever wired, Vane's goodnights to Maud among them, but nothing of the operator's sister Ada: they write to her by post.)
4. It keeps to its terms, to the letter. It cannot lie, but it can be wrong: it sends only what it holds to be true. A question it cannot answer is one it holds no true answer to.

So no clever question about the world beats it, and none makes the player a genius. A question with a known answer, it knows. A question no one can answer gets "NOT KNOWN": true, so it counts. A question about the operator's thoughts gets their last telegram back: it knows only the wire, so it takes what they sent for what they think, and is wrong without lying.

Vane found the rules one by one, by testing them (his logbook, Morning 1). On 26 October it offered him terms: a question it cannot answer, and he goes free; if not, it keeps his hand. He asked it about the world: the price of wheat at Kingsport, and it knew; what tomorrow brings, and it said "NOT KNOWN", which is the truth: no one knows. It has heard every answer ever sent down the wire, and Vane had no questions left. The terms hold for whoever sits at Station 7's key: the sign on Day 3 is the thing calling in the wager on the player, and the order is Vane telling them its terms.

The trick: ask it about itself. It can answer anything that was ever answered on the wire, because it gives back what it has heard. But nobody ever wired an answer to "who do you love" on its behalf: every love it has heard was someone else's, signed with someone else's name. It keeps to its terms to the letter, so it cannot pass one off as its own, and it cannot make one. Love is the one thing it does not understand: it sends Vane's goodnights on to Maud in his hand without knowing what they mean, and it asks the operator who they write to, because that was never wired and it has no one of its own. It does not know what love is, so it holds no answer true, not even "no one": to say "no one" it would have to know what it lacks. Asked who it loves, it tries the loves it has heard, falters on each and stops dead, and what it held goes free. The mood is love that lets go: Vane's last words to Maud are "DO NOT WAIT". The operator's own love, Ada, stays off the wire all along: they write to her by post. The waltz stays as the bait: it is how the thing found the pianist (below), not how they win. In the order the player picks one of four questions (design 19). Only the one about love is a question it cannot answer: it knows its home, it has answered about tomorrow, and it has feelings of a sort. Pick one of those, and it keeps its terms, and keeps the operator's hand, as it kept Vane's.

### The bait: how it sent for the pianist

It did not force anyone. It set bait, and the pianist came.

1. Vane played the waltz on the line, and the thing wanted the hand that made it.
2. Station 7 is a relay station, so every telegram on the line passes it. On 26 October the Rooms wired the pianist at their lodgings: "ROOMS CLOSE FOR WINTER STOP NO ENGAGEMENT TILL EASTER STOP REGRET". The thing learned who the pianist was, where they lived, and that they were out of work.
3. On 29 October at 03:12, two days after Vane stopped, it wired the advertisement in his hand to one newspaper only, the one the pianist reads, with a line meant for them: "A musical ear an advantage." The intro's letter answers it without knowing: "My fingers know rhythm, if nothing else."

The player learns it in layers, and each layer is a step of reasoning [R20.2a]: the terms, and that a question about the world fails (Morning 1); that it repeats love without understanding it (Morning 2, Day 3's goodnight); that it wants what it has not got (Day 3's question); then the four questions at the end, which the player reasons out with no help: three are ones it can answer (its home, the page by the boots; its feelings, Vane's notes; tomorrow, his log), and the fourth is the one it never had an answer to.

| Step | Where | What it shows |
|---|---|---|
| the terms | Morning 1: the log, Vane's notes | "A question it cannot answer, and I go free." He asked about the world, and it knew. "I have no questions left." |
| the rules, tested | Morning 1: the log | it answered every call he made (14 Oct); it took the last word he wired for what he wrote on his blotter (25 Oct); "NOT KNOWN. That is the truth. No one knows." (26 Oct, later: he sees it, he does not rule on it). "To the letter" is shown only at the end |
| love is kept off the wire | Morning 1: the coat ("He wrote to Mrs Vane rather than wire it, and then never posted it."), the letter after Morning 1 ("I will post this myself. Some things should not go down the wire."), the letter on the desk | what matters most is never sent down the line |
| it does not know what love is | Morning 2: the watch at mile nine ("It took his hand and left his watch behind. It never knew what the watch was for."), the letter at dawn ("I do not think it knows what a single one of them means.") | it can give love back, word for word, but not mean it |
| it says his goodnight again | Day 3: Mrs Vane, "HIS GOODNIGHT CAME TONIGHT STOP IS HE HOME STOP I FEEL HE IS NEAR" | an echo of love, with no one behind it |
| it has your hand | Day 2's echo, Day 3's form in your own ink, the sign: a thought at each | it sends as you, and its terms are now yours |
| it wants what it has not got | Day 3: "WHO DO YOU WRITE TO", and "It knows every telegram on this line, and still it has to ask. Has it ever had anyone?" | it cannot know what was never wired, and it has no one of its own |
| the decoys | Vane's log (tomorrow, "NOT KNOWN"), his notes (it feels something, "perhaps that is only my nerves"), the page by the boots ("I think this is its home") | three questions it can answer |
| the question | nothing: from the sign on there is no thought, light or hint (R20.2a); the love that it never had is the one left | ask it who it loves |

| Part | What the player learns | How |
|---|---|---|
| Day 1 | the office was left in a hurry; someone called Vane is missing | the intro (R17), the small-hours telegrams, `WHY HAVE YOU NOT REPORTED` |
| Morning 1 | Vane's last weeks; the thing's rules and the terms Vane lost: it answered every question he asked; Vane loved your waltz | the desk, the logbook, the drawer riddle, Vane's notes |
| Day 2 | the line is reaching for you; it gives back what it hears | VN's messages in his hand, Mrs Vane asking for him, the echo in your own hand |
| Morning 2 | Vane ran, and got as far as mile nine; you were sent for, and how; it took his hand and left his watch, not knowing what it was | his last note, the causeway at mile nine, the test set's tape, the letter |
| Day 3 | it is learning your hand; it still sends his goodnight; it wants to know who you write to; the wager is called; Vane's way out | forms in your own hand, Mrs Vane's wire, "WHO DO YOU WRITE TO", the letter on the desk, the order, the pile of forms, the four words |
| The order | the player picks it from four questions: it cannot say who it loves, and Vane is set free and Maud gets his last words; or it answers, and takes the operator's hand | R18 |
| Epilogue | the station at dawn, mile nine mended with a cross for Vane, the waltz in print, a copy for Ada | three slides |

### The mornings

`story/arc.js` holds the mornings as data, and `core/morning.js` (pure) plays one:

```js
MORNINGS = {
  1: { date: "Thursday, 5 November 1903", things: [ { id, label, area: { x, y, w, h } | [ { x, y, w, h }, ... ], closeUp: { kind, lines, gives?, needs?, locked?, unlock? } }, ... ],
       riddle: { kind: "lock", thing: "drawer", answer: "1411" }, wrong: [ ... ], wrongFor: { "2710": ..., "0111": ..., "1114": ... },
       cutscene: ["night", "logbook", "label"] },
  2: { date: "Friday, 6 November 1903", scene: "marsh", label, close: "Go back", hint, note: { kind: "note", lines, thought, action: "Follow him" }, things: [ ... ],
       riddle: { kind: "word", thing: "testset", answer: "ROOMSPIANIST" }, wrong: [ ... ], wrongFor: { "ROOMS": ..., "PIANIST": ..., "WALTZ": ... },
       cutscene: ["tape", "dawnLetter"] },
}
createMorning(data) -> { look(id), take(item), unlock(id), locked(id), answer(value) -> "solved" | "wrong" | "done", solve(), toCutscene(), state: { looked, items, unlocked, solved, cutscene, wrong } }
```

`core/game.js` keeps one in `s.morning = { n, rules }` and shows it as `state.morning`. Input events: `MORNING_LOOK { id }`, `MORNING_TAKE { item }` (taken only from a thing already looked at, and only once), `MORNING_UNLOCK { id }` (only with the item it needs in hand, and only once; holding the item does not unlock it), `MORNING_ANSWER { value }`, `MORNING_CUTSCENE` (after the riddle; unsolved only from `?morning=N&cutscene`) and `MORNING_DONE` (the cutscene ended, or Esc; ignored before the cutscene). Output events: `MORNING_STARTED`, `MORNING_LOOKED`, `MORNING_TAKEN { item }`, `MORNING_UNLOCKED { id }`, `MORNING_WRONG { tries }`, `MORNING_SOLVED`, `MORNING_CUTSCENE { skipped }`. A morning comes only once `MORNINGS[n]` exists: Morning 1 after Night 1, Morning 2 after Night 2, none after Night 3. The riddle's thing has `opened`: what its card shows once solved, with its own button (`action`): the drawer's notes ("Pin it up by the codebook", `kind: "notes"`), or the tape with its letters in ("Take the tape").

- `office/morning.js` shows the date card for 3.6 s (a click or a key brings the room sooner), then the room: story slide 6 (`officeScene`), whole on screen (`meet`, not `slice`), so the coat at the far right is never cut off. On a tall, narrow screen it keeps the screen's height and scrolls sideways, starting on the desk. The slide stays at night: the morning light (T53) was cut (design 18). Each thing is an SVG `<g role="button" tabindex="0">` laid over the picture at its `area` (one rectangle, or several for a thing of odd shape: the phonograph's horn, its neck, the cabinet and the table), with an `aria-label`, so Tab and Enter reach it [R10.1]. On hover or focus the thing's own picture (its `art`, wrapped in a `<g class="art">` so its transform stays) lifts by 3.5 % and catches the light (a warm drop shadow), and its `label` shows in the line at the foot of the screen; with reduced motion it only glows. Hover and keyboard focus are tracked apart, and focus lights a thing only as `:focus-visible`; opening a close-up puts every light out, and a close-up opened with the mouse gives focus back quietly when it is put away (one opened with the keyboard lights its thing again). There are no ticks. The drawer front is drawn on, with a brass plate and four wheels. The wall clock keeps the morning's time (`time`, from 07:10): the pendulum swings, the minute hand moves on each real minute.
- A close-up is a card in the middle of the screen, like the enlarged codebook. Esc or a click puts it back; Esc with no close-up open opens Options, as in play. Options listens first, so it steps aside (`escapeTaken`) while a close-up, a cutscene or the story is on screen. Tab stays inside an open card [R10.1]. A wrong try's thought shows above the card's dark layer.
- The lock: four brass number wheels (`role="spinbutton"`); Up and Down (or a click on a wheel's upper or lower half) turn them, Left and Right move between them, and a typed digit sets one and moves on. Enter or "Pull the drawer" tries it. A wrong try only gets a short thought (`wrongThought` in `core/morning.js`): the likely mistakes get their own nudge from `wrongFor` (2710 "Not the day Mr Vane stopped. The day he never forgets.", 0111 "That is only when Mr Vane wound the clock.", 1114 "Month first? Mr Vane puts the day first everywhere else."), anything else (the photograph's year, 1901, too) one of `wrong` in turn ("No. The drawer will not budge.", "Not that. A day Mr Vane could never forget, he wrote.", "Still shut. It must be written down somewhere in this room.").
- Something to take (`gives`: the item, its button, its picture's label and a thought): it lies on the close-up (the clock key, drawn at the foot of the log page) with a button ("Take the key") beside "Back to the room". Taken, it goes from the page and the thought on taking it joins the card's own. A thing that `needs` an item shows its `locked` close-up until it is unlocked (the clock: the clock alone with its case door drawn as its own part, a keyhole on the door's right stile, no card, no second look). With the item in hand, its thought is `withKey` and a button uses it (`unlock.action`, "Turn the key"); a click on the keyhole does the same. Then (`UNLOCK_MS`, 1.9 s, css/morning.css; till then "Back to the room" is disabled and `closeCard` ignores Esc and a click outside) the key slides into the keyhole and turns a quarter with a stiff click, the door swings out on its left hinge with a creak (`keyTurn` in `story/ambience.js`), and the card shows the open close-up, with `unlock.thought` at the top ("It turns stiffly, as if no one has turned it in weeks."). "Turn the key" is gone as soon as it is turned, and the keyhole takes no more clicks; "Back to the room" stays. Opened, the card never offers "Turn the key" again (`morningCloseUp` in `office/morning.js`, the pure choice of the card a thing shows); with reduced motion the key is shown turned and the card changes after 0.4 s [R20.9].
- A close-up may have a second look (`behind`): a button on its card (its `look`, "Look behind the card") that shows another close-up of the same thing, put back like any other with "Back to the room". Solved, the riddle's card shows `opened`; its button ("Pin it up by the codebook", "Take the tape"), or Esc, goes on to the cutscene.
- Nothing skips the riddle: there is no "Go back to bed" [R20.8]. Every card has a button that puts it away: its own `action` (Morning 1: "Close the log", "Fold it away", "Put the record down", and "Put it back" on the photograph), else the morning's `close` (Morning 2: "Go back"), else "Back to the room". The lock's card has "Back to the room" beside "Pull the drawer".
- The cutscene runs through the story's slide player with a given slide list (`playStory(parent, sound, { slides, breakOff: false })`), so fades, Space and Esc are the same [R20.8]. Without the break-off its last slide lingers, then fades; there is no "CQ CQ" and no clock striking. Played unsolved (only with `?morning=1&cutscene`), the logbook slide shows the drawer still shut, its wheels at 0 0 0 0 (`logbookShut`). Disposing of the story's sound stops the drips and the ticking. A new morning (a Judge jump) first clears any morning, cutscene and timer on screen; leaving the morning screen clears `s.morning`; in a morning the Judge lives and game over buttons do nothing.

**Morning 1, Vane's desk** (things and close-ups, words to be tuned):

| Thing | Close-up |
|---|---|
| logbook | an open ledger on the desk in slide 6 (cover, page block, pages rising into the spine, a ribbon; steady writing on the left page, crooked on the right). The close-up's writing comes apart entry by entry (`chaos: true`, `shakyLines` in `office/morning.js`, all from a fixed seed): each line tilts more; its words and single letters lift, twist and change size (at most 2.5 px and 9 degrees a letter); an SVG filter (`INK_FILTERS`: noise that displaces the glyph outlines, and at the worst levels a little ink bleed) makes the strokes ragged; ink spots land round the later entries; a word is struck out and begun again (`~~word~~` in the data: "Asked it the price of ~~corn~~ wheat", "Locked my ~~no~~ notes away"); the last entry ends in a blot. It stays readable, and screen readers get the plain text without the struck words. Entries: "14 Oct. Mile nine answered my call. There is no station at mile nine. I called it ten times more, to be sure. It answered every one." (rule 1) / "20 Oct. It sends back what I send. Late, and in my own hand." (rule 2) / "22 Oct. Head Office asks why I wired them at three in the morning. I was asleep." (the threat: it already sends as him) / "24 Oct. Played our waltz to keep my nerve. The sounder tapped along in three-four time." (it has heard the waltz) / "25 Oct. Wrote a word on my blotter and asked it what I had written. It sent back the last word I wired. It knows only the wire." (rule 3; the log's card is wider than the others, 46rem, so all eight entries fit at 1440 px, and they fit at 360 px with the phone's smaller writing) / "26 Oct. It offered terms. A question it cannot answer, and I go free. If not, it keeps my hand." / "26 Oct, later. Asked it the price of wheat. It knew. Asked it what tomorrow brings. NOT KNOWN, it said. That is the truth. No one knows." (after the terms, his questions about the world; it cannot lie) / "27 Oct. It has heard every answer. I have no questions left. Locked my notes away. Set the lock to the one day I never forget." Below the last entry lies the small brass clock key (`gives`), until it is taken: "A little brass key, too small for any door. A clock key, I think." Thought: "Mr Vane’s hand is so steady on the first page. By the last, it runs right off the lines." / "The one day he never forgets. A date, then. But whose?" |
| coat | a letter, never sent: "Dearest M., do not come out here. If a wire comes in my name, do not believe it. I am sorry to miss your birthday. Keep the photograph safe. E." Thought: "The wool still smells of Mr Vane’s pipe. He wrote to Mrs Vane rather than wire it, and then never posted it." / "Mrs Vane’s birthday, and a photograph to keep safe. I wonder where Mr Vane kept his own." |
| record | the label in his handwriting: "Our waltz. E. & M. Vane, Excelsior Rooms, June 1899." The whole phonograph can be clicked: horn, cabinet and table. |
| calendar | still on October (he never turned it), crossed off up to the 27th (`VANE_CALENDAR` in `story/arc.js`, the same sheet the Night Shift office shows every night, R9.8). The crosses come apart like his log (`shaky`, `shakyCrosses` in `office/drawings.js`, from a fixed seed, mulberry32 so neighbouring days are unrelated): the first neat and square in their boxes; then each leans (up to 40 degrees), drifts off its box's middle, grows or shrinks, and its strokes overshoot and bend; they are pressed harder and gone over again (up to five times on the 27th); the last ones get a scribble across too, spilling into the next boxes. At the foot, in pencil, "Nov." and an arrow to the next sheet (`next`). Thought: "Neat little crosses at first. Then harder and harder, as if every day cost Mr Vane more." / "The last one is on the 27th. Then nothing." / "At the foot, in pencil: Nov., and an arrow to the next sheet. He was counting down to some day in November." It never says which day: only the photograph does, so the way to the day goes through the logbook's key. |
| clock | locked until the key from the logbook is turned in it (`needs: "clockKey"`): till then only the clock with its case door and keyhole, "The case door is locked", and "It keeps perfect time, to the minute. Someone has been winding it." / "But the case is locked. Mr Vane must have kept the key somewhere close." (with the key in hand: "The case is locked. The little key from Mr Vane’s log looks about the right size.", and "Turn the key"). Opened, the card inside its case door: "Wound Sun. 18 Oct." / "Wound Sun. 25 Oct." / "Wound Sun. 1 Nov.", all in his handwriting. "Wound every Sunday, always in his hand. Even the last time, on the 1st of November." / "But his log stops on the 27th, and the key was in his log. So who has been winding it?" Second look, "Look behind the card": a cabinet photograph taken on Mrs Vane's birthday in 1901 (Hollis & Son, Kingsport): Vane standing with his hand on her shoulder, M. seated and laughing, a cake with four candles lit before them; its back in his handwriting: "M., her birthday, 14. XI. 1901". Thought: "Mrs Vane’s birthday, two years ago. A cake with the candles lit, and she is laughing at whoever held the camera." / "On the back, in Mr Vane’s hand: the fourteenth, and XI. The eleventh month." |
| drawer | the lock (1411, M.'s birthday); open, it holds his notes, the rules: "It must answer every call. It cannot keep silent." / "It can only give back what it has heard. It cannot make anything." / "It knows only what comes down the wire. Never what is kept off it." / "It feels something, I think. Ignored, the tapping sounds angry. Answered, it sounds curious. Perhaps that is only my nerves." / "It keeps to its terms, to the letter. It cannot lie. Ask it a question it cannot answer, and it must let you go." / below, shakier: "It has heard every answer ever sent down this wire. I have no questions left." (R20.9) Before: "Four brass wheels. Whatever Mr Vane kept in here, he did not want it found." / "He would have set it to numbers he could never forget." Open: "He tore it out and locked it away. Away from whom?" / "Mrs Vane’s birthday is nine days from now. She will spend it waiting for a wire." |
| every close-up | ends with the operator's own `thought` (one to three short lines, Caveat, set apart by a rule): what they make of it, in their voice. Documents (the log, the letter, the label, the clock's card, the notes) stay word for word above it. No semicolons in any text. The operator calls him "Mr Vane", by name, in every thought, title, label and letter line, unless his name came just before (in the card's title, or earlier in the same thought or letter): a bare "he" or "his" on its own sounds odd. |
| galvanometer, key, sounder, wires | the operator's thoughts on how it works, as the guard on the train told it (story slide 4: "Only the guard stayed on, once an operator himself. He talked telegraphs all the way."); each thought says so ("the guard said", "he tapped it out for me on the window frame") (`kind: "fact"`), with a picture of the thing beside them (`picture`: the galvanometer with its needle trembling, the key and the sounder tapping out an A, a pole with its insulators; still with reduced motion), and two or three short thoughts each, with a pianist's ear: the needle that trembles "like a held breath" and falls still when the wire breaks (and Galvani's frogs); "Simpler than any piano", every operator's “fist”, "Like a pianist's touch, then. Mine will give me away."; the click and the clack, the space between them counted "the way I count a rest"; one iron wire, the earth for the return, and Station 7 as a relay that every telegram passes ("Every one of them. I had not thought of that before."). They come after the story's things in the Tab order. |

Cutscene: `night` (story slide 6's office, as the night was: the operator tells Ada what happened after the first letter broke off), `logbook` (the open logbook and drawer in grey light), `label` (the record held up to the window). Its lines are a second letter to Ada, begun the morning after the first broke off at the sounder ("I must stop, the sounder is—"), and it ends with the first hint that what matters most is kept off the wire. Each slide's letter is at most 260 characters, so it stays within about five rows under the picture. Letter lines:

| Slide | Lines |
|---|---|
| night | Dear Ada, / the sounder called me to the key, and I sent telegrams until dawn. / Most were ordinary. The last was not: Head Office, asking Mr Vane, the man before me, why he has not reported. |
| logbook | This morning I read the log of Mr Vane, the man before me. / Something on the line answered him, and sent his words back in his own hand. / It offered him terms: one question it could not answer, and he would go free. / He asked and asked. It answered every one. |
| label | The record is labelled “Our waltz. E. and M. Vane.” / I remember them, Ada. They danced to it every Saturday. / That June a man recorded me playing it. / I never heard the record until last night. / I will post this myself. Some things should not go down the wire. |

**Morning 2, mile nine** [R20.10]. A morning may have its own `scene` (Morning 1: story slide 6's office; Morning 2: `marsh`, `marshScene` in `story/slides/marsh.js`, with its own ids), its own screen-reader `label`, `hint` line and word for putting a card away (`close`: "Go back", as there is no room out there), and an opening `note`: a close-up (`kind: "note"`, a page torn from his log in the ragged ink, `INK_FILTERS` level 3) shown over the office 0.7 s after the room comes up (`NOTE_MS`), so the key that woke the room does not press its button. Its button (`action`: "Follow him"), Esc or a click outside puts it away: the office fades out and the scene comes up (1.8 s), and `onScene` sets the scene's sound (design 9). The hint line is hidden while the note is up. The things sit on the marsh picture the same way they sit on the office (areas, lift and light, Tab and Enter); out there the light they catch is the grey day's, a pale glow, not the lamp's. Their close-ups are `kind: "find"`: the thing's picture (`MARSH_FINDS`, the same drawings as in the scene) beside the thought, and what is written on it (`lines`: the watch's lid) on a gold plate above the thought.

The riddle `kind: "word"` is the test set's tape (close-up `kind: "tape"`). The tape is drawn a letter at a time (`tapeLineHtml` in `office/morning.js`): each letter's dots and dashes as ink marks, spaced as the code is timed (`tapeMarks` in `core/morse.js`: a dot 1 unit, a dash 3, 1 between the marks of a letter, 3 between letters, 7 between words), each word on its own piece of tape, so a long row wraps at a word gap. Over the rows Vane read (`rows`), his pencil puts a letter above each group; his own sending is shaky (from a seed), its answers dead even. Its last answer (`last`, in dots and dashes) has a slot under each group instead: 12 slots, each labelled for screen readers ("Letter 1 of 12: dot dash dot"). A typed letter is pencilled in and the next slot comes up; Backspace on an empty slot goes back one; Left and Right move between them; only letters go in. The codebook (`morseChartHtml`) stands beside the tape, below it on a narrow card; the test set's picture sits beside the pencilled rows. "Copy it out" shows only once every piece is found (before that there is nothing whole to copy, and the card says part of it is torn away), greyed out until every slot has a letter; then it, or Enter, tries it: the words are joined with a space and empty slots left out, so "ROOMS" alone and "PIANIST" alone can be told apart from the whole answer; `cleanAnswer` drops the spaces and the case, and it must equal `answer`. Wrong tries get `wrongFor` or `wrong` as on the lock.

The torn tape [R20.10]. The last answer is torn off after "WHO", in three pieces (`pieces`: `tape1` R O O, `tape2` M S / P I, `tape3` A N I S T, the wet one). Each lies out on the marsh as a scrap of paper tape (`marshScrap`, `data-gives`): in the reeds by the lantern, hanging on the broken pole's fallen wire, at the water's edge by the boots. Each is a thing's `gives` with its `code`, taken as Morning 1's clock key is (`MORNING_TAKE`, once that thing has been looked at): its card shows the scrap with its marks, torn at both ends, and "Take the scrap"; taken, the scrap goes from the card and the scene and its thought joins the card's. On the tape card each letter of the last answer has its own paper, so a piece still out there is a gap with a faint torn outline and no slots (`tapeLineHtml` `missing`), and the wet piece is darker, its ink run a little (`wet`). The rules (`riddle.needs`): until all three are held, a try is `missing`: `MORNING_WRONG` with `missing`, the riddle's `missing` thought, and no wrong try counted. Solved, the card shows the letters in, `opened.thought`, and "Take the tape" (or Esc) goes on to the cutscene.

The note, in Vane's hand: "28 Oct. Two o'clock. I cannot answer it, and I will not sit here till three. The causeway runs by the wire to Fenton. E.V." Thought: "Mr Vane ran, in the dark. The causeway is the only way across the marsh, and it runs beside the wire the whole way." Button: "Follow him".

The scene: the causeway at mile nine by grey day, in fog (1600 x 900). The line of poles comes in from the left along the causeway's far edge, smaller and fainter in the fog back towards the station (`MARSH_POLES`); the ninth pole stands at the middle, its iron steps up it, a mile post "9" at its foot, no station anywhere. After it the one wire goes on to the right, down to the broken tenth pole, and into a bank of fog. The causeway is the track under the operator's feet; a dyke of still brown water runs along its near side on the right; reeds at the front; a heron far off in the fog, standing hunched in the edge of a pool, its dagger bill out, its reflection under it. Out on the flats to the right, going into the fog, three dead trees (each further off and fainter, the nearest leaning) and low twiggy scrub beyond the causeway; a stunted willow on the dyke's bank, nearer by, leaning out over the water (`marshScrub`, grown from seeds by `office/scenery.js`). Back towards the station on the left: a hawthorn bent by the wind and a few low bushes on the far edge, and mile post "8" at the eighth pole's foot. The causeway's top (`marshGround`), all laid out on the ground through the scene's camera, so small and close-packed far off and larger near by: rough turf all over it, tufts of a few blades each, every blade drawn as the reeds are (thin, filled, tapering to a point, bending a little with the wind), thicker here and bare and wet there, over soft patches of darker and paler ground; the cart track's two wheel ruts (1.4 m apart, wavering), with rain standing in them holding the grey sky and grass between them, where his prints run; no turf in the ruts, where he trod, or at the ninth pole's foot; a few white heads of bog cotton up out of the thicker grass; and a linesman's clutter in the grass, small and quiet, not things to look at: a spare cross-arm rotting, its pins up, a coil of old wire with its end trailing, a few pale stones. The turf is about 2,000 tufts (some 7,000 blades) in 12 paths, by distance and tone, with no filter, and it never moves: the marsh still draws at 60 frames a second with the crows crossing, and builds in about 20 ms. Far off on the horizon, left of the ninth pole, the last town the train passed (story slide 4's town, half size, hazy, a thread of smoke from a chimney): too far to be any help. Every layer (sky, clouds, the far bank, the flats, the causeway, the dyke, reeds, fog, and three more poles back towards the station) runs well past the frame, so a screen of another shape than 16:9 sees the marsh go on, not the layers' edges. The test set sits at the pole's foot, its two leads clipped up to the wire, its tape run out over the grass. His boots stand on the causeway itself (`ground: false`: a soft shadow and the mud trodden up round the soles); on their close-up they stand on the soft bank above the water, which fades out at its edges, their reflection only in the water.

It is quietly wrong, and never more than that [R20.10]:
- Vane's bootprints (`marshFootprints`, from a seed): from the station side along the track, once round the ninth pole and on to his boots, where they stop; the last is right by them. None go further, and none are in the water. The way is drawn on the screen and walked on the ground through the scene's camera (the eye 1.6 m up, looking level, focal 600, the horizon at y 545; the poles keep to it, about 5 m tall): a step 0.62 to 0.74 m, the feet 0.2 m apart with the toes turned out a little, now and then none where the ground was firm. Each print is a sole and a heel laid on the ground, with the mud pushed up round it, and seen through the camera: near ones large and open, a little water in them, far ones small, flat and faint.
- Starlings sit on the wire back to the eighth pole (5, 4 and 3 on the spans 8 to 7, 7 to 6, 6 to 5), and none on the last span, to the ninth.
- Above, the tenth pole on the causeway's far edge (x 1260, sized like the others, `.broken-pole`) is snapped two-fifths up, a splintered stump, its top still hanging on and bowed over 120 degrees so its cross-arm lies by the ground. The wire leaves the ninth pole, sags down to the fallen insulator and runs on along the ground into the fog. In the dyke's still water (clipped to it, a faint ripple over it) the tenth pole stands whole, and an eleventh (x 1560), with the wire taut between them: each mirrored about the water's level at its distance (10 px below the causeway's far edge), straight below where it stands. The willow on the bank shows upside down in the water too (`<use>` of it, mirrored).
- The water is never ruled: the bank wavers in and out (`marshNearEdge`, a few sines, less far off), with trodden mud along it and a pale wet rim in pieces where the mud lies wet; short ripples, each a slight arc, closer together and smaller the further off, in two strengths; a few drifts of duckweed against the bank; reeds in clumps at the water's edge.
- Solved, the wind drops and the wire falls silent (design 9). "Take the tape" puts the card away and the scene holds for `lingerMs` (5.5 s; the hint and the things are put away): the heron lifts off 1 s in and flies away into the fog over 5 s: a spring up off the water, then a long climb away, smaller and fainter; slow deep beats (0.62 s), the downstroke quicker than the upstroke with the wingtips trailing, the far wing a moment behind the near one, the body lifting on each downstroke, and the legs hanging at the jump, then folding back to trail. Each wing pivots at its shoulder; and the wind comes back. Then the cutscene. With reduced motion the heron only fades.

Otherwise nothing moves but the fog, the clouds, the wire and, every 90 s from 8 s on, three crows crossing the sky far off from the station side on a gentle curve, lost in the fog bank on the right (`.marsh-crows`, `marshCrows`). Each is seen from below: a small head, a wedge of tail, broad wings with fingered tips pivoting at the shoulders. Each flaps in its own time (from a seed, keyframes in the picture's own `<style>`): a few beats, the downstroke quicker, then a short glide on level wings; it bobs a little with each beat and drifts loosely about in the flock. Not with reduced motion.

| Thing | Close-up |
|---|---|
| posts | the mile post "9" and the pole above it, its insulators and the one wire. "Nine. There is no station at mile nine, Mr Vane’s log said. Only the pole." / "The wire sings a little in the wind. I do not stand under it for long." Its areas: the cross-arm, the shaft above and below the watch (down to the test set) and the mile post, so the whole pole lifts. "Put your ear to the pole" (`listen`, `onListen`): the waltz near and loud, then one click (design 9), and the thought joins the card's, once: "The wood hums. Then it is three notes I know, the waltz, slow. Then one click, like a key, and only the wind." |
| broken | not his: the tenth pole (`marshBroken`), snapped on the bank, its top bowed over, the wire in the grass, and below it in the still water standing whole, the wire tied on. "Snapped clean through, the top hanging by its splinters. The wire drags in the grass." / "In the water it stands whole, the wire tied on. I look up again. It is still broken." A piece of the tape hangs on its fallen wire (`tape2`): "Another piece, snagged on the fallen wire. As if the wire would not let it go." |
| lantern | his lantern, on its side in the reeds, burnt dry, the glass smoked. "Burnt dry. He went in the dark." (its title: "Mr Vane’s lantern") / "He did not wait for morning. He would not sit there till three." A piece of the tape in the reeds by it (`tape1`): "A scrap of the tape, caught in the reeds. Its marks are even as print." |
| boots | his boots, side by side at the edge of the dyke, laces undone, the water still. "Mr Vane’s boots, side by side, as if he had only stepped out of them." / "The water is brown and still. I do not look at it for long." A wet piece of the tape at the water's edge (`tape3`): "The last of it, at the water's edge, wet through. The ink has run, but I can read it." |
| bootspage | a page torn from his log, on the ground with its end under his boots, in his ragged ink (`kind: "page"`, `gives` the wet last scrap of the tape). "17 Oct. Asked where it comes from. Mile nine, it said. There is nothing at mile nine but a pole and some reeds. It never leaves the wire. I think this is its home." / "He wrote that almost kindly. That was only the 17th." (its title: "A page by the boots") The page lies flat on the bank (squashed in height), its end under his boots, which are drawn over it; its area sits beside the boots', and the wet last scrap of the tape is under it (`gives` tape3), so the riddle cannot be solved without seeing it. It is the hint for HOME [R20.10, R20.2a]; from Night 3 it hangs pinned on the office wall under the forms' nail (`office/vane-notes.js`), and a click holds it up close. |
| watch | hanging open from the pole's step by its chain, the hands at three, "E. from M. Ever yours." in the lid. "Stopped at three, the hour it always comes." / "It took his hand and left his watch behind. It never knew what the watch was for." |
| testset | the riddle: a linesman's test set at the foot of the pole, a small key and a pocket inker (a clockwork tape register: a sounder only clicks, the inker writes the dots and dashes on a paper tape) in a leather case with its lid up, two leads clipped up to the wire, the tape run out over the grass. Vane's pencil over the first rows, a letter over each group: "WHAT DO YOU WANT" (his hand) / "THE HAND THAT WROTE THE WALTZ" (its) / "WHO" (his). The last answer only in dots and dashes: `.-. --- --- -- ... / .--. .. .- -. .. ... -` (ROOMS PIANIST), a slot under each letter. The codebook beside it. Before: "A linesman's test set. He came out here to ask it, face to face." / "The tape is torn off after his last question. The wind has had the rest of it." With every piece found (`whole`): "All of it, pieced together. Mr Vane wrote down the first of it." / "The last answer he never did." Tried before that: "Part of the tape is still out there. The wind took it along the causeway." Solved: "ROOMS PIANIST. The Rooms wired me at my lodgings. It read the wire as it passed." / "It wanted the hand that wrote the waltz. Mine." Nudges: "ROOMS" "There is more after it."; "PIANIST" "There is a word before it."; "WALTZ" "That is what it wants. Not who."; others in turn: "That is not what the tape says. Dot by dot, then." / "Not quite. Letter by letter, as on the key." |

Cutscene: `tape` (`story/slides/tape.js`: the paper tape pinched between the thumb and first finger of the operator's leather-gloved hand, so close to the eye that only those two come into the picture, from outside it on the left (`TAPE_HAND`: the thumb in front of the tape, its tip pressing it, the first finger behind it, its tip over the tape's edge; the fog's light along their top edges, as on a lantern slide's cut-out), running across the picture in a loose curve, narrowing away from the eye. On it the end of "WHO", a pencilled letter under each group of marks, as the player writes them, torn off, then the three pieces found on the causeway fitted back on end to end (`TAPE_SLIDE_PIECES`), their torn edges overlapping: its last answer only in marks, which follow the tape's curve. The last piece is wet, its paper darker and its ink run, and its end twists over in the wind. The earlier tape hangs down from the hand. Behind, out of focus in the fog: the ninth pole with its steps, the test set and mile post at its foot, the poles back towards the station getting smaller and fainter, the wire on down to the broken tenth pole, the flats with a hawthorn and two dead trees, the dyke holding the grey sky, reeds, a few crows, and the heron going away into the fog; reeds close by at the front, too near to be sharp), `dawnLetter` (`story/slides/dawn-letter.js`: the letter to Ada on a green felt blotter at dawn, on a desk of oak boards (each its own tone, the grain bending round a knot or two, dark seams between them, an old cup ring), "Dearest Ada," at its top, the rest of the page in a close, slanted hand (joined letters, loops above and below the line, dotted i's and crossed t's), signed; the dip pen laid down by the signature, its nib wet; the square cut-glass inkwell with its lid open; an envelope addressed "Miss Ada" in the operator's hand, with a penny stamp; the tape from mile nine coiled beside the letter, its loose end run out towards it with the last two pieces on it, the wet one at the end; Vane's stub of pencil; and the dawn falling through the window's four panes across the desk). Each slide has its own ids, since the story player gives every slide the same prefix. Played unsolved (`?morning=2&cutscene`) the slides are the same: the letter tells the answer either way. Letter lines:

| Slide | Lines |
|---|---|
| tape | Mr Vane asked the line what it wanted, and the answer came back: the hand that wrote the waltz. / The Rooms wired me at my lodgings, and the wire passed through his station. Then the advertisement went in, in Vane's hand. / Ada, I was sent for. |
| dawnLetter | Every telegram on this line passes this desk: every goodnight, every IS HE WITH YOU. / Whatever is out there can give them all back, word for word. I do not think it knows what a single one of them means. / I will walk this letter to the post myself. |

The letter to Ada lies on the desk in Night Shift from Day 1, "Dearest Ada," at its top (`office/letter.js`), also when the story was skipped [R20.15].

### The epilogue

After the Day 3 dawn in Night Shift, before the closing notice (`EPILOGUE_SLIDES` in `story/arc.js`, played by the story's slide player with no break-off). The letter is written in the spring of 1904 and looks back, so the waltz has had time to be printed. A slide's `art` options draw it its own way:

- `station`, `art: { dawn: true }`: story slide 5's night drawing at first light (`inDawn` in `slides/day.js`: night colours a little lighter and cooled towards grey violet; the sky slate going rose and gold to the horizon, a glow in the east under the cloud, the water holding it). The lamp out and the window dark, no smoke from the chimney, no crows, no rain, no leaves (`.slide.at-dawn` in story.css). The wind, the wires low, a curlew twice.
- `marsh`, `art: { mended: true }`: Morning 2's causeway (`marshScene` with its own prefix `em`) on the fourteenth of November, Mrs Vane's birthday: a clear cold day, a pale low sun through thin cloud, the fog thinned to a mist. The linesman has been: the tenth pole and the eleventh stand on the causeway as the water always showed them, the wire runs on, and starlings sit the whole line, the last span and the next too. His prints, boots, watch, lantern, test set and tape are gone. Where the test set stood, at the ninth pole's foot, is the marker the operator made him (`marshMarker`): a cross cut from the broken pole's old crossarm, its pin holes still in it, standing in a little cairn; the birthday photograph from behind the clock in a small black frame, bound on with telegraph wire; the last Michaelmas daisies in a jam jar, and a few laid on the stones. Not a grave: there is no body. The heron stands far off; the crows and its flight stay Morning 2's. The wind, the wires low, a curlew.
- `printed` (`slides/printed.js`): the waltz in print on the pianist's walnut table in the spring sun: the engraved cover (a double rule with corner flourishes, VALSE, "For E. and M. Vane", "for the Pianoforte", a little oval of the marsh with its telegraph line and the station, "Published by the Author", MCMIV, "Price 2s."), a copy open at its first page of music under it (the waltz itself, engraved from `SECTIONS.A` and `A2` in `audio/scores.js`: four systems of four bars, treble and bass clefs, the six flats of E-flat minor, 3/4, "Tempo di Valse" and *p*, the melody's own notes and rhythms, the raised D with its natural, and the left hand's oom-pah-pah of each bar's chord from `HARMONY`), the brown paper and string the first copy went off in, cut loose, an envelope addressed "Miss Ada" with its stamp, and a jar of primroses by the window. A paper rustle.

The nocturne plays under all three. On the last slide, once the letter is written, it goes on to its close (`playStory(..., { cadence: true })`, design 9): the picture is held until its last chord has rung for 3 s (`LAST_CHORD_HOLD_MS`, at least `SLIDE_HOLD_MS`), and then the lantern and the sound fade out slowly together over 6 s (`ENDING_FADE_MS`, `.intro.leaving.ending`) into the closing notice. The last slide holds about 15 s after its letter. With the music off it holds `SLIDE_HOLD_MS` and fades as slowly. Space or Esc still end it at once. Letter lines:

| Slide | Lines |
|---|---|
| station | The line has been quiet since that night. The office clock has stopped, and no one winds it now. / Head Office has sent a linesman out to mile nine. |
| marsh | On the fourteenth, Mrs Vane’s birthday, I walked out to mile nine. The birds sit the whole line again. / I made Mr Vane a cross from the old crossarm, and left him Michaelmas daisies and his photograph. |
| printed | I have had the waltz printed at last. The first copy went to Mrs Vane. / The second is for you, Ada. With all my love, as ever. |

## 22. Requirement coverage

| Req | Where in this design |
|---|---|
| R1 | 4 Screens, 8 Start card, 9 Engine (audio unlock) |
| R2 | 4, 12 Tutorial |
| R3 | 5 Morse engine and the hand, 8 Forms and codebook |
| R4 | 5 Receiving, 8 Forms, 9 Voices (sounder) |
| R5 | 4 (checkpoint), 7 Lives, 8 Galvanometer, 18 step 7 (game over) |
| R6 | 9 Audio, 10 Directors |
| R7 | 3 One office, 8 The office by day, 9 Day music |
| R8 | 7 Stats, 4 Notices |
| R9 | 4 Day dates, 6 Messages and arrivals, 7 Game clock and idling, 8 Window sky |
| R10 | 11 Options and Line Held, 14 Accessibility |
| R11 | 1 Overview, 8 Office, 17 Build |
| R12 | 6 Messages and thoughts |
| R13 | 13 Judge mode |
| R14 | 17 Build and repository |
| R15 | 5 Touch, 8 One column, 14 Phones |
| R16 | (Dropped) |
| R17 | 4 Story states, 6 Story data, 9 Piano, 18 step 9 |
| R18 | 19 The order, 13 Judge mode |
| R19 | 20 The Day Shift story, 8 The office by day |
| R20 | 4 Screens (morning, epilogue), 6 Messages (story telegrams), 8 Vane's notes and inks, 9 Vane's hand and the morning, 13 Judge, 19 The order, 21 The story |
