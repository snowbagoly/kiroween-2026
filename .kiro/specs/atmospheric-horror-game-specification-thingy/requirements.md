# Requirements: Night Shift -- 1903 (Telegraph Operator Game)

## Introduction

"Night Shift" is a single-page browser game. The year is 1903. The player is a pianist whose dance hall has closed for the winter, and who has taken the night post at Station 7 of the Marsh & Western Telegraph Co., a lone relay station on an autumn marsh. They tap the space bar to send Morse code, and later decode Morse they receive. The game has two modes: Night Shift (default) and Day Shift. Over the three nights of Night Shift the player finds out what happened to the operator before them, and why they were brought here (R20). It also has a Kiroween Judge mode (R13) for quick demos. All visuals are SVG/CSS and all audio is synthesized with the Web Audio API. The game loads nothing from other sites (R11).

## Glossary

- **Hand**: How long the player's own dots and dashes are. The system learns it from the player's recent presses (R3.3). A new player starts with a dot of 120 ms and a dash of 360 ms.
- **Dot / Dash**: A press shorter than the threshold is a dot, and a press as long or longer is a dash. The threshold sits halfway between the player's typical dot and dash (240 ms for a new player).
- **Letter gap**: Silence that ends the current letter. It is 6 Morse units of the player's hand (720 ms for a new player), and never shorter than 450 ms or longer than 1600 ms.
- **Spaces**: Spaces between words are never sent or played. The player sends and hears only letters. The system skips spaces on its own when it shows the target text.
- **Office**: The telegraph office at night, where the game is played (R18). It has a left wall, a centre and a right wall.
- **Codebook**: The Morse chart (A to Z with the dots and dashes of each letter), pinned up on the office's left wall.
- **HUD** (heads-up display): The information that stays on screen during play: the galvanometer for lives, the mode label, the codebook, and the Options button.
- **Life**: One unit of the player's health. The player starts each day with 10 lives (maximum 10).
- **Night Shift / Day Shift**: The two game modes. Night Shift has scares and strange messages. Day Shift is calm, with no scares.
- **Horror effects**: Scary sounds, strange message text, the light stuttering, the dark closing in, omens, and the figure.
- **Company notice**: A printed Marsh & Western form, used for the end of a day, the game over and the closing screen.
- **Game clock**: The office's time, from 22:00. It runs in real time while the player works (R9.7). The day always ends at 06:00.
- **Spike**: The spike on the desk where telegrams that arrive while the player is busy wait, shown as forms stacked under the current one.
- **Vane**: Mr E. Vane, the operator before the player, who is missing. His wife is Mrs M. (Maud) Vane. On the line he signs "VN".
- **Ada**: The operator's sister, to whom they write the letters under the story's slides (R17.1). They write to her by post, never by wire, so the thing on the line knows nothing of her. She is what the operator has and the thing never will: someone to love (R20.2).
- **Morning**: The scene between two nights in Night Shift, in the office by grey daylight, where the player looks around and solves one small riddle (R20.6).
- **The operator's own hand**: Their handwriting, the same as in the letter to Ada (R17.1), and, on the sounder, their learned hand (R3.3).

## Requirements

### R1. Start screen and mode choice
**User story:** As a player, I want to pick Night Shift or Day Shift mode before I play, so the game fits my mood.

Acceptance criteria:
1. WHEN the game loads THEN the system SHALL show the start screen: a printed company card over the empty office (lamp lit, rain on the window, the coat on the hook, the chair pushed back, the clock at one minute to ten, the record still), dimmed and drifting slowly from side to side. The card SHALL show "Marsh & Western Telegraph Co.", the game's name ("Night Shift"), "Station 7" and a duty roster with one row per day, the current day marked in pencil. It SHALL be there from the first paint, with no fade in.
1a. The card SHALL hold the "Night Shift" and "Day Shift" buttons, each with a short line under it ("A haunted post after dark" and "A peaceful post, no hurry"), and the "Kiroween Judge" (R13) button. The system SHALL also show a small Options button in the upper right corner. The Options button SHALL stay in the upper right corner on every screen, including during play, and opens the one Options menu.
2. WHEN the player picks a mode THEN the system SHALL remember it for the rest of the session and show it on the HUD.
3. WHEN the start screen is shown THEN the system SHALL NOT play any sound until the player clicks or presses a key (browser audio rules). After that it SHALL play the office's sounds (muffled wind and rain, the wires singing, the room tone). The record SHALL stay silent until the operator sits down at the desk.
4. The system SHALL offer an "End game" button in the Options menu. WHEN the player clicks it THEN the system SHALL ask "End your game? Your current run will be lost." and, on confirm, stop all sound, discard the current run, and return to the start screen, where the player can choose Night Shift or Day Shift again.
5. Night Shift and Day Shift SHALL be separate games: each mode keeps its own best stats. Every new game in either mode SHALL start at Day 1.
6. The system SHALL change mode only from the start screen. It SHALL NOT offer mode switching during a run, and "End game" SHALL be the only way to leave a run early.

### R2. Tutorial
**User story:** As a new player, I want a short guided lesson, so I can learn Morse and the controls.

Acceptance criteria:
1. The system SHALL keep a "Start with tutorial" setting in localStorage with two values: "Ask on start" and "Never". The default is "Ask on start".
1a. WHEN the player picks a mode, the story (R17) is over or skipped, and the setting is "Ask on start" THEN the system SHALL show a dialog "Start with the tutorial?" with three buttons: "Start tutorial", "Not now", and "Never". The dialog SHALL appear on the first game, and on every later game until the player picks "Never" or finishes or skips the tutorial.
1b. WHEN the player picks "Start tutorial" THEN the system SHALL run the tutorial, then go to Day 1. WHEN the player picks "Not now" THEN the system SHALL go straight to Day 1 and keep the setting at "Ask on start". WHEN the player picks "Never" THEN the system SHALL go straight to Day 1 and set the setting to "Never".
1c. WHEN the setting is "Never" THEN the system SHALL go straight to Day 1 with no dialog.
1d. WHEN the tutorial is finished or skipped THEN the system SHALL set the setting to "Never", so the dialog does not appear again. The player can change it back to "Ask on start" in the Options menu.
1e. The dialog SHALL be keyboard-reachable (Tab and Enter), SHALL play no sound, and SHALL show no horror effects.
2. The tutorial SHALL be part of the story. The new operator finds a stack of handwritten instruction sheets on the desk and reads them one by one. Each sheet is one step, and the sheets SHALL teach, in order: (a) tap Space for a dot, (b) hold Space for a dash, (c) pause for a letter gap, (d) the lives display (the galvanometer), (e) how receiving works.
3. WHILE a sheet is active THEN the system SHALL show it on the desk as paper with the step text, with the codebook (see R3.1a) in view, and the hold meter (a live indicator of the current press length, with the learned threshold marked). The operator MAY add a short thought about the sheet (see R12).
4. WHEN the player completes a step correctly THEN the system SHALL put that sheet aside and show the next sheet. WHEN they fail it THEN the system SHALL keep the same sheet and let the player try again without removing a life.
5. WHILE the tutorial runs THEN the system SHALL show a visible "Skip tutorial" button (worded in the story, for example "Put the sheets away").
6. The tutorial SHALL work the same in Night Shift and Day Shift mode, with no horror effects in the tutorial.
7. The tutorial's presses SHALL teach the hand (R3.3) like any other presses.

### R3. Sending Morse (Day 1 and send messages on Day 3)
**User story:** As an operator, I want to send messages by tapping Space, so I can do my job.

