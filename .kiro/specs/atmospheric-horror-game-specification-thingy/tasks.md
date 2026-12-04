# Tasks: Night Shift -- 1903

Each task is small enough to become one GitHub issue and one pull request. Tick the box when its "Done when" line is true. Requirement numbers are in brackets, and section numbers point to `design.md`.

Order follows `.kiro/steering/schedule.md`. Tasks in the same phase can run side by side unless a "Needs" line says otherwise.

Cut order if late: T40 slides 1 to 5 (keep slide 6), the extra dread effects in T37, T22 (one-shot sounds), T23 (Day Shift music), T27 (phone). Never cut T1 to T21, T24, T25, T28 to T31, and T32 to T39, T41 and T42.

Phase 7 (T32 to T42) builds the 1903 office, story and endings from design sections 4 to 18. It runs before Phase 6, and T27 and T29 build on it.

Phase 8 (T47 to T53 and T59 to T62, with T44) tells the story across the three nights (R20, design 21). Build T47, T52 and T44 first: they carry the story at little cost. If late, cut in this order: the mile nine slide in T50, the looking around in T48 to T50 (each morning is only its cutscene), the slides of T51 (the end of the letter goes on the closing notice). T53 was cut on 02.12.2026 (the mornings stay at night). Never cut T47, T52 or T44. Until the deadline (Friday 04.12.2026): T47, T52 (with the log's new lines), T44; T51 only if T44 is merged by Thursday night; then T30 and T31.

## Phase 1. Base (20.11 to 23.11)

- [x] **T1. Project setup**
  Create `src/` folders from design section 2, `index.html`, `build.mjs`, `package.json` with `fast-check` as a dev dependency and a `test` script (`node --test`), `.gitignore` that does not ignore `.kiro/`, and a license file.
  Done when: `npm test` runs with one empty passing test; `node build.mjs` writes `dist/index.html`; the build fails if the output has a link to another site. [R11, R14.2, R14.3]

- [x] **T2. Page skeleton and desk SVG**
  Needs: T1. Build `ui/scene.js` with the desk SVG: telegraph key, sounder, paper area, galvanometer slot, thought line, window. Add the event bus and `main.js`. Colors are CSS variables for Night Shift and Day Shift.
  Done when: the page shows the desk in both palettes (switch with a URL flag for now) and scales from 360 px to 1920 px wide. [R3.2, R7.2, design 8]
  Later: the desk SVG (`ui/scene.js`) was replaced by the office (T32) and removed in T43.

- [x] **T3. Audio engine**
  Needs: T1. Build `audio/engine.js`: AudioContext on first click, music bus, effects bus, compressor, master mute, volume, voice budget of 8.
  Done when: a test page button plays a 600 Hz tone through the effects bus; mute and both sliders work; no sound before the first click. [R1.3, R6.8, design 9]

- [x] **T4. Settings and saved data**
  Needs: T1. Build `core/settings.js` with `load`, `save`, defaults, version check, and a switch that turns saving off.
  Done when: unit tests pass for defaults, an unknown version being ignored, blocked storage not crashing, and saving off writing nothing. [R8.4, R13.5, design 6]

## Phase 2. Core rules (22.11 to 26.11)

- [x] **T5. Morse table and decoder**
  Needs: T1. Build `core/morse.js`: letter table, `classifyPress` (300 ms), `decode`, pattern longer than 4 is wrong.
  Done when: example tests for all 26 letters and edges 299 / 300 ms and 699 / 700 ms pass; property tests for encode then decode, no throw on random input, and dot or dash by length pass. [R3.3, R3.4, design 5]
  Later: the 300 / 700 ms rules were replaced by the learned hand (T33).

- [x] **T6. Sending input**
  Needs: T2, T3, T5. Build `input/keyboard.js` and the send flow: Space down and up, repeat events ignored, tone while down, key lever animation, 700 ms gap timer, blur cancels the press, compare with the expected letter, right and wrong results.
  Done when: you can send a letter by hand; holding Space gives one symbol; the property test "many repeat events give one symbol" passes. [R3.1, R3.2, R3.5, R3.6, R3.8]

- [x] **T7. Message data and day builder**
  Needs: T1. Write the message pool (at least 12 per day, 1870s telegram style, strange and abbreviation flags) and `buildDay` with the seeded `rng`.
  Done when: property tests pass for 1000 seeds: 5 messages, a short and a long one, not sorted by length, strange counts per day and mode, Day 3 has 2 send and 2 receive, Day Shift has no strange messages, same seed gives same result. [R6.3, R6.7, R7.2, R9.2, R9.2a, R12.5, design 6]

- [x] **T8. Lives and galvanometer**
  Needs: T2, T3. Build `core/lives.js` and `ui/galvanometer.js`: 10 steps, needle animation, tremble near the red zone, tick sound, hidden label, "Show lives as a number" text.
  Done when: property tests keep lives between 0 and the max, refill happens after each 3 clean messages, and `dead` is true only at 0; the needle moves one step per life; a screen reader reads "3 of 10 lives". [R5.1 to R5.5, R5.7, R5.8, R7.5, R9.6]
  Later: `ui/galvanometer.js` was replaced by `office/galvanometer.js` (T34) and removed in T43.

- [x] **T9. Stats, rank and best stats**
  Needs: T4. Build `core/stats.js`: counters, active time, words per minute, accuracy rank, speed rank, final rank, best stats compare.
  Done when: boundary tests pass (69.9, 70, 94.9, 95 percent; 2.9, 3, 5.9, 6 wpm); property tests: accuracy 0 to 100, no NaN, rank never above either part, rank never drops when accuracy or speed rises. [R8.1, R8.2, R8.4]

- [x] **T10. Game state machine and checkpoint**
  Needs: T7, T8, T9. Build `core/game.js`: screens and events from design section 4, day flow, game over, checkpoint in memory, "Restart this day", "Main menu", "End game".
  Done when: property test: random events never reach an undefined screen; restore gives full lives, zeroed stats for that day, earlier days unchanged; a reload drops the run. [R1.4 to R1.6, R5.5 to R5.6b, R7.5, R9.3, R9.4, R9.6]

## Phase 3. Screens and playing (23.11 to 28.11)

- [x] **T11. Start screen, Options menu, settings UI**
  Needs: T4, T10. Build `ui/screens.js` start screen and `ui/options.js`: Night Shift and Day Shift buttons with their lines, Options button in the upper right, Esc, focus trap, volume sliders, mute, "Reduce flashing", "Captions", "Show lives as a number", "Start with tutorial", "End game". Game time pauses while open.
  Done when: all options work and are saved; Tab reaches every control; Esc opens and closes the menu. [R1.1 to R1.3, R10.1, R10.1a]

- [x] **T12. Morse chart and text row**
  Needs: T2, T6. Build `ui/morse-chart.js` (left side, A to Z) and `ui/text-row.js` (highlighted next letter, no pattern beneath, blanks for receiving).
  Done when: the chart is always shown in Night Shift and Day Shift; the next letter is highlighted while sending. [R3.1, R3.1a, R4.2]
  Later: the chart became the codebook card (`office/codebook.js`) and the text row the telegram form (T34); both old files were removed in T43.

- [x] **T13. Day flow screens**
  Needs: T10, T11. Day intro cards (Day 2 and Day 3), "Message sent" and "Message received", statistics screen with rank, game-over screen (two buttons), closing screen.
  Done when: you can play Day 1 from start to the stats screen and click "Next day". [R4.6, R7.4, R8.1 to R8.3, R9.5, R5.5]

- [x] **T14. Receiving**
  Needs: T3, T10, T12. Build `audio/sequencer.js` (one letter on the audio clock), sounder arm with click and clack, letter-by-letter typing, wrong letter loses a life and replays, Replay button (3 in Night Shift, unlimited in Day Shift), 15 s auto replay.
  Done when: Day 2 plays through; property test: a right letter advances by one, a wrong letter removes exactly one life; the sounder arm moves with each tone. [R4.1 to R4.5b]

- [x] **T15. Day 3 mixed flow**
  Needs: T6, T14. Mix send and receive messages in one day; switch input mode per message.
  Done when: Day 3 plays through with both kinds in the same day, with no stuck input. [R9.1, R9.2]

- [x] **T16. Tutorial**
  Needs: T6, T11, T14. Build the dialog ("Start tutorial", "Not now", "Never"), the five instruction sheets, the checks, "Put the sheets away", setting changes, no lives lost, no horror.
  Done when: first start shows the dialog; finishing or skipping sets "Never"; "Not now" keeps asking; the dialog works by keyboard and has no sound. [R2.1 to R2.6]

## Phase 4. Atmosphere (20.11 to 30.11)

- [x] **T17. Night Shift music and ambience**
  Needs: T3. Build `audio/music-night.js`: rain loop, drone, hoo tones, heartbeat with tension, creaks.
  Done when: Night Shift plays continuous sound; tension changes with a test slider. [R6.1, R6.2]
  Later: `audio/music-night.js` was replaced by the office sound and the phonograph waltz (T36).

- [x] **T18. Screen effects**
  Needs: T2. Build `ui/effects-fx.js`: vignette, static overlay, flicker; "Reduce flashing" fade instead. Not loaded in Day Shift.
  Done when: a mistake in Night Shift shows static and flicker; with "Reduce flashing" there is no change faster than 3 times a second; Day Shift loads none of it. [R6.4, R6.6, R7.1]

- [x] **T19. Horror director**
  Needs: T3, T10, T17. Build `director/horror.js`: intensity from day and lives, random effect scheduler with the minimum gap, no effect while a key is down, Day 3 full set.
  Done when: property test: no two effects closer than 8 s (4 s on Day 3), none while a key is down; the scheduler is never started in Day Shift. [R6.5, R6.7]

- [x] **T20. Strange messages**
  Needs: T7, T19. Write the strange messages; connect them to the director and the day builder.
  Done when: Day 1 shows a strange message only as the 5th message; Day 2 has at least 2; Day 3 has at least 3. [R6.3, R6.7]

- [x] **T21. Character thoughts and facts**
  Needs: T2, T7. Build `director/thoughts.js`: at least 6 facts, at least 4 message reactions, at most 2 per day, at most 20 words, fade after 8 s, blocked while pressing or typing.
  Done when: property test on random text passes (count, length, trigger fits); a long message shows "Phew, that must be a rich guy!"; a cryptic message shows the savings reaction. [R12.1 to R12.4a, R12.6]

- [x] **T22. Horror one-shot sounds** (first cut)
  Needs: T3, T19. Build thunder, crow (an owl since T54), scream (dropped on 02.12.2026), knocking, static voices and the captions.
  Done when: each sound plays from the Judge test button or a console call; caption text shows when "Captions" is on. [R6.1, R10.3]

- [x] **T23. Day Shift music** (second cut)
  Needs: T3. Build `audio/music-day.js`: soft plucks, pad, birdsong chirps.
  Done when: Day Shift plays different music from Night Shift and mute works. [R7.3]

## Phase 5. Extras (27.11 to 30.11)

- [x] **T24. Kiroween Judge mode**
  Needs: T10, T14, T19, T21. Build `judge/judge.js`: button, `?judge=1`, panel (mouse only, no shortcut keys), cheats, show-off tools, demo reel, auto-play, speed, welcome card, "Click anywhere to enable sound", exit button. No storage writes.
  Done when: a judge can reach any day in one click; the demo reel runs 30 seconds and ends on the stats screen; property test: Judge mode writes nothing to storage. [R13.1 to R13.8]

- [x] **T25. Accessibility pass**
  Needs: T11, T13. Check keyboard-only play, live regions, hidden label, contrast script, captions on by default if audio is blocked.
  Done when: the contrast test passes at 4.5:1 for every pair; a full game is playable with the keyboard alone. [R10]

- [x] **T26. (Dropped)**
  The hard mode (R16) was dropped on 27.11.2026, and its code was taken out. The number is kept so later numbers stay the same.

- [ ] **T27. Phone support** (third cut)
  Needs: T14, T15. Build `input/pointer.js`: touch Morse key, typewriter keyboard A to Z, layout from 360 px wide, chart drawer, touch rules, 44 px targets.
  Upright layout: draft B in `.kiro/phone-mockup/upright.html` (chosen 30.11.2026). The room with its window and clock stays on top, the telegram form is pinned on the wall, and the tape runs across the desk. The tap area for the key sits at the bottom under the thumb, and the A to Z keyboard takes its place on Day 2 and 3. The draft only fixes the layout; the look still needs to be refined. Built so far: the touch key, the A to Z keys, the upright layout, the story's tap hint, the codebook on the wall and the tutorial by touch. Judge mode is left out on phones (no start button, `?judge=1` ignored; R15.8). Still open: landscape, the cards on a phone, a refined look, and the check on real phones.
  Done when: Day 1 to Day 3 play through in device mode at an iPhone size and an Android size. [R15]

## Phase 7. The 1903 office (26.11 to 29.11)

- [x] **T32. Fonts and the empty office**
  Needs: T2. Bundle `fonts/` into the build as base64 `@font-face`. Add `core/util.js`, `office/drawings.js`, `office/scenery.js`, `office/room.js` and the office CSS. Night Shift shows the office (window, codebook spot, calendar, wall clock, galvanometer spot, lamp, key, desk); Day Shift keeps its desk through the shared desk interface. `fitRoom()` scales the 900 px room; below 1050 px it is one column.
  Done when: the build has no link to another site and fails on one; screenshots of the office at 1440, 1920 and 360 px look right; Day Shift looks as before. [R11.2, R11.4, R7.2a, design 3, 8]

- [x] **T33. The learned hand**
  Needs: T6. Build `core/hand.js` and use it in sending, the tutorial and touch. Save the hand; add "Forget my hand"; show wpm and the hold meter with the threshold mark.
  Done when: unit and property tests for the hand pass; the 300 / 700 ms tests are replaced; a new player's threshold is 240 ms and letter gap 720 ms. [R3.3, R3.3a, R3.3b, R2.3, R2.7]

- [x] **T34. Form, spike, tape, codebook and galvanometer in the office**
  Needs: T32, T33. Build `office/forms.js` (telegram form, spike, SENT/RECEIVED stamp, paper tape with pencilled letters and red strikes, Backspace tears it) and `office/galvanometer.js` (springy needle from lives, 10 or 5 steps, red zone, tock). The codebook card enlarges on click.
  Done when: Day 1 to Day 3 play through in the office in Night Shift; screenshots show a sent form and a mistake on the tape. [R3.1, R3.1a, R3.4a, R3.5 to R3.7, R4.2, R4.5b, R5.1 to R5.3]

- [x] **T35. Game clock, arrivals, idling and the late drain**
  Needs: T10, T34. Build `core/day-clock.js` and `core/idle.js`: real-time clock from the first input, arrivals with the counter bell, the spike, 4x and 6x speeds, the day ends at 06:00, `TIME_UP` loses the day, a life per 6 s then 17 s idle, a life per 20 s past 04:00 and 10 s past 05:00. Wall clock hands and the window sky follow the clock. The hands keep step with the HUD time on every tick, also when the clock runs fast, and never wind back a whole turn at the hour (`windOn` in `office/room.js`).
  Done when: unit and property tests pass; a day left unfinished at 06:00 ends in a game over with "TELEGRAMS NOT SENT". [R9.7 to R9.7h, R9.8]

- [x] **T36. Office sound and the phonograph waltz**
  Needs: T3, T32. Build `audio/office-sound.js`, `audio/phonograph.js` and `audio/scores.js` on the engine's buses. Remove `audio/music-night.js`. Add the "Music" switch.
  Done when: Night Shift plays the room tone, wind, wires and the waltz; mute, both sliders and "Music" work; captions exist for the new sounds. [R6.1, R6.2, R6.8, R10.3]

- [x] **T37. Faults, omens, last warning and dread**
  Needs: T34, T35, T36. Build `office/light.js`, `director/faults.js` and `director/dread.js`. Day 2 dread starts at 70% of Day 1's points; Day 3 is full from 22:00. "Reduce flashing" softens every stutter.
  Done when: faults tests pass for 10 lives; each omen plays at most once a day; screenshots of the dimmed room, the dark corners and the last warning. [R6.4 to R6.7]

- [x] **T38. Game over sequence, dawn and company notices**
  Needs: T37. Build `ui/endings.js`: the snap, the figure, the dark, "THE LINE IS DEAD" tapped in the player's hand (a key skips it), the dismissal telegram; the dawn with the bell and robin; the "SHIFT ENDED 06:00" and closing notices. Day Shift gets the calm versions.
  Done when: game over, time up, dawn and closing all show their notices with the right buttons in every mode; screenshots of each. [R5.5, R5.6, R8.1, R8.3, R9.9]

- [x] **T39. Start card and "Line Held"**
  Needs: T32, T11. Build the company card over the drifting empty office with the roster and the mode buttons. Move Options onto a company card; holding the game stops the clock, idling and all sound. Add "Always skip the story" and "Full screen".
  Done when: the start card shows from the first paint with no sound before a click; Esc during play holds and resumes the game. [R1.1, R1.1a, R1.3, R10.1a, R10.1b, R11.6]

- [x] **T40. The story**
  Needs: T36, T39. Build `story/` (six slides, the letter, the lantern fades, Space and Esc), `audio/piano.js` with the nocturne, and `audio/story-sound.js`. Offer the story after a mode is picked; skip it in Judge mode and with "Always skip the story".
  Done when: the story runs about 60 to 90 seconds and leads into Day 1; screenshots of each slide. [R17]

- [x] **T41. Messages and thoughts for 1903, and the name**
  Needs: T7, T21. Rewrite the pool for 1903 with threads and the Vane telegram as Day 1's last in Night Shift; give every message its To and From, written on the form (design 6); set the day dates and the calendar. Check every thought is true for 1903 and uses "they". Rename the game to "Night Shift" in the title, README, Judge card and storage key (`nightshift.v1`).
  Done when: message tests pass for 1000 seeds; every message has a To and a From; the old name and "1873" are gone. [R6.3a, R9.2a, R9.8, R12.4, R12.5, R12.6, design 6, 17]

- [x] **T42. Judge additions and screenshot script**
  Needs: T24, T38, T40. Add "Dawn" to Jump to day, "Play the story", one button per omen and the last warning; infinite lives covers idling and the late drain; the speed switch speeds the clock. Add `tools/shots.mjs` (always `--mute-audio`).
  Done when: every new Judge button works with sound off; `tools/shots.mjs` writes the full shot list from design 16. [R13.3a, R13.3g, R13.4c, R13.5]
- [x] **T43. The office by daylight for Day Shift**
  Needs: T32, T34. Draw the office by day in the same drawings: the window shows the marsh in daylight with clouds drifting, sunlight falls through the panes as a patch on the desk with dust in the beam, no lamp flame. Now and then a bird flies past in front of the window. Day Shift then uses the office: the telegram form with its SENT/RECEIVED stamp, the paper tape and the codebook. Drop the old desk (`ui/scene.js`, `ui/galvanometer.js`, `ui/morse-chart.js`, `ui/text-row.js`) and the short "Message sent" card. Open: whether the story's slides get a day version.
  Done when: Day Shift plays Day 1 to Day 3 in the daylight office; the bird flies past at random, never while a letter is being keyed and not with reduced motion; screenshots at 1440, 1920 and 360 px. [R7.2, R7.2a, R11.4, design 8]

- [x] **T44. The order on Day 3, the end of the story**
  (Played differently since 04.12.2026: the player no longer asks a free question, but picks one of four. T59 to T62 replace the asking, the answers and the hints below; the sign, the pressure, Vane's last telegram and the dawn stay.)
  Needs: T35, T37, T38, T40, T47. Build `director/order.js`, `director/order-scene.js` and `office/order-card.js` and wire them in (design 19): the order "ASK IT WHAT IT CANNOT ANSWER" (the thing's own terms, design 21), received from VN in Vane's hand as Day 3's 3rd message in Night Shift; the sign once all the day's messages are done: the sounder sends the advert by itself in the player's hand, with the thought "That is my hand on the sounder. Not Vane's. Mine. It is calling in its terms.", onto a form in their own ink, with the order above it and a blank line for the player's question. No time limit: the order stays open until a question about love is asked, and the clock is held. The pressure (`pressure`) builds over the first minute and with each answered question, then holds: the heartbeat, the sounder tapping the advert louder and faster, the waltz slow and out of tune from the phonograph, the room darkening around the key, the codebook, Vane's notes and the letter to Ada, the lamp stuttering, the figure nearer the window with each answer. At 20 s the thought "It has an answer for everything ever sent down this wire. What has it never had?"; at 90 s, or at the 4th answer if sooner, "Dearest Ada," on the letter catches the light with "It asked me who I write to. Who has it ever loved?" (again every minute). The player keys or types a question and sends it with Enter or the card's "Send" button (no pause sends it). `answerFor` answers by the table in design 19 (THINK, NAME, WHERE, WANT, WRITE TO, a shared word, else NOT KNOWN), true as far as it knows, with the operator's thought on each kind of answer, once. A question with ADA gets "WHO IS ADA", the figure a step nearer and "No. Not Ada. Not on the wire.", and never counts. A question about love (`isAboutLove`: the words LOVE, LOVES, LOVED, LOVER, BELOVED, DEAREST, SWEETHEART, also run together, never inside GLOVE or CLOVER) makes it try the loves it has heard (Vane's goodnight, Mrs Vane's question, a love telegram of the run), each written on the card in its sender's ink, slower, breaking off with its signature struck, then stop dead, and everything with it, with the thought "Every one of them was someone else's. It has no one, and it does not even know it." Then Vane's last telegram to Mrs M. Vane (not one of the 5, no lives lost), sent by the operator for him, with pipe smoke curling off the form and "The bell. No one at the counter. Only the smell of Mr Vane’s pipe."; then the dawn. Judge buttons for the order, the sign and asking it.
  Done when: unit and property tests for the order's states pass (design 16: the sign only after every message is done; a question about love counts only after the sign and at any time after it; the love words as words, or run together but never overlapping GLOVE or CLOVER and never across a space (ALL OVER); a keyed question reads its word gaps from the player's hand; ADA never counts; `answerFor` row by row, never about love, never ADA; each answer's thought once; the pressure never falls while open and holds at its height; the hint at 90 s or the 4th answer; at most once a run, never in Day Shift; the last telegram costs no life and is not in the stats); the order plays through in Chrome with sound off; screenshots of the open order at its height, an answer with its thought, the Ada answer, the failed answer with its struck signatures, and Vane's last telegram with the smoke (shots 80 to 85). [R18, R20.2, R20.2a, R20.5]

- [x] **T45. The date on the day card**
  Needs: T41. The `dayIntro` card shows only "Day N" and that day's line. Add the date under it, for example "Wednesday, 4 November 1903", in every mode.
  Done when: the card for Day 1, 2 and 3 shows the right date (Wednesday 4, Thursday 5, Friday 6 November 1903), and a test checks it (`screens.test.js`; shots 90, 91). [R9.8, design 4]

- [ ] **T46. The Day Shift story**
  Needs: T40, T43. Add `DAY_STORY_SLIDES` to `story/intro.js` and a `{ day }` version of each slide drawing: the hall sold out in the sun, the fine rooms with money on the table, the advert for a day operator, the train in sunshine, the station on a clear morning, the office by day with money and records. Day sounds and a bright piano piece under the show; the Day Shift waltz starts on the last slide. Day Shift passes `day` to the story. In the Day Shift office, draw the money and the records on the desk, and add the rainbow to the window, now and then.
  Done when: tests for the day slide data (six slides, same scenes and order, one or two lines each, the day picked only in Day Shift) and for the rainbow's timing (never with reduced motion) pass; the story plays through in Chrome with sound off; screenshots of each day slide and of the office with the rainbow. [R19]

- [x] **T54. Fairer faults, the owl, and the wallpaper in play**
  Needs: T8, T19, T32. A run of mistakes costs one life at a time: after a costly mistake, faults in a row within 3 s are free (`FAULT_GRACE_MS` in `core/game.js`, design 7). The night's crow becomes a barn owl (`playOwl`, design 9), in the director, the captions, the Judge panel and the dev page. The office in play is papered with story slide 6's wallpaper, one tile for both (`WALLPAPER` in `office/drawings.js`, design 8), by night and by day. Its glows are sized from `--room-w`, never from a `calc()` of % and px, which Chrome drops with the whole wall (design 8). The window is larger and the codebook card a little smaller, clear of the lamp.
  Done when: unit and property tests pass (a fault costs a life exactly outside the grace, free faults are not counted, every horror effect has a sound, the wall text at 4.5:1 on the wallpaper, slide and office share the tile, no gradient sized by a mix of % and px); screenshots of the office at night, by day and at 360 px. [R5.4a, R6.1, R10.4, R11.4, R13.3]

- [x] **T55. The line moves for the wanted symbol**
  Needs: T5, T6. While a letter is sent, each press's dot/dash line moves 10% towards the symbol the letter needs next (`wantedSymbol`, `pressLine` and `meterFill` in `core/morse.js`, `expected` and `line` in `createPressReader`, a `line` for `hand.classify`, design 5). A near miss counts as the wanted symbol at once. The hold meter crosses its mark at the moved line, so the player is not shown it. Works in play and on the tutorial's letter sheet.
  Done when: unit and property tests pass (a press is moved only within 10% and only to the wanted symbol, a press clear of the line or off the letter's path is never moved, the meter is past the mark exactly for a dash). [R3.3c]

## Phase 8. The story across the three nights (28.11 to 30.11)

- [x] **T47. The story's telegrams**
  Needs: T41. Add the story's telegrams for Night Shift (design 6, step 4a): on Day 2 a message from VN, Mrs M. Vane's "IS HE WITH YOU" and the echo (Day 1's last telegram, Head Office's question to Vane, coming back from "Station 7" in the player's own hand); the echo's thought "That is the telegram I sent last night. In my hand. It sends just as I do."; Day 3 in a fixed order (design 6, step 4a): Mrs M. Vane's "HIS GOODNIGHT CAME TONIGHT STOP IS HE THERE", "WHO DO YOU WRITE TO" from "Station 7" in their own hand (with the operator's thought "It knows every telegram on this line, and still it has to ask. Has it ever had anyone?"), the order (a VN stand-in until T44), an ordinary telegram, and "I AM STILL HERE" to Mr E. Vane, a form to send in the operator's own hand (with the thought "That is my writing. I never wrote this."). Add `hand` to messages: VN's forms in a dark ink and played in Vane's slower, heavier hand by the sequencer, the operator's in the ink of the letter to Ada. Day Shift is unchanged.
  Done when: message tests pass for 1000 seeds (Day 2 has a VN message, Mrs Vane's and the echo, Day 3 has its fixed messages in order, Day Shift has none, the strange counts still hold, no telegram carries ADA); both inks pass the contrast test; screenshots of a VN form and a form in the operator's hand. [R20.2 to R20.5a, R6.3, R6.3a, R10.4]

- [x] **T48. The mornings: the flow and looking around**
  Needs: T10, T40, T43. Add the `morning` screen to `core/game.js` (design 4): the morning after a Night Shift day whose morning is built (`MORNINGS` in `story/arc.js`), skipped in Judge mode and with "Always skip the story"; the checkpoint after the morning. Build `core/morning.js` (looked-at marks, the riddle, solve, the cutscene once) and `office/morning.js` (the date card; story slide 6's office whole on screen, things as SVG buttons reachable with Tab, close-up cards, the number lock), and the cutscene through the story's slide player with a given slide list and no break-off. Judge: "Morning 1", and "Type the message" solves the riddle; `?morning=N` (and `&cutscene`) opens a morning straight away. Built with Morning 1's real content instead of a stand-in. The `epilogue` screen moves to T51, the word riddle, a morning's own scene and "Morning 2" to T50, the morning light to T53.
  Done when: unit and property tests pass (design 16: the morning only between Night Shift days, never replayed by "Restart this day", a riddle solves only with its answer, skip plays the cutscene); a morning plays through with the mouse and with the keyboard alone; screenshots of the morning office and a close-up. [R20.1, R20.6 to R20.8, R20.12 to R20.14, R9.3, R13.3a, R13.5]

- [x] **T49. Morning 1: Vane's desk**
  Needs: T48. The things and their close-ups from design 21 (the logbook, in which Vane finds the rules and loses the terms; coat, record (the whole phonograph clickable), calendar on its October sheet (its crosses coming apart, "Nov." and an arrow at the foot), the wall clock and its winding card (its case locked, its key slipped in at the log's last page, so the log is never passed by; "Turn the key" turns it in the keyhole and the door swings open), drawer, and the operator's thoughts on the galvanometer, the key, the sounder and the line, each close-up ending with the operator's own thought), the lock at 1411 (M.'s birthday: the log, the letter, the photograph behind the clock's card, and a nudge for each likely wrong guess) with Vane's notes inside (the rules, design 21), the cutscene slides (story slide 6's office for the night, `story/slides/logbook.js` and `label.js`) with their letter lines (a second letter to Ada, picking up where the first broke off: the night, then what the log says, short enough to fit under the picture). Morning 1's steps towards the end (design 21, the hints): the terms and Vane's questions about the world in the log ("It knew."), "I have no questions left." in his notes, the coat letter written rather than wired, and the letter going by post, not trusted to the wire. The story's letter writes a wrapped line row by row, never two rows at once (design 6, Story). Vane's notes on the wall are T52.
  Done when: Morning 1 plays through to Day 2; the clock opens only when the key from the log is turned in it (unit and property tests); screenshots of each close-up, the locked clock, the key turning and the door open, the log after the key is taken, the lit phonograph, the open drawer and both slides, and a wrapped letter line caught half written. [R20.9, R20.8, R20.2a, R17.1]

- [ ] **T50. Morning 2: mile nine** (if late, keep the note, the tape riddle and its slides, and draw the marsh plainer)
  Needs: T48, T49. Add `MORNINGS[2]` to `story/arc.js`; the flow then plays it after Night 2 by itself. A morning's own `scene` and opening `note` in `office/morning.js` (design 21): Vane's last note in the office window frame, "Follow him", then the causeway at mile nine (`story/slides/marsh.js`: the poles, the ninth pole with its mile post, the dyke, reeds, fog). The things and close-ups from design 21 (the mile post, his lantern, his boots, the page torn from his log beside the boots, his watch with "E. from M. Ever yours." in its lid, the linesman's test set), the riddle `kind: "word"` (read the tape's last answer with the codebook beside it and copy it out: ROOMS PIANIST, or PIANIST; nudges for the likely wrong copies), the Judge "Morning 2" button, and the cutscene slides `tape` and `dawn-letter.js` with their letter lines. Add "A musical ear an advantage." to the advert on story slide 3.
  Done when: Morning 2 plays through to Day 3 with the mouse and with the keyboard alone; unit tests pass (the word riddle solves only with its answer, case and spaces ignored; the nudges; the tape's dots and dashes spell the answer); screenshots of the note, the marsh, each close-up (the page by the boots too, design 21: it says "I think this is its home." and points at no question), the two slides and slide 3's advert. [R20.10, R20.12, R17.1]

- [x] **T51. The epilogue** (cut its slides if late)
  Needs: T44, T48. Add the `epilogue` screen to `core/game.js` (design 4) and the Judge "Epilogue" button. After the Day 3 dawn in Night Shift: three slides (`station` at dawn, `marsh`: mile nine mended on Mrs Vane's birthday, with the cross the operator made Vane, `printed`: the waltz in print, "Valse. For E. and M. Vane") with the end of the letter, written in the spring of 1904, a copy for Mrs Vane and one for Ada, then the closing notice. Reuse story slide 5 at dawn and Morning 2's marsh mended, through a slide's own `art` options. New: `story/slides/printed.js`, `EPILOGUE_SLIDES` in `story/arc.js`, `?epilogue`.
  Done when: the epilogue plays after Day 3 in Night Shift only (not with the story skipped), tested in `epilogue.test.js`; screenshots of each slide (86 to 89). [R20.11, R8.3]

- [x] **T52. Vane's notes on the wall and the letter on the desk**
  Needs: T32. Build `office/vane-notes.js` (design 8): a page torn from his logbook, pinned beside the codebook, with his rules (`VANE_NOTES` in `story/arc.js`) in his dark ink. It hangs from Day 2 in Night Shift, whether or not Morning 1 was played. A click enlarges it like the codebook; Esc or a click puts it back. In the one-column layout it sits under the codebook. His notes' fourth rule gains "It cannot lie." (design 21). Build `office/letter.js` (design 8): the operator's letter to Ada on the desk beside the key, "Dearest Ada," at its top in their ink, from Day 1 in Night Shift, also with the story skipped. In `story/arc.js`, his log's tests behind the rules (design 21, Morning 1): 14 Oct grows "I called it ten times more, to be sure. It answered every one.", a new 25 Oct entry (the blotter: "It knows only the wire."), and 26 Oct, later, asks what tomorrow brings ("NOT KNOWN, it said. That is the truth. No one knows.") instead of the time.
  Done when: tests pass (the notes shown only from Day 2 in Night Shift, his rules, the ink at 4.5:1 on the page; the letter only in Night Shift, from Day 1); screenshots of the notes on Day 2, enlarged, and at 360 px, and of the letter on the desk on Day 1; a screenshot of the log's close-up with eight entries at 1440 px and 360 px (if it does not fit, the 25 Oct entry folds into 24 Oct). [R20.9, R20.12, R20.15, R10.4]

- [ ] **T53. The office in morning light** (cut on 02.12.2026: the mornings stay at night)
  Needs: T48. A morning version of story slide 6 (`officeScene` with a `morning` option): a low grey sky, no sun, light rain and drops on the glass, the lamp out with a thread of smoke, the tea cold. `office/morning.js` uses it instead of the night slide; the things' areas stay the same.
  Done when: screenshots of the morning room at 1440 px and 360 px; the things still sit on their pictures. [R20.6]

- [x] **T59. The words of the order: Day 3's messages and the hints**
  Needs: T47, T52. Change Day 3 in Night Shift to the six fixed messages of design 6, step 4a: Mrs Vane's `s3-wife`, "HIS GOODNIGHT CAME TONIGHT STOP IS HE THERE" (as before); a doctor's telegram to send, `s3-home`, from "Dr Hollis" to "Miss R. Marsh, Kingsport", "MOTHER WILL FEEL BETTER AT HOME" (FEEL and HOME); "WHO DO YOU WRITE TO"; the order; `s3-love`, "ARRIVE TOMORROW STOP ALL MY LOVE" from "J. Finch" to "Miss E. Lark, Fenton", to send (TOMORROW and LOVE); "I AM STILL HERE". Day 3 in Night Shift now has six messages: replace `MESSAGES_PER_DAY` in `core/messages.js` with `messagesPerDay(day, mode)` and let `core/game.js` (`messageCount`), the HUD, the stats, the arrivals and the dawn read it; Day 1, Day 2 and Day Shift keep five. Give Day 3 in Night Shift 20 real minutes (`DAY_REAL_MINUTES` in `core/day-clock.js` by day and mode; Day Shift stays at 16), so the clock runs slower, with six arrivals from 22:00 to 04:00. `buildDay` picks nothing on Day 3 in Night Shift, and the length rules do not apply to it. Add `ORDER_WORDS` (the four words, their questions and their answers) and `keyWordsIn` to `core/message-pool.js`. Add the hedged rule to `VANE_NOTES` in `story/arc.js`, fourth of the five lines: "It feels something, I think. Ignored, the tapping sounds angry. Answered, it sounds curious. Perhaps that is only my nerves." (design 21, Vane's notes: `office/vane-notes.js` shows five lines and the last.) The log's TOMORROW entry is not changed. The page by the boots belongs to T50.
  Done when: message tests pass for 1000 seeds (Day 3 in Night Shift has its six in the fixed order; the four words are in the 2nd and the 5th and in no other form; no telegram carries ADA; Day 1, Day 2 and Day Shift still have five); the stats, the HUD and the dawn work with six (a Day 3 playthrough ends only after the sixth; Day 3 in Night Shift runs 20 minutes at 1x, Day Shift 16); `vane-notes.test.js` passes with the fifth line; both inks pass the contrast test; screenshots of the doctor's form, the sweetheart's form to send, and the notes on Day 2 with the new line (at 1440 px and 360 px). [R9.1a, R20.5, R20.9, R18.4]

- [x] **T60. The pile, the shining words and the list**
  Needs: T59, T44. Build `office/pile.js` and `office/order-list.js` (design 19). The pile of finished forms on the desk beside the spike, in Night Shift on every day, empty each day, inert before the sign and catching the light after it. A click opens the five forms of the day, laid out and readable, each word a button; the four key words shine alike with a slow wave (a steady underline with "Reduce flashing" or reduced motion); a click on a key word collects it, a click on another word only fades a faint underline. When all four are found, the list: two columns, word and question, in the run's seeded order; a click on a row asks "Ask it: ..." with the line "This might be the last question you ever ask." (the same on every row) and "Yes" and "No"; "No" returns with nothing marked. The sounder, the heartbeat and the waltz are muffled while the forms or the list are open (design 19, `muffle`). Mouse, tap and keyboard (Tab and Enter) all work; on a phone the forms scroll and the buttons are at least 44 px tall.
  Done when: unit and property tests pass (design 16: one form per finished message, empty on a new day, no click before the sign; exactly the four key words collect; the list only when all four are found, in the same order every time; "No" marks nothing); screenshots of the pile on Day 3 before and after the sign, the laid-out forms with the shining words, the list, and the confirm card, at 1440 px and 360 px, and with reduced motion. [R18.1a, R18.4]

- [x] **T61. Typing the question, the zoom and the answers**
  Needs: T60. In `director/order.js` and `core/game.js`, replace the free question with the picked one (design 19): "Yes" makes the question the message in hand, typed or keyed through the usual send path with expected letters, a wrong letter costing a life, no Enter and no Send button; the last right letter asks it. `office/order-card.js` shows the order above and the question's form below. The advert's tapping hushes while a key is down. After the last letter, input is locked and the room zooms onto the card (a cut with reduced motion); the thing answers on the card, in the player's hand, from `ORDER_WORDS` (NOT KNOWN, THE LINE, ANGRY STOP CURIOUS). Remove `answerFor`, `isAboutLove`, `inQuestion`, the ADA rule, `ORDER_SPACE`, `ORDER_CLEAR`, `ORDER_SEND`, the Send button and the 20 s and 90 s thoughts with the light on "Dearest Ada,". Game over in the order plays as ever, and "Restart this day" restarts Day 3 from its first message; in Judge mode only it also offers "Ask again", which returns to the list with the lives the player had at the sign.
  Done when: unit and property tests pass (design 16: the question typed is the one picked, only its last right letter sends it, a wrong letter costs one life, the pressure never falls, nothing changes with time alone after the sign, "Restart this day" restarts Day 3 and "Ask again" lands at the list with the words found and the lives of the sign); the order plays through in Chrome with sound off; screenshots of the typing, the zoom, and each of the three answers on the card. [R18.3, R18.4a, R18.5]

- [x] **T62. The two endings, the retry and the Judge chapter**
  Needs: T61, T38, T56. After a wrong question: two seconds of silence, then "I TAKE YOU WITH ME STOP YOU ARE MINE NOW" on the card, heavy and slow, the sounder racing, the lamp out, the figure coming in, black, and the `orderLost` notice from Head Office, "WHY HAVE YOU NOT REPORTED", with "Restart this day" (Day 3 from its first message) and "Back to the start", and in Judge mode only "Ask again" (back to the list, all four found, nothing marked, lives as at the sign); the run is not counted. After LOVE: the failed answers (Vane's goodnight, Mrs Vane's question, `s3-love`), the zoom easing out, Vane's last telegram, the dawn and the epilogue, as T44. Captions for the new sounds. The Judge chapter "Night 3: the order" starts Day 3 on its first message, nothing skipped for the judge; "Skip" counts a message as done and puts its form on the pile; "Do it for me" types the picked question; the last life holds. Update the screenshot script.
  Done when: unit and property tests pass (any word but LOVE ends in `orderLost`, LOVE ends in Vane's telegram and the dawn; "Ask again" returns to the same list; the lost run is not counted; at most once a run, Night Shift only); both endings play through in Chrome with sound off, and in Judge mode; screenshots of "I TAKE YOU WITH ME STOP YOU ARE MINE NOW", the lost notice, the failed love answers with the struck signatures, and Vane's last telegram. [R18.6, R18.7, R18.8, R18.9]

## Phase 6. Finish (29.11 to 01.12)

- [x] **T58. Morning fixes: no skipping, and the right buttons**
  Needs: T48, T50. Take out "Go back to bed" and "Walk back", which skipped the riddle. Once the clock's key is turned, "Turn the key" stays gone, also on a second look (`morningCloseUp` in `office/morning.js`). 1901 loses its nudge ("That is the year."): it gave away that the photograph was the clue. The drawer's lock gets "Go back" beside "Pull the drawer". On the marsh a card closes with "Go back" (`close` in `MORNINGS[2]`), not "Put it back", which sounded as if the scrap just taken went back.
  Done when: tests pass (no morning has a skip; "Turn the key" only while locked with the key in hand; the lock's "Go back"; 1901 gets a plain thought; Morning 2's `close`); screenshots of Morning 1's room, the opened clock and the lock, and of the broken pole after its scrap is taken. [R20.8, R20.9, R20.10]

- [x] **T57. One calendar on the wall at night**
  Needs: T45, T48. Story slide 6 and Morning 1 show Mr Vane's October sheet, but the Night Shift office showed a clean November sheet. Put the sheet in one place (`VANE_CALENDAR` in `story/arc.js`) and hang it in the Night Shift office every night (`calendarFor(mode, day)` in `office/room.js`). Day Shift keeps November, crossed off up to the day before.
  Done when: a test checks that the Night Shift office, story slide 6 and Morning 1 draw the same sheet on every night, and Day Shift the November one; screenshots of the office on Night 1 and in Day Shift. [R9.8, R20.9]

- [x] **T56. A simpler Judge panel**
  Needs: T24, T42. The panel is for judges, not for debugging (design 13). Keep the chapters in story order (the story, Nights 1 to 3, the mornings, the dawn, the epilogue, game over) and four buttons: "Do it for me" (at x2), "Skip", "Make a mistake" and the "Deep night" switch. Lives always fall but the last one holds. Remove the lives buttons, the infinite switch, the mode switch, the scare dial, the effect and omen buttons, "Show stats", "Show a thought", "Captions on", "Type the letter", the demo reel, auto-play and the speed switch. The welcome card offers "Start with the story" and "Pick a chapter". The panel and the welcome card are printed company cards like the start card; the running order folds to the open chapter, clear of the codebook. A chapter opens at once from anywhere (the slides, a morning, the game over), and "Skip" ends a slide show.
  Done when: unit tests pass (the panel holds only these controls, each chapter lands where it says); screenshots of the welcome card (also at 390 px), the panel, Deep night with lives lost, and a jump from the story, a cutscene and the epilogue. [R13.2 to R13.4, R13.6, R18.9]

- [ ] **T63. Judge desk tools that say what they do**
  Needs: T56. Judges could not tell "Do it for me" from "Skip", and "Deep night" was a mystery. Take out "Deep night" (keep `?dread=` for screenshots). Show a desk tool only where it does something, named for what it does there (`deskTools` in `judge/judge.js`, from `ctx.view()`): "Send it for me" / "Receive it for me" ("Sending…" or "Receiving…" while it plays), "Mark as done" (`JUDGE_FINISH`: the form written out and stamped, and the next one comes by itself; no buttons while the stamp comes down), "Bring the next telegram" with the desk empty, "Skip to dawn" once the night's work is done (its own numbers; both start the clock, so a night worked only with the panel still reaches the dawn), "Skip the story" / "the epilogue" / "the scene" in a slide show, "Solve the riddle" in a morning, "Make a mistake", "Skip to the last puzzle" on Night 3 before the sign (`JUDGE_ORDER { step: 'sign' }`), "Ask the right question" from the sign until a question is on the desk, "Skip to the notice" and "Ask again" while a wrong question's end plays, and "Open the forms" while the order's sign is up (the pile swells and flares, then opens). The welcome card is two short lines (the game and its keys; what the panel can do, lives and where the accessibility settings are). The "Dawn" chapter goes (`?dawn` stays for checks). The running order is always open and its tick follows the game; the welcome card offers "Start from the beginning" and every chapter in place. The dark from the corners keeps the order's pools of light, and the finished forms hang on a nail on the wall beside Vane's notes instead of lying in the desk's corner under the order card, so they show at one life. On an upright phone, where the card covers the wall, the forms come up by themselves once the sign's ASK NOW has been tapped out, and neither they nor the list can be put back. The sign opens with ASK NOW, tapped once, before the advertisement, so the player knows a question is wanted now; the forms catch the light then. The list is titled "What shall I ask it?".
  Done when: unit tests pass (the labels per screen; Mark as done leaves the form on the desk for its stamp; a shown button changes the game and a hidden one would not); screenshots of the panel on a sent and a received telegram, in a morning and in the story. [R13.3, R13.4]

- [ ] **T64. Two tutorials: sending and receiving**
  Needs: T16, T63. The receiving sheet leaves the tutorial, which keeps dot, dash, letter and the dial, and becomes a tutorial of its own before Day 2 (`RECEIVE_SHEETS` in `core/tutorial.js`): E, T and A by ear (a dot, a dash, then both; each typed, with a "Replay" button, as on the desk), then Replay itself (three a message at night, free after a wrong letter or a long silence), passed by pressing Replay. Phone wording for both sheets. The setting splits: `tutorial` (sending, "Ask on start") and `tutorialReceive` ("Ask on Day 2"), each in Options, each set to "Never" only by its own dialog or its own end; a save without `tutorialReceive` takes `tutorial`'s value. Before Day 2 the dialog asks "Learn to receive?". In Judge mode neither asks and neither is a chapter: every time a judge comes to Night 1 or Night 2 (its chapter, the story, or Morning 1), its tutorial plays, with "Skip the tutorial" on the desk and the tick on its night, then the day's card; "Never" in Options turns it off for the visit (a judge visit starts with both on). Nothing is saved. The welcome card loses the keys line.
  Done when: unit tests pass (each tutorial's sheets and checks; each setting changed only by its own tutorial; an old save's "Never" covers both; the receiving dialog before Day 2 in both modes, not after "Restart this day"; Judge plays each tutorial every time, then the day's card, unless set to "Never" in Options); screenshots of both receiving sheets, also at 390 px. [R2, R10.1a, R13.5, R13.6, R15.1]

- [ ] **T28. Full test run and bug fixes**
  Needs: T1 to T27 (those not cut). Run all unit and property tests, then `docs/test-checklist.md` in Chrome, Firefox, Safari and Edge.
  Done when: all tests pass and every checklist item is ticked or has an issue. [R11.3, R15.6]

- [ ] **T29. Statistics and polish pass**
  Needs: T13. Check wording of every screen, game-over feel, galvanometer tremble, flicker strength, and Day 1 calm start.
  Done when: one full play in each mode feels right to the team. [R6.7, R8]
  Fixed so far:
  - "THE LINE IS DEAD" is typed where it stays; it no longer jumps up when the dismissal notice shows. [R5.5, design 4]
  - The dots and dashes of "THE LINE IS DEAD" show under each letter as the sounder taps them. [R5.5, design 4]

- [ ] **T30. Publish and repository**
  Needs: T28. Build `dist/index.html` (with its tab icon, an inline SVG: done), publish to a public link, write the README (problem, audience, how to play, how to open Judge mode), confirm the license and that `.kiro/` is committed.
  Done when: the public link opens with one click on a clean browser; the repository is public. [R14.1 to R14.3]

- [ ] **T31. Video script and recording**
  Needs: T24, T30. Update `.kiro/video-script.md` to 3 minutes: problem, who it is for, demo using the Judge chapters, why it matters. Record and upload.
  Done when: a video of 3 minutes or less shows the game working from start to finish. [R14.4]

## Requirement coverage

| Req | Tasks |
|---|---|
| R1 | T10, T11, T39 |
| R2 | T16, T33 |
| R3 | T5, T6, T12, T33, T34, T55 |
| R4 | T13, T14, T34 |
| R5 | T8, T10, T13, T34, T38, T54 |
| R6 | T17, T18, T19, T20, T22, T36, T37, T47, T54 |
| R7 | T2, T8, T10, T13, T18, T23, T32, T43 |
| R8 | T9, T13, T38, T51 |
| R9 | T7, T10, T15, T35, T38, T41, T45, T48, T57 |
| R10 | T11, T22, T25, T36, T39, T47, T52, T54 |
| R11 | T1, T28, T32, T39, T54 |
| R12 | T7, T20, T21, T41 |
| R13 | T24, T42, T48, T54, T56, T63 |
| R14 | T1, T30, T31 |
| R15 | T27 |
| R16 | (Dropped) |
| R17 | T40, T49, T50 |
| R18 | T44, T56, T59, T60, T61, T62 |
| R19 | T46 |
| R20 | T44, T47, T48, T49, T50, T51, T52, T53 (cut), T57, T58, T59 |