Acceptance criteria:
1. WHEN a message is given THEN the system SHALL show it as a handwritten telegram form from the Marsh & Western Telegraph Co., lying on the desk, and highlight the letter to send next. Words on the form SHALL NOT break across lines. The system SHALL NOT show the Morse pattern of the letter beneath the text.
1a. The system SHALL show the codebook on the office's left wall at all times during play, in Night Shift and Day Shift. It is the player's only help for finding a pattern. Clicking it SHALL enlarge it, and clicking again SHALL put it back.
2. WHEN the player holds Space THEN the system SHALL play a telegraph tone for as long as the key is down and animate the telegraph key, whose silver contacts spark faintly on each press.
3. WHEN a press ends THEN the system SHALL classify it as dot or dash with the threshold of the player's hand. The system SHALL learn the hand from the player's last 20 presses: it splits them into a short and a long group at the point that separates them best, and takes each group's median as the typical dot and dash. WHEN the two groups are less than 1.8 times apart THEN it SHALL treat the presses as one kind and update only the symbol they resemble.
3a. The system SHALL save the learned hand in localStorage, so it carries over between visits. The Options menu SHALL offer "Forget my hand", which goes back to a new player's hand.
3c. WHILE the player sends a letter THEN the system SHALL move the dot/dash threshold for each press by 10% towards the symbol the letter needs next: earlier when it needs a dash, later when it needs a dot. A press that lands this close on the wrong side SHALL count as the wanted symbol at once, on the tape and the hold meter. The hold meter SHALL cross its mark exactly where the press becomes a dash, so the player never sees the threshold move. A press further from the threshold SHALL never be changed, the threshold SHALL NOT move once the letter is off its pattern, and the hand SHALL still learn from the press as it was.
3b. The system SHALL show the player's speed in words per minute, worked out from the hand (at n words per minute a dot lasts 1200 / n ms).
4. WHEN a letter gap passes THEN the system SHALL decode the entered pattern and compare it to the expected letter.
4a. The system SHALL draw each press on a paper tape on the desk as a dot or dash, and pencil the decoded letter under each letter's group (a red "?" if the pattern is not a letter). Backspace SHALL tear off the tape.
5. WHEN the letter is right THEN the system SHALL mark it as sent (it fades on the form) and move to the next letter.
6. WHEN the letter is wrong THEN the system SHALL remove one life, strike the letter through in red on the tape, add a red tally mark on the form, and let the player retry the same letter.
7. WHEN the last letter of a message is sent THEN the system SHALL stamp the form "SENT" with the game clock's time, and the next form SHALL slide in.
8. The system SHALL ignore key repeat events while Space is held.

### R4. Receiving Morse (Day 2 and receive messages on Day 3)
**User story:** As an operator, I want to decode incoming beeps one letter at a time and type them, so I can read messages from the other station.

Acceptance criteria:
1. WHEN a received message starts THEN the system SHALL play its letters as tones (dot 120 ms, dash 360 ms, 120 ms between symbols, 360 ms between letters when the next letter follows at once; spaces between words are skipped). The system SHALL also show a telegraph sounder (a small clicker with a moving arm) on the desk. The arm SHALL drop when each tone starts and lift when it ends, in sync with the tones, and SHALL make a short "click" on the way down and a "clack" on the way up.
2. The system SHALL play a received message one letter at a time. WHEN a letter has been played THEN the system SHALL wait for the player to type that letter with the keyboard (or the on-screen keyboard, R15). The system SHALL show the message as a row of blanks on an empty telegram form, one per letter, and fill in each letter the player gets right.
2a. WHILE the current letter's signal has not been played once THEN the system SHALL ignore typed letters: they are not shown, not counted as mistakes and cost no life. This stops the player from typing ahead by guessing the word.
3. WHEN the player types the right letter THEN the system SHALL fill it in and, after a short pause, play the next letter. Typing is not case-sensitive. The system SHALL need no Enter key.
4. WHEN the player types a wrong letter THEN the system SHALL remove one life, show the mistake, and play the same letter again so the player can retry it.
5. The system SHALL offer a "Replay" button that plays the current letter again, limited to 3 replays per message in Night Shift mode and unlimited in Day Shift mode. A replay after a mistake (R4.4) SHALL NOT count.
5a. WHILE the player has not typed the letter, the system SHALL NOT play the next one. WHEN 15 seconds pass without input THEN the system SHALL replay the current letter once, without removing a life.
5b. WHEN the last letter is typed correctly THEN the system SHALL stamp the form "RECEIVED" with the game clock's time, and the next form SHALL slide in.
6. WHEN Day 2 starts THEN the system SHALL show a short intro explaining that the player now receives.

### R5. Lives
**User story:** As a player, I want to see how many chances I have left and earn them back.

Acceptance criteria:
1. The system SHALL start each day with 10 lives and show them on the HUD at all times as one galvanometer on the office's right wall: a wooden board with a knot in the grain, a brass bezel with screws, a yellowed enamel dial behind glass, a thin black needle with a shadow, and 10 marked steps. The needle at the top step means 10 lives, and at the bottom step means 1 life. The dial's lower end is a red zone. A needle that falls out of the last step means 0 lives.
2. WHEN a life is lost THEN the system SHALL swing the needle down by one step with a springy animation and a dull "tock" as it jolts in its case. The needle SHALL tremble more as it gets closer to the red zone.
3. WHEN a life is refilled THEN the system SHALL swing the needle up by one step with a short animation.
4. WHEN the player finishes 3 messages in a row with no mistakes THEN the system SHALL refill one life, up to the maximum of 10.
4a. A run of mistakes SHALL cost only one life at a time: WHEN a mistake costs a life THEN further mistakes in a row within the next 3 seconds SHALL still show (a received letter plays again, R4.4) but SHALL cost no life and SHALL NOT count in the statistics. A right letter ends the run. After the 3 seconds, the next mistake costs a life again. Lives lost to idling and the late drain (R9.7f, R9.7h) are not affected.
5. WHEN lives reach 0 in Night Shift mode THEN the line SHALL snap (about 2 seconds): a loud electrical crack and a low thump with a white flash, the room jolts, the needle is flung against its zero stop with a hard "tock", the sounder jams into one long tone, and the light stutters, each dip darker and quicker. In the last flash a tall, thin figure SHALL stand in the room in front of the key. Then the system SHALL cut all sound and light at once. In the dark and silence, the sounder SHALL tap out "THE LINE IS DEAD" in the player's own hand, each letter appearing on screen as it is tapped. Then it SHALL show a dismissal telegram (a company notice) with the day's results and two buttons: "Restart this day" and "Main menu". A key press or click during the tapping SHALL skip to the telegram.
6. WHEN lives reach 0 in Day Shift mode THEN the system SHALL show a company telegram, calm: no snap, no flash, no figure and no dark. The operator is not dismissed but sent on a rest: the title is "A rest is ordered" and it reads "TOO MANY ERRORS ON THE LINE AT <time> STOP / TAKE A WEEK AT THE SEASIDE STOP / STATION 7 WILL KEEP". When 18:00 comes with telegrams left it reads "RELIEF OPERATOR ARRIVED 18:00 STOP / YOU LOOK TIRED STOP / TAKE A FEW DAYS BY THE SEA". The buttons are the same as R5.5.
6a. Each day start is a checkpoint. WHEN the player picks "Restart this day" THEN the system SHALL start the same day again from its first message with 10 lives and that day's statistics reset. Earlier days and their statistics SHALL stay as they were. WHEN the player picks "Main menu" THEN the system SHALL return to the start screen.
6b. The checkpoint SHALL last only while the page stays open. Reloading the page SHALL discard the run (see Out of scope).
7. The galvanometer SHALL carry a hidden text label (for example "3 of 10 lives") that only screen readers read. It SHALL NOT be visible on screen.
8. The Options menu SHALL have a "Show lives as a number" setting, off by default. WHEN it is on THEN the system SHALL show the number (for example "3 / 10") next to the galvanometer.

### R6. Night Shift atmosphere (Night Shift mode only)
**User story:** As a player, I want to feel uneasy, so the game feels like a horror story.

Acceptance criteria:
1. WHILE in Night Shift mode THEN the system SHALL play the office's sounds (rain against the window, wind, the wires singing, the room tone of rumble and mains hum), plus random one-shot sounds: thunder, a barn owl screeching out on the marsh, and knocking. The knocking SHALL sound like knuckles on a wooden door, firm and clear, not a dull thud, and SHALL come only now and then: never twice within 90 seconds, and less often than thunder or the owl. Every knock in the game SHALL be the same door knock. (Not a crow: crows roost and keep quiet after dark. The crows call only at dusk, in the story. No distant scream: it sounded false, and it broke into listening to received letters.)
2. WHILE in Night Shift mode THEN the music SHALL be the station's phonograph, heard from the next room, playing a waltz in E♭ minor on piano and reed organ through a period phonograph sound (needle noise, crackle, warp). It is the waltz the operator wrote years ago (R17). The key's tone SHALL be tuned to the music's key.
3. WHILE in Night Shift mode THEN some messages SHALL contain strange text (for example "IT IS IN THE WIRES", "DO NOT ANSWER") mixed with normal work messages. Day 1 SHALL have normal messages only, except the last (5th) message, which SHALL be strange. Day 2 SHALL have at least 2 strange messages out of 5.
3a. The last message of Day 1 SHALL be a fixed telegram from Head Office to "Mr E. Vane, Station 7": "WHY HAVE YOU NOT REPORTED". Vane is the missing operator. The strange messages MAY also include his wife ("HAS MY HUSBAND BEEN MOVED") and telegrams in his hand (for example "DO NOT ANSWER IT", "IT LEARNS YOUR HAND"). The story's telegrams on Day 2 and Day 3 are set out in R20.
4. WHEN a mistake happens THEN the line SHALL spit (a stutter of crackle on the sounder, the needle jolting, and a low sour swell), the light SHALL stutter, and the rest of the room SHALL dim for a moment, leaving the galvanometer lit. All of it SHALL get stronger the fewer lives are left. Below 7 lives a sour drone and the dark closing in from the corners SHALL join, for as long as lives stay that low. Below 5 lives the line SHALL repeat the wrong letter back faintly, in the operator's own hand. Below 3 lives the light SHALL go out after the stutter, and something SHALL knock three times on the wall behind the operator.
4a. WHEN lives first fall to 7, 5 and 3 in a day THEN the system SHALL play one omen not yet seen that day, a few seconds later and in a quiet moment: the lamp's flame sinks and burns blue, the air goes heavy (sounds sink away as if under water, the record drags flat), or the record sticks in its groove. The order SHALL be random.
4b. WHEN lives fall to 1 THEN the system SHALL play the last warning: the galvanometer's glass cracks while the room is dim around it, the light stutters out, something knocks three times behind the operator, and as the light snaps back the tall figure is reflected in the window's dark glass, standing behind the operator's chair. It is gone in the next stutter. The crack SHALL stay until the day ends.
4c. Nothing that happens on a mistake SHALL change the key, the tape, the codebook or the form, so it never misleads the player about the work.
5. The system SHALL fire a random effect no more often than once every 8 seconds, and never while the player is holding Space or keying a letter.
6. The system SHALL provide a "Reduce flashing" setting: the light's stutters become a soft dimming, there is no white flash when the line snaps, and the lamp and the dead line's letters stop flickering.
7. Night Shift SHALL build over the days, and through each day. As the game clock moves on, the light stutters more, wind gusts against the window, a second hum throbs against the mains, the record wobbles and sags, the sounder clicks once by itself with the needle twitching. Day 1 and Day 2 use the effects at a lower rate, and Day 1 starts calm. WHEN Day 3 runs in Night Shift mode THEN the system SHALL use the full set of effects from the start of the day: every dread effect at full strength from 22:00, every effect type enabled, the random-effect gap shortened to 4 seconds, and at least 3 of 5 messages strange.
8. The system SHALL provide separate volume sliders for music and effects, a mute button, and a "Music" on/off switch.

### R7. Day Shift mode
**User story:** As a player, I want a calm version, so I can just practise typing Morse.

Acceptance criteria:
1. WHILE in Day Shift mode THEN the system SHALL NOT play horror sounds, strange messages, flicker, or static.
2. WHILE in Day Shift mode THEN the system SHALL use only normal work messages and a warm colour palette.
2a. Day Shift SHALL be played in the same office by day: the window shows the marsh in daylight with clouds drifting, sunlight falls through the panes onto the desk with dust in the beam, and the lamp is not lit. Now and then a bird flies past the window, never while a letter is keyed or sounding and never with reduced motion. The shift runs 10:00 to 18:00 on the wall clock. The telegram form with its SENT/RECEIVED stamp, the paper tape and the codebook are the same as at night. The start screen, the company notices and the story are shared with Night Shift.
3. WHILE in Day Shift mode THEN the system SHALL play the Night Shift waltz in a major key on a synthesized piano, calm and glad, with birdsong, and a mute button. Night Shift and Day Shift SHALL have different music.
4. WHEN a day ends in Day Shift mode THEN the system SHALL show a statistics screen (see R8).
5. Lives SHALL work exactly as in Night Shift mode (R5): mistakes cost lives, clean streaks refill them, and 0 lives ends the game.

### R8. Statistics
**User story:** As a player, I want to see how well I did.

Acceptance criteria:
1. WHEN a day ends (both modes) THEN the system SHALL show, on a company notice ("SHIFT ENDED 06:00 STOP / RELIEF OPERATOR ARRIVED / REPORT AGAIN 22:00 TOMORROW"): messages completed, letters correct, mistakes, accuracy %, average speed in words per minute, lives left, and longest streak without a mistake.
2. The system SHALL give a rank of "Apprentice", "Operator", or "Master" based on both accuracy and speed. The system SHALL work out an accuracy rank (below 70% Apprentice, 70% to 94% Operator, 95% or more Master) and a speed rank (below 3 words per minute Apprentice, 3 to 5.9 Operator, 6 or more Master), and the final rank SHALL be the lower of the two.
3. WHEN the player clicks "Next day" THEN the system SHALL start the next day (in Night Shift, after the morning, R20.6); after Day 3 it SHALL show a closing screen, also as a company notice (in Night Shift, after the epilogue, R20.11).
4. The system SHALL save the best stats per mode in localStorage.

### R9. Days and progression
Acceptance criteria:
1. The game SHALL have 3 days: Day 1 is sending only, Day 2 is receiving only, Day 3 mixes sending and receiving.
2. Each day SHALL have 5 messages in a mixed order of length: short and long messages SHALL NOT be sorted, so the player may get a long message first, then a short one, then a longer one. Each day SHALL include at least one short message (up to 10 letters) and at least one long message (20 letters or more). The last two messages of a day SHALL NOT be long, so the long work comes early and the last minutes before 06:00 stay fair.
2a. On Day 1 the first message SHALL be short, and no message SHALL take more than two lines on the telegram form. On Day 3 the messages SHALL be a random mix of "send" and "receive", with at least 2 of each.
3. WHEN a day ends without game over THEN the system SHALL start the next day after the player clicks "Next day". In Night Shift the morning (R20.6) SHALL come between the two.
4. The system SHALL always start a new game at Day 1 and SHALL NOT offer a day picker in normal play. After game over, the player can only restart the current day (R5.6a) or go to the main menu.
5. WHEN Day 3 starts THEN the system SHALL show a short intro explaining that the player now both sends and receives.
6. Lives SHALL reset to 10 at the start of each day.
7. Each day SHALL run from 22:00 on the game clock, which runs in real time. The wall clock's hands SHALL show it.
7a. The clock SHALL start with the player's first press of the key (or first typed letter) of the day, and SHALL stop while the game is held (R10.1b).
7b. Each day SHALL have its own real length at normal clock speed (to start with: Day 1 10 minutes, Day 2 16 minutes, Day 3 16 minutes; tuned in playtesting). Its 5 messages SHALL be handed in at set times between 22:00 and 04:00, each with a ring of the counter bell.
7c. WHEN a message is handed in while the player is busy THEN it SHALL wait on the spike. WHEN a message is done and one is waiting THEN the next SHALL slide in at once.
7d. WHILE no message is waiting THEN the clock SHALL run 4 times faster. WHEN all 5 messages are done THEN it SHALL run 6 times faster to 06:00, leaving a last quiet stretch of about 10 to 15 seconds before dawn.
7e. The day SHALL always end at 06:00 on the game clock. WHEN all 5 messages are done before 06:00 THEN the clock SHALL run on to 06:00 and the day SHALL end with the dawn (R9.9) and the end-of-day notice (R8.1).
7f. In Night Shift, WHILE a message to send is in hand and the player has not pressed the key for 6 seconds THEN the system SHALL remove one life, and one more every 17 seconds after that, until the player acts. The idle time SHALL only count once the player has started the day. Day Shift SHALL NOT remove lives for idling, and received messages SHALL NOT count as idling, since the player has to wait for each signal.
7g. WHEN the clock reaches 06:00 and a message is still in hand or on the spike THEN the player SHALL lose the day, the same as losing all lives: in Night Shift the game over of R5.5 plays; in Day Shift the calm game over of R5.6 shows. The dismissal telegram SHALL say why ("RELIEF OPERATOR ARRIVED / TELEGRAMS NOT SENT STOP") and SHALL offer the same buttons as R5.5 and R5.6.
7h. In Night Shift, WHILE the clock is past 04:00 and a message is still not done THEN the system SHALL remove one life every 20 seconds of real time, even with no mistakes. From 05:00 it SHALL be every 10 seconds. Each loss SHALL play like a mistake (R6.4). Day Shift SHALL NOT do this.
8. WHEN each day starts THEN the system SHALL show a title card with the day and, under it, its date in November 1903 (for example "Day 1", then "Wednesday, 4 November 1903"), in both modes. In Day Shift the calendar on the office wall SHALL be on its November sheet, crossed off up to the day before. In Night Shift it SHALL be Mr Vane's October sheet every night, the same one Morning 1 looks at (R20.9): he never turned it.
9. WHEN the last message of a day is done in Night Shift mode THEN the system SHALL play the dawn: the window's sky turns pale, a soft shaft of light slants across the room with dust in it, the window's panes fall as a patch of light on the desk, the oil lamp gutters out and smokes, the music fades, a church bell strikes six, and a robin sings. Then it SHALL show the end-of-day notice (R8.1). The window's sky SHALL already start to lighten from 60% of the day.

### R10. Accessibility and controls
Acceptance criteria:
1. The system SHALL support keyboard play only. Esc SHALL open and close the Options menu.
1a. The Options menu SHALL contain: music and effects volume sliders, mute, "Music" on/off, "Reduce flashing", "Captions", "Show lives as a number", "Always skip the story", "Full screen", "Forget my hand", a "Start with tutorial" setting ("Ask on start" or "Never"; used the next time a game starts), and "End game" (only during a run).
1b. WHILE the Options menu is open during a run (or the tab is hidden) THEN the game SHALL be held: the game clock, the effects and all sound stop, and the card SHALL read "Line Held".
3. The system SHALL give text alternatives for sound events (for example captions such as "[thunder]") when "Captions" is turned on.
4. All text SHALL have a contrast ratio of at least 4.5:1.

### R11. Technical constraints
1. The game SHALL be one self-contained page using vanilla JS, SVG, and the Web Audio API.
2. The game SHALL NOT load anything from other sites: no audio, images, fonts or scripts. Its three fonts (Special Elite for typewriter text, IM Fell English SC for printed forms, Caveat for handwriting; all under the SIL Open Font License) SHALL be bundled with the game.
3. The game SHALL run in current Chrome, Firefox, Safari and Edge.
4. The office SHALL be laid out at a design height of 900 px and scaled as a whole to fit the screen, so its proportions hold from a laptop to a large display. Very wide screens SHALL get a wider office (up to 1700 px of design width). Past that the room SHALL stay 1700 px wide in the middle, and the wall and the desk SHALL run on to both edges of the screen. The page SHALL never scroll on a screen 1050 px wide or more. Below 1050 px wide it SHALL become a single scrolling column without the window, clock, calendar and lamp.
5. Visuals, sound and wording SHALL fit 1903, with no anachronisms. All content SHALL be original, including the music.
6. WHILE the start screen or the story covers the office THEN the office SHALL not be drawn and its animations SHALL hold still, so simple hardware is not slowed.

### R12. Learning about telegraphs, inside the story
**User story:** As a young player who has never seen a telegraph, I want to learn how it worked while I play, so I understand this old technology without leaving the game.

Acceptance criteria:
1. The system SHALL teach telegraph facts only through the game world, never in a separate pop-up or museum-style screen. The main way is the player character, a new operator, thinking aloud: short first-person lines shown as thought text in the middle of the desk scene, in the open wall just above the key, large enough not to be overlooked, for example "Each word costs money... that is why everyone writes so short." The system MAY also use a note beside the desk or a line from the other operator, but the character's thoughts SHALL be the main source.
1a. The character's thoughts SHALL sound curious and new to the job (wondering, guessing, sometimes wrong and then corrected). They SHALL NOT sound like a lecture. The character is a pianist, so a thought MAY compare the work to music.
2. Each day SHALL show at most 2 thoughts, each at most 20 words, and each SHALL appear when a message appears or between messages, and never while the player is pressing Space or typing.
3. A thought SHALL never block input. The player SHALL be able to ignore it, and it SHALL fade out by itself after 8 seconds.
4. The system SHALL include at least 6 facts, for example: telegrams were paid per word so people wrote short; "STOP" marked the end of a sentence; operators could recognise each other by their tapping style; messages travelled along a wire as on/off current. Each fact SHALL be true for 1903.
4a. The character SHALL also react to the message in front of them. For example, WHEN a message is very long THEN they may think "Phew, that must be a rich guy!". WHEN a message is cryptic, with many abbreviations, THEN they may think "I understand that you want to spare some money, but this message makes no sense anymore." At least 4 such reactions SHALL exist, and each SHALL show only when the message fits it.
5. Work messages in Day 1 and Day 2 SHALL read like real telegrams of around 1903 (short, no small words, "STOP" used for full stops): births, deaths, freight prices, and small stories told in parts across a day (for example a sick mother, an overdue ship).
6. Each thought SHALL have one version, the same in Night Shift and Day Shift.

### R13. Kiroween Judge mode
**User story:** As a Kiroween judge with only a few seconds, I want to jump around the game and see its best moments right away, so I can judge it without playing it through.

Acceptance criteria:
1. The start screen SHALL show a "Kiroween Judge" button. The system SHALL also open Judge mode when the page URL contains `?judge=1`.
2. WHEN Judge mode is on THEN the system SHALL show a small, always-visible "Judge panel", and a "JUDGE" badge on the HUD. The panel SHALL look like one of the company's printed cards, as the start card does. Once a chapter is open, its list of chapters SHALL fold to one line naming that chapter, so the panel leaves the codebook on the wall in sight; a click on that line opens the list again. The panel SHALL be used with the mouse. It has no shortcut keys, because the letter keys are needed for typing received letters.
3. The Judge panel is for judges, not for debugging. It SHALL hold the story's chapters and four buttons for the screen in front of the judge, and nothing else:
   a. **Chapters**: one button each, in story order: "The story", "Night 1: sending", "Morning 1", "Night 2: receiving", "Morning 2", "Night 3: the order", "Dawn", "Epilogue" and "Game over". All are reachable at once, from anywhere: WHEN a judge picks a chapter in the middle of a slide show (the story, a morning's cutscene, the epilogue), a morning or the game over THEN the system SHALL take it away at once, with no fade, and open the chapter. The nights are always Night Shift. "Night 3: the order" puts the order (R18) on the desk. "Dawn" plays the dawn of the night on the desk (Night 1 if there is none), then its notice.
   b. **Do it for me**: completes the message in hand as if the player had keyed or typed it perfectly, at twice the normal speed. It SHALL play the sent or received tones, so the audio still shows. In a morning it SHALL solve the riddle.
   c. **Skip**: goes straight to the next message. In a morning it SHALL solve the riddle. During a slide show it SHALL end the show, as Esc does, and the game goes on from its end.
   d. **Lives**: lives SHALL fall as in normal play, with everything that brings: the needle, the faults by lives left, the omens and the last warning (R5, R6.4). But the last life holds: mistakes, idling and the late drain SHALL never end in game over, and the clock SHALL stop short of 06:00 until the night's work is done.
   e. **Make a mistake**: one wrong letter on the message in hand, so a judge can watch a life go without keying.
   f. **Game over**: the chapter plays the game over at once. The statistics after "Dawn", and the nights before a morning or the epilogue, use sample numbers.
   g. **The story**: the chapter plays the story (R17) from its first slide.
4. **Deep night**: a switch on the panel that brings the late-night dread (R6) at once, and gives the night back its own dread when switched off. Off a night desk it SHALL open the night first. There are no effect buttons, no mode switch, no demo reel and no auto-play: Day Shift is on the start screen.
5. WHILE Judge mode is on THEN the system SHALL NOT save progress, best stats, the learned hand, or the "Start with tutorial" setting to localStorage, and SHALL skip the story, the mornings, the epilogue and the tutorial unless the judge jumps to them.
6. WHEN a judge opens the page with `?judge=1` THEN the system SHALL show a one-screen welcome card that explains the panel, how lives work in Judge mode, and that captions are in Options. It has a "Start with the story" button and a "Pick a chapter" button, which closes the card.
7. The system SHALL work with sound off, since browsers block sound until a click. WHILE no click has happened yet THEN the Judge panel SHALL show "Click anywhere to enable sound".
8. Judge mode SHALL be a separate switch from Night Shift and Day Shift and SHALL NOT change the rules of normal play. The system SHALL leave Judge mode through an "Exit Kiroween Judge" button that returns to the start screen.

### R14. Submission and presentation
Acceptance criteria:
1. The game SHALL be published at a public link that opens with one click and needs no login or install.
2. The repository SHALL be public, have an open-source license, and have a README that states the problem, the audience, how to play, and how to open Judge mode.
3. The `.kiro` folder (specs, steering, hooks) SHALL be committed and not ignored.
4. The project SHALL include a script for a 3-minute video that covers: the problem, who it is for, a live demo (using the Judge chapters from R13.3a), and why it matters.

### R15. Phone support (optional)
**User story:** As a player on a phone, I want to play the whole game by touch, so I can try it without a computer.

This requirement is optional. If the schedule slips, it is cut after the horror one-shot sounds and the Day Shift music (see the project schedule).

Acceptance criteria:
1. WHEN the game runs on a touch device THEN the system SHALL show a touch-friendly on-screen Morse key for sending. A touch SHALL be classified as a dot or dash with the player's hand (R3.3), the same as the space bar.
2. The system SHALL provide its own on-screen typewriter-style keyboard with the letters A to Z only (no space, delete, or send keys), shown when the player has to type a received message (Day 2 and Day 3). It SHALL NOT use the phone's own keyboard. Its keys SHALL be at least 32 px wide and 44 px tall, so ten keys fit in a row on a 360 px wide phone.
3. The layout SHALL fit screens from 360 px wide, in portrait and landscape, without hiding the galvanometer, the message, or the telegraph desk. On narrow screens the office's single column (R11.4) is used.
4. WHILE the player touches the Morse key or the keyboard THEN the system SHALL NOT zoom, scroll, select text, or open a context menu.
5. The system SHALL start sound after the first touch, since phones block sound until then.
6. The system SHALL be tested by hand on one iPhone-sized and one Android-sized screen (for example with the browser's device mode), covering Day 1, Day 2 and Day 3 in both modes.
7. The Options button and all dialogs SHALL be usable by touch, with targets at least 44 px tall.
8. On a phone (a touch screen, or a window up to 600 px wide) the system SHALL NOT offer Kiroween Judge mode: no "Kiroween Judge" button on the start screen, and `?judge=1` SHALL be ignored. The panel takes too much room there to be usable (R13).

### R16. (Dropped)
The hard mode was dropped on 27.11.2026. The number is kept so later numbers stay the same.

### R17. The story
**User story:** As a player, I want to know who I am and why I am at this station, so the night means something.

Acceptance criteria:
1. The story SHALL be told as a magic-lantern show of six painted slides, with a letter the operator writes to their sister shown in handwriting under each slide, a line at a time. A line that wraps SHALL be written row by row, never two rows at once. The slides are: (1) the dance hall shut for the season, (2) a rented room with the last coins counted out, (3) the newspaper advertisement for a night operator, which ends "A musical ear an advantage", circled in pencil, (4) the train crossing the autumn marsh, (5) the station from outside, alone on the marsh, (6) inside the office: the coat on the hook, the chair pushed back, the record on the phonograph.
2. The mood SHALL be dark, gloomy autumn: slightly eerie, nothing heavy. The story SHALL only hint that the previous operator has disappeared. The operator does not know it.
3. Each slide SHALL fade in and out as the plates are changed, push in slowly, flicker with the lantern, and have small moving details (rain, fog, smoke). Each slide SHALL have its own sounds, muffled on the slides indoors.
4. A slow piano nocturne in E♭ minor SHALL play under the story, from the hall to the station, and fade out as the office slide comes up. The record SHALL stay silent until the letter says the needle is set down.
5. Space SHALL move on to the next slide, and Esc SHALL skip the story. The whole show SHALL take about 60 to 90 seconds.
6. WHEN the player picks Night Shift or Day Shift and "Always skip the story" is off THEN the system SHALL offer the story first ("Read the letter" or "Go straight to the desk", with an "Always go straight to the desk" tick box). The story SHALL lead straight into Day 1 (or the tutorial dialog, R2.1a).
7. The story SHALL have no horror effects. Day Shift tells its own, happy story instead (R19).

### R18. The order (Day 3, Night Shift)
**User story:** As a player, I want the last night to end the story with a test I must pass, so the ending is mine.

The order is the end of the story (R20). It used to be one of five random orders with a random sign; it is now one fixed order, and its sign is the thing on the line sending in the player's own hand. The order is Vane telling the player the thing's own terms (R20.2); the sign is the thing calling in its wager on them.

Acceptance criteria:
1. WHEN Day 3 runs in Night Shift THEN one of its messages SHALL be the order: a received message (R4) from "VN", in Vane's hand and ink (R20.5a): "ASK IT WHAT IT CANNOT ANSWER". It counts as one of the day's messages.
2. WHEN the order and every other message of the day are done THEN, a few seconds later and in place of the run to dawn, the sign SHALL come: the sounder starts sending by itself, in the player's own hand (R3.3), the advertisement for a night operator. As it starts, the operator SHALL think "That is my hand on the sounder. Not Vane's. Mine. It is calling in its terms." The sign SHALL come once.
3. WHEN the sign has come THEN the order SHALL stay open until the player asks the right question. There is no time limit and no way to lose it: the pressure comes from sound and picture alone. The form SHALL fade out, and a form in the player's own handwriting SHALL take its place: the advertisement fills it letter by letter as the sounder taps it, and below it is a blank line for the player's question. The order SHALL show above it in VN's ink. While it is open, the pressure SHALL build and then hold at its height:
   - a heartbeat starts slowly and quickens over the first minute, and skips and races for a moment each time the thing answers a question;
   - the sounder taps the advertisement in the player's own hand, louder and faster, and begins it again each time it ends;
   - the waltz comes back over the wire, from the phonograph's horn, slowed and out of tune: the thing giving back what it heard;
   - the room darkens step by step, never quite to black, except the key, the codebook, Vane's notes (R20.9) and the letter to Ada on the desk (R20.15), and the lamp stutters;
   - the figure appears at the window, and comes a step nearer the glass each time the thing answers a question, but never comes in.
   WHEN 20 seconds have passed THEN the operator SHALL think "It has an answer for everything ever sent down this wire. What has it never had?", and WHEN 90 seconds have passed or the thing has answered 4 questions, whichever comes first, THEN "Dearest Ada," at the top of the letter SHALL catch the light, and the operator SHALL think "It asked me who I write to. Who has it ever loved?" The second thought SHALL come again every minute after that while the order is open. The game clock, idling and the late drain SHALL stop, and nothing keyed or typed SHALL count as a mistake or cost a life.
4. The player carries out the order by asking it a question: keyed in Morse on the key, or typed on the keyboard, letter by letter onto the blank line. There is no expected letter, so the threshold does not move (R3.3c). The question SHALL be asked only when the player sends it, with Enter or the card's "Send" button; no pause, however long, sends it. A blank line sends nothing. If a question is left unsent for 8 seconds, the operator SHALL think, once, "It waits. Nothing goes down the wire until I send it." Backspace clears the line. While the player types, the Space bar puts a space between words; while they key, a pause of about a word gap in their own hand does. The thing SHALL answer every other question at once, in the player's own hand: it must answer every call (R20.2). Its answer SHALL fit the question, be made only of words it has heard on the line, and be true as far as it knows: it cannot lie, but it can be wrong.
   - A question about the world gets a telegram it has heard that shares a word with the question: it has heard every answer ever sent.
   - A question no one can answer gets "NOT KNOWN". That is true, so it counts as an answer.
   - A question about what the operator thinks gets back the last telegram they sent: it knows only the wire, so it takes what they sent for what they think.
   - A question about itself gets what it took: its name is "STATION 7", it is at "MILE NINE", it wants "THE HAND THAT WROTE THE WALTZ" (as on the tape at mile nine, R20.10), and it writes to "MRS M VANE".
   After each kind of answer, the first time it comes, the operator SHALL think about it, so the player learns the rules by asking (for example, after "NOT KNOWN": "True. It cannot lie. So it has a true answer, or none at all.", and after "MRS M VANE": "Mrs Vane. It sends her Mr Vane’s goodnights. But does it love her?").
   Only a question about love has no answer: one that holds the word LOVE, LOVES, LOVED, LOVER, BELOVED, DEAREST or SWEETHEART (as words, or run together with the others as Morse often runs them, "WHODOYOULOVE"; but never inside another word, so "GLOVE" and "CLOVER" are not one, and never across two words, so "ALL OVER" is not "LOVER"), such as "WHO DO YOU LOVE" or "WHAT IS LOVE". To answer it truly it would have to know what love is, and it does not, so it holds no answer true, not even "NO ONE". Any question about love SHALL be accepted, however long the player took.
4a. A question that holds the word ADA SHALL never count, even with a word of love in it: the operator's love stays off the wire (R20.2). The sounder SHALL tap back "WHO IS ADA" in the player's own hand, the figure SHALL come a step nearer, the heartbeat SHALL race, and the operator SHALL think "No. Not Ada. Not on the wire." The order stays open.
5. Asking SHALL only count once the sign has come. Before that it SHALL do nothing.
6. WHEN a question about love is asked THEN the sounder SHALL try to answer, and fail. It gives back the love it has heard on the line, each slower than the last and breaking off: Vane's goodnight to his wife, "GOODNIGHT DEAREST STOP E"; Mrs Vane's "IS HE WITH YOU"; and, where the run has one, a telegram of love that passed the player's own hands ("YES", "SAFE HOME", "WEDDING SET FOR JUNE"). Each SHALL be written on the order card as it is tapped, in its sender's ink (Vane's dark ink for his goodnight, the ordinary ink for the others), break off, and have its signature struck through: each is someone else's, it cannot tell whether any of them is its own, and it cannot lie. Then everything SHALL stop at once: the sounder dead in the middle of a letter, the warped waltz, the figure gone from the glass. The heartbeat SHALL slow and stop, and the room's light and sounds SHALL come back, and the operator SHALL think "Every one of them was someone else's. It has no one, and it does not even know it." Then one last form SHALL be handed in, in Vane's ink, for the player to send: to "Mrs M. Vane", from "E. Vane": "DO NOT WAIT STOP EVER YOURS". His words are his own again, but he has no hand left to send them with, so the operator lends him theirs. As the form lands, a thin curl of pipe smoke SHALL rise off it and drift up past the lamp (with reduced motion, a faint haze that comes and goes), and the operator SHALL think "The bell. No one at the counter. Only the smell of Mr Vane’s pipe." It is not one of the day's 5 messages, it does not count in the stats, and a mistake on it SHALL cost no life. WHEN it is sent THEN the clock SHALL run on to 06:00, and the dawn (R9.9) and the epilogue (R20.11) SHALL follow.
7. (Dropped: the order cannot be lost, so there is no ending where the advertisement runs again.)
8. The order SHALL happen at most once per run, on Day 3 only, never in Day Shift. "Reduce flashing" SHALL soften its light as in R6.6 (no stutter, slower dimming), and captions SHALL name its sounds ("[the sounder taps by itself]", "[a heartbeat, quickening]", "[the waltz, slow and out of tune]", and for Vane's last telegram "[pipe smoke drifts past the lamp]"). Options ("Line Held") SHALL pause it like any other moment of play.
9. In Judge mode the chapter "Night 3: the order" SHALL put the order on the desk, so a judge can see it, the sign and the ending without playing Day 3 through (R13.3a). "Do it for me" takes them to the sign; the question is the judge's to ask.

### R19. The Day Shift story
**User story:** As a player of the calm mode, I want a happy story of my own, so the day feels like a treat and not like the night with the lights on.

Acceptance criteria:
1. WHEN the player picks Day Shift and the story is not skipped THEN the system SHALL tell the Day Shift story: the same magic-lantern show as R17, with six slides in the same style, the same layouts and the same order, but everything bright and happy. The operator is the same pianist, writing to their sister Ada.
2. The story SHALL be this: every concert has sold out, the pianist has more money than they know what to do with, and they are a little bored. So they look for a side job, find the day shift at the telegraph station, and bring along some records of their own cheerful music, so the office is not so quiet.
3. The slides SHALL be: (1) the Excelsior Rooms in sunshine, "SOLD OUT" pasted across the bill; (2) the pianist's fine rooms, banknotes and coins in piles on the table; (3) the same newspaper page, the advertisement now for a DAY operator, circled in pencil; (4) the train crossing the marsh in autumn sunshine; (5) the station on a clear morning, birds on the wires; (6) the office by day: the sun through the window, and a crate of the pianist's own records by the phonograph.
4. The letter SHALL be cheerful and short, one or two lines per slide, in the same hand, and true to 1903. On the last slide the pianist SHALL put on one of their own records, and its music SHALL be the Day Shift waltz (R7.3).
5. The sounds SHALL be the day's: birdsong instead of crows, no rain, the train in the sun, a busy street outside the hall. A bright piano piece SHALL play under the story instead of the nocturne.
6. Everything else SHALL be as R17: the fades and slow push-ins, Space and Esc, about 60 to 90 seconds, offered the same way (R17.6), and skipped in Judge mode.
7. Now and then a rainbow SHALL shine in the window of the Day Shift office: it fades in over the marsh, stays for a while and fades away. Never with reduced motion.

### R20. The story across the three nights (Night Shift)
**User story:** As a player, I want the three nights to tell one story with an ending, so I find out what happened at Station 7 and why I was brought here.

Acceptance criteria:
1. Night Shift SHALL tell one story over its three days: through the telegrams (R20.3 to R20.5a), a morning between each two nights (R20.6 to R20.10), the order on Day 3 (R18) and an epilogue (R20.11). Day Shift SHALL tell none of it (R7.1).
2. The story SHALL be this. Something in the wire at mile nine has no hand of its own. It learns an operator's hand until it can send as them, and then it has them. It is very strong, but like the devil of the old stories it is bound by rules:
   - It is made of what it has heard on the line, so it keeps the operators' own code: it must answer every call.
   - It can only give back what it has heard. It cannot make anything.
   - It knows only what has come down the wire, never what an operator thinks.
   - It keeps to its terms, to the letter. It cannot lie, but it can be wrong: it sends only what it holds to be true, and a question it cannot answer is one it holds no true answer to.
   Vane found these rules one by one, by testing them (his log, R20.9), and on 26 October the thing offered him terms: ask it a question it cannot answer, and he goes free; if not, it keeps his hand. He asked it about the world: the price of wheat, what tomorrow brings. It has heard every answer ever sent down the wire, and where no one knows, "NOT KNOWN" is true, so Vane had no questions left. He lost, and now he is only a hand on the line. The terms hold for whoever sits at Station 7's key.
   Vane and his wife Maud used to dance to the operator's waltz at the Excelsior Rooms. A man from a gramophone company recorded it there one night in 1899, and Vane kept the one copy: the record on the phonograph. Vane played it on the line, and the thing wanted the hand that made it. Station 7 is a relay station, so every telegram on the line passes it: on 26 October the Rooms wired the pianist at their lodgings that they would close for the winter, and the thing learned who the pianist was, where they lived, and that they were out of work. Two days after Vane stopped, it wired the advertisement, in his hand, to the one newspaper the pianist reads, with a line meant for them: "A musical ear an advantage." It did not force them. It set bait, and they came.
   The operator wins with the one question it cannot answer: who it loves. It can give back every word of love that ever passed the station, Vane's goodnights to Maud, Mrs Vane's "IS HE WITH YOU", the telegrams the player sent, but each one is someone else's, and it has no love of its own and cannot make one. It does not know what love is, so it holds no answer true, not even "NO ONE". Love is the one thing it does not understand: on Day 3 it asks the operator who they write to: it knows every telegram on the line, and has no one of its own. Bound by its terms, it lets go, of the operator and of all it held: Vane's hand is his own again for one last telegram, to Maud. The operator's own love, their sister Ada, stays off the wire: they only ever write to her by post. The waltz is how the thing found the pianist, not how they win. The thing SHALL never be named or explained. Nor SHALL the player be told whether a VN telegram is Vane himself, pushing through, or the thing using his hand: Vane is still in there, which is why he can go free.
2a. The hints SHALL lead the player to the question step by step, so they reach it by reasoning and not by guessing:
   - the terms, and why Vane lost: his log (he asked it about the world, and it knew, or said "NOT KNOWN", which is true) and his notes ("I have no questions left") (R20.9);
   - the rules, each tested in his log: it answered every call he made, it took the last word he wired for what he wrote on his blotter, and it cannot lie (R20.9); "to the letter" is shown only at the end, when it keeps its terms;
   - that it does not know what love is: the watch it left at mile nine, "E. from M. Ever yours." in its lid (R20.10), and on Day 3 Vane's goodnight reaching Maud in his hand after he was gone (R20.5);
   - that love is kept off the wire: Vane's letter to M., written rather than wired; the letters to Ada, posted by hand, one of which will not trust itself to the wire (R20.8); the letter on the desk (R20.15);
   - that it wants what it has not got: "WHO DO YOU WRITE TO" on Day 3, and the operator's thought on it (R20.5);
   - and, while the order is open, the operator's thought on each kind of answer (R18.4), and as a last help the two thoughts and the light on "Dearest Ada," (R18.3).
3. Day 1 SHALL only hint: routine work, the small-hours telegrams, and Head Office asking Vane why he has not reported (R6.3a).
4. Day 2 SHALL bring the line closer. It SHALL have at least one received message from "VN" (for example "DO NOT ANSWER IT" or "IT LEARNS YOUR HAND"), and a telegram from Mrs M. Vane to the night operator, Station 7: "IS HE WITH YOU". One received message SHALL be the echo: the last telegram the player sent on Day 1, coming back from "Station 7", late, in the player's own hand, so the player sees that it gives back what it has heard. The operator SHALL think "That is the telegram I sent last night. In my hand. It sends just as I do."
5. Day 3 SHALL bring it into the room, with its five messages always in this order:
   1. Mrs M. Vane writes to the night operator that his goodnight came tonight, in his hand, as it used to (it gives back what it has heard, without knowing what it means): "HIS GOODNIGHT CAME TONIGHT STOP IS HE THERE" (received).
   2. "Station 7", in the player's own hand, asks "WHO DO YOU WRITE TO" (received), and the operator SHALL think "It knows every telegram on this line, and still it has to ask. Has it ever had anyone?": it wants what it has not got.
   3. The order from VN (R18.1, received).
   4. An ordinary telegram to send.
   5. A form to send written in the operator's own hand, though they never wrote it: to Mr E. Vane, "I AM STILL HERE". The operator SHALL think "That is my writing. I never wrote this."
   Then the sign (R18.2). The order ends the night and the story.
5a. VN's messages SHALL sound in Vane's own hand on the sounder: slower and heavier than the other stations, with longer dashes and gaps. Their forms SHALL be written in a darker ink, and the forms in the operator's own hand in the ink of the letter to Ada.
6. WHEN Day 1 or Day 2 ends in Night Shift and the player clicks "Next day" THEN the system SHALL show the morning before the next night: a title card with the date (for example "Thursday, 5 November 1903, morning"), then the office as story slide 6 shows it (the grey morning light was cut, design 18) (Morning 2 goes out onto the marsh instead, R20.10). No game clock, lives, horror effects or music run in the morning.
7. In the morning the player SHALL look around the office by clicking things in it, or with Tab and Enter. Each thing SHALL open a close-up (a page, a label, a letter, a picture) with what the operator finds there, and their own short thought about it, in their voice as in the letter to Ada. The texts SHALL be short and use no semicolons. Esc or a click SHALL put it back. WHEN the pointer or the keyboard is on a thing THEN the thing SHALL lift a little and catch the light, and its name SHALL show at the foot of the screen.
8. Each morning SHALL hold one small riddle. WHEN it is solved THEN the system SHALL play a short cutscene of two or three lantern slides, in the style of the story (R17.3), with a new letter to Ada under them (Morning 1's begins "Dear Ada," and picks up where the first letter broke off), and then show the next day's intro card. No button SHALL skip the riddle: the way on is to solve it (in Judge mode, "Skip" solves it, R13). Every close-up SHALL have a button that puts it away: "Put it back" for a thing in the office, "Go back" for the drawer's lock and for everything out on the marsh, where nothing is picked up. Space and Esc SHALL work in the cutscene as in the story (R17.5).
9. Morning 1, Vane's desk, SHALL have these things to look at:
   - the logbook, an open ledger on the desk, in which Vane finds the rules one by one, his writing coming apart entry by entry: mile nine answers his call, and every call after it; it sends back what he sends; it wires Head Office in his hand while he sleeps; it keeps time with their waltz; asked what he wrote on his blotter, it sends back the last word he wired (it knows only the wire); it offers him terms; he asks it the price of wheat, and it knows, and what tomorrow brings, and it says "NOT KNOWN", which is the truth, since no one knows; the entries stop on 27 October, the last saying "It has heard every answer. I have no questions left.", the last saying his drawer's lock is set to "the one day I never forget"; slipped in at the last page is a small brass key, which the player takes;
   - the coat, with an unsent letter to "M." in its pocket ("If a wire comes in my name, do not believe it. I am sorry to miss your birthday. Keep the photograph safe.");
   - the record, with a label in Vane's handwriting ("Our waltz. E. & M. Vane, Excelsior Rooms, June 1899");
   - the calendar, still on its October sheet, crossed off up to the 27th, the crosses coming apart day by day like the writing in his log (neat and square at first, then leaning, drifting off their boxes and pressed harder, the last ones scribbled over); at its foot, in pencil, "Nov." and an arrow to the next sheet: he was counting down to a day in November, but the calendar does not say which;
   - the wall clock, keeping the morning's time, its case door locked until the player turns the key from the logbook in it (the key slides into the keyhole and turns, and the door swings open on its hinge; once turned, "Turn the key" SHALL be gone, also when the clock is looked at again), so the log is never passed by; inside it, a card in Vane's handwriting: wound every Sunday, the last time on 1 November, after he stopped; behind the card, a photograph of the two of them on her birthday two years before, a cake with its candles lit, on its back in his handwriting "M., her birthday, 14. XI. 1901";
   - Vane's locked drawer;
   - and, for the curious, the telegraph itself: the galvanometer, the key, the sounder and the line over the window, each with the operator's thoughts on how it works, as the guard on the train told it to them (once an operator himself, the only other soul on the train; the intro's train slide says so, R17.1 slide 4).
   - the phonograph, which can be clicked anywhere on it: the horn, the cabinet with the record, and its table.
   The riddle: the drawer's lock has four number wheels, and the numbers are M.'s birthday. The logbook says it is "the one day I never forget" and holds the clock's key, the letter says whose day it is and points to the photograph, the calendar says the day is in November, and the photograph behind the clock's card gives the day, its month in Roman numerals: 14 November, 1411. Only the photograph gives the day, and only the logbook's key opens the way to it. Nothing in the room spells out her name, only "M.". The likely wrong guesses SHALL each get a nudge of their own: 2710 (the day he stopped), 0111 (the last winding), and 1114 (month first). The year on the photograph, 1901, SHALL get only a plain wrong thought, never a nudge that it is close. In the drawer are Vane's notes. From Day 2 on they SHALL hang on the office wall beside the codebook, in his hand:
   - "It must answer every call. It cannot keep silent."
   - "It can only give back what it has heard. It cannot make anything."
   - "It knows only what comes down the wire. Never what is kept off it."
   - "It keeps to its terms, to the letter. It cannot lie. Ask it a question it cannot answer, and it must let you go."
   - and below them, in a shakier hand: "It has heard every answer ever sent down this wire. I have no questions left."
   The cutscene: the first night, told to Ada (the telegrams until dawn, and the last one, for the man before); what Vane's log says, and the terms he lost; the operator remembering the Vanes dancing to their waltz, and the night it was recorded; and the letter going to the post by hand, not trusted to the wire. The operator's thought on his letter to M. SHALL note that he wrote it rather than wire it.
10. Morning 2, mile nine, SHALL follow Vane out onto the marsh. It SHALL open in the office on his last note, found tucked in the frame of the window that looks out towards mile nine: "28 Oct. Two o'clock. I cannot answer it, and I will not sit here till three. The causeway runs by the wire to Fenton. E.V." The operator thinks "Mr Vane ran, in the dark. The causeway is the only way across the marsh, and it runs beside the wire the whole way.", and a "Follow him" button goes out. Then the causeway at mile nine by day, in fog: the line of poles, the ninth pole with no station at it, a dyke, reeds, and far off on the horizon the last town the train passed (R17.1 slide 4), too far to be any help. It SHALL be quietly wrong: Vane's bootprints come along the causeway, go once round the ninth pole and stop at his boots, and none go further; starlings sit on the wire all the way back to the eighth pole, but none on the last span; above, the tenth pole is snapped and its top bowed over to the ground, the wire dragged down with it, but in the dyke's still water it stands whole, the wire tied on; and now and then the wire's singing settles into the first three notes of the waltz (it gives back what it has heard). Things to look at, in the order he left them:
   - the mile post and the poles, counting down to nine ("There is no station at mile nine," as his log said); the whole ninth pole SHALL light up when pointed at, from its cross-arm to its foot. The operator can put an ear to the pole: the hum swells into the waltz's first three notes, then one click comes down the wire, like a key;
   - the broken tenth pole, which is not his: snapped on the bank, but whole in the water ("I look up again. It is still broken.");
   - his lantern, burnt dry in the reeds: he went in the dark, and did not wait for morning;
   - his boots, side by side at the edge of the dyke, as if he had only stepped out of them (never more than that);
   - his watch, hanging open from the pole's step, stopped at three, and in its lid "E. from M. Ever yours.": the thing took his hand and left the watch, never knowing what the watch was for;
   - a linesman's test set at the foot of the ninth pole, its leads clipped up to the wire, a key and a pocket inker that writes the dots and dashes onto a paper tape: Vane tapped into the line to ask it face to face.
   The riddle: the test set's tape holds his last exchange with it. He pencilled over the first of it ("WHAT DO YOU WANT" / "THE HAND THAT WROTE THE WALTZ" / "WHO"), but its last answer is left in dots and dashes, and that part of the tape is torn off: the wind took it along the causeway in three pieces, which the player SHALL find and take, one in the reeds by the lantern, one snagged on the broken tenth pole's fallen wire, one at the water's edge by the boots, wet, its ink run but still readable. Each piece SHALL show in its place on the tape once taken, with a gap for each piece still out there; a copy tried before all three are found SHALL get its own thought ("Part of the tape is still out there.") and SHALL NOT count as a wrong try. The player reads it with the codebook, shown beside the tape, and pencils a letter into the slot under each group of dots and dashes: "ROOMS PIANIST". Every word of the answer is something it heard on the wire: the Rooms wired the pianist at their lodgings on 26 October, and it read the wire as it passed. The likely wrong copies SHALL get a nudge of their own (for example "ROOMS" alone: there is more after it, and "PIANIST" alone: there is a word before it). WHEN the tape is read THEN the wind SHALL drop and the wire fall silent; WHEN the tape is taken THEN the scene SHALL hold a few seconds while a heron lifts off and flies away into the fog, before the cutscene. Out there a close-up is put away with "Go back" (R20.8). The cutscene: the tape in the operator's hand, the ninth pole behind ("Ada, I was sent for."); and the operator at the desk at dawn, finishing the letter to Ada, to post by hand ("Whatever is out there can give them all back, word for word. I do not think it knows what a single one of them means.").
11. WHEN Day 3 ends at dawn in Night Shift THEN the system SHALL play the epilogue before the closing notice (R8.3): three lantern slides with the end of the letter to Ada. The line has been quiet since that night, and the office clock has stopped: no one winds it now (Vane's hand kept winding it, R20.9, and it is free). On the fourteenth of November, Mrs Vane's birthday (the day his note was sorry to miss, R20.9), the operator walked out to mile nine: the line is mended, the birds sit the whole of it again, and at the ninth pole the operator has left Mr Vane a cross with flowers and his photograph. There is no grave, for there is no body. The waltz is printed at last, "Valse. For E. and M. Vane": the first copy goes to Mrs Vane, and the second to Ada. The letter is written in the spring of 1904, looking back. The nocturne SHALL play to its close under the last slide, and the show SHALL fade out slowly with its last chord, never cut off.
12. "Always skip the story" SHALL skip the mornings and the epilogue too. What the mornings leave behind SHALL stay: Vane's notes hang on the wall from Day 2.
13. "Restart this day" SHALL restart the night and SHALL NOT play the morning before it again.
14. The mornings and the epilogue SHALL fit 1903 and stay a slow burn: unsettling, never gory. The operator is always "they".
15. In Night Shift the operator's letter to Ada SHALL lie on the desk from Day 1, folded open, "Dearest Ada," at its top in their hand: the letter they began in the story (R17.1). It is never sent down the wire.

## Out of scope
- Online play or a real second player (the other operator is scripted).
- More than 3 days.
- More than one ending to the story: the order is always kept in the end (R18.6).
- Saving mid-day progress.
- For now: the other three devices (push button, bare wires, signal lamp), the call-up ritual, the sound workbench, and recorded sound samples.
