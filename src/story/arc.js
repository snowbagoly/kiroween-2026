// The story across the three nights, as data [design 21, R20]: the mornings (their things, close-ups,
// riddle and cutscene) and the cutscene slides with the letter to Ada under them. No DOM here, so the
// rules in core/morning.js and core/game.js can use it.

// Mr Vane's calendar, still on its October sheet: he never turned it. Crossed off up to the 27th, the
// crosses coming apart like his log, and "Nov." pencilled at the foot. The same sheet hangs in the
// intro's office, in Morning 1 and in the Night Shift office every night [R9.8, R20.9, design 21].
export const VANE_CALENDAR = { month: 'October 1903', firstWeekday: 4, days: 31, crossedTo: 27, shaky: true, next: 'Nov.' };

// Vane's notes, found in his drawer on Morning 1: the thing's rules as he found them, and below them, in a
// shakier hand, the last line [R20.9, design 21 "The rules"]. The terms are the way out he never found: he
// asked it about the world, and it had heard every answer. It has never had an answer of its own [R20.2].
export const VANE_NOTES = [
  'The thing on the line must answer every call. It cannot keep silent.',
  'It can only give back what it has heard. It cannot make anything.',
  'It knows only what comes down the wire. Never what is kept off it.',
  'It feels something, I think. Ignored, the tapping sounds angry. Answered, it sounds curious. Perhaps that is only my nerves.',
  'It keeps to its terms, to the letter. It cannot lie. Ask it a question it cannot answer, and it must let you go.',
  'It has heard every answer ever sent down this wire. I have no questions left.',
];

// Each thing: its id, its name for screen readers, where it is in slide 6's picture (the office,
// story/slides/office.js, viewBox 1600 x 900: one rectangle, or a list of them for a thing of odd shape),
// the part of the picture that lifts when it is pointed at (`art`) and its close-up. A close-up's `kind` says how it is drawn (office/morning.js): a logbook
// page, a letter, a record label, the calendar, the clock, the lock, or a picture of a telegraph thing
// (`fact`: a little about how the telegraph works, for the curious). Every close-up ends with the
// pianist's own `thought` about it, in their voice, as in the letter to Ada.
//
// A close-up may hold something to take (`gives`: the item, its button and the thought on taking it),
// and a thing may need one to unlock it (`needs`; till then it shows its `locked` close-up, whose
// `withKey` thought replaces its own once the item is held, and `unlock` is the button that uses it)
// [R20.9]: the clock's case is locked, and its key is in the logbook, so the log is never passed by.
//
// `sound` names what is heard as a thing is handled (HANDLING in story/ambience.js): on a thing, as its
// close-up comes up; on a `gives`, as it is taken (else a scrap of paper); on a riddle, as it is solved,
// and `wrongSound` as a wrong answer is tried.
export const MORNINGS = {
  1: {
    date: 'Thursday, 5 November 1903',
    time: [7, 10], // the wall clock, ticking on from ten past seven
    things: [
      {
        id: 'logbook', sound: 'book', label: "Vane's logbook, open on the desk", art: '.logbook', area: { x: 774, y: 562, w: 140, h: 44 },
        closeUp: {
          // Each card is put away in its own way (`action`); the things on the wall and the desk's
          // instruments, with no word of their own, go "Back to the room" [R20.8].
          kind: 'page', title: 'Station 7. Log.', chaos: true, action: 'Close the log', // his hand loses its hold, entry by entry
          lines: [
            // He finds its rules one by one, each by a test (14 Oct: it must answer; 20 Oct: it gives back
            // what it hears; 25 Oct: it knows only the wire; 26 Oct, later: it cannot lie), and loses its
            // terms: every question he asks, it has heard answered on the wire [R20.2a, design 21 "The rules"].
            '14 Oct. Something answered my call from out on the marsh. There is no station out there. I called ten times more, to be sure. Every call was answered.',
            '20 Oct. Something on the line sends back what I send. Late, and in my own hand.',
            '22 Oct. Head Office asks why I wired them at three in the morning. I sat at the key all night and sent nothing.',
            '24 Oct. Played our waltz to keep my nerve. The sounder tapped along with it.',
            '25 Oct. Wrote a word on my blotter and asked the line what I had written. Back came the last word I wired. The thing knows only the wire.',
            '26 Oct. The thing offered terms. A question it cannot answer, and I go free. If not, it keeps my hand.',
            '26 Oct, later. Asked the price of ~~corn~~ wheat. It knew. Asked what tomorrow brings. NOT KNOWN, came the answer. That is the truth. No one knows.',
            '27 Oct. The thing has heard every answer. I have no questions left. Locked my ~~no~~ notes away. Set the lock to the one day I never forget.',
          ],
          thought: ['Mr Vane’s writing is so steady on the first page. By the last, it runs right off the lines.', 'He set the lock to a day he never forgets. Which day could that be?'],
          // Slipped in at the last page: the key to the clock's case [R20.9].
          gives: {
            item: 'clockKey', sound: 'brass', action: 'Take the key', label: 'A small brass key, slipped in at the last page',
            thought: 'A little brass key, too small for a door. A clock key, I think.',
          },
        },
      },
      {
        id: 'coat', sound: 'cloth', label: 'Mr Vane’s coat on the hook', art: '.coat', area: { x: 1366, y: 222, w: 134, h: 480 },
        closeUp: {
          kind: 'letter', title: 'A letter in the coat pocket, never sent', action: 'Fold it away',
          lines: ['Dearest M.,', 'do not come out here. If a message comes in my name, do not believe it.', 'I am sorry to miss your birthday. Your photograph keeps me company.', 'E.'],
          thought: ['The wool still smells of Mr Vane’s pipe. He wrote to Mrs Vane rather than wire it, and then never posted it.', 'Mrs Vane’s birthday, and her photograph. I wonder where Mr Vane keeps it.'],
        },
      },
      {
        id: 'record', sound: 'record', label: 'The record on the phonograph', art: '.phonograph',
        // The whole phonograph: the horn's bell, its neck, the cabinet with the record, and the table.
        area: [{ x: 380, y: 344, w: 160, h: 146 }, { x: 500, y: 420, w: 100, h: 120 }, { x: 460, y: 540, w: 182, h: 100 }, { x: 470, y: 640, w: 160, h: 126 }],
        closeUp: {
          kind: 'label', title: 'The label, in Mr Vane’s handwriting', action: 'Put the record down', lines: ['Our waltz.', 'E. & M. Vane', 'Excelsior Rooms,', 'June 1899'],
          thought: ['Our waltz, Mr Vane wrote. But it is mine. I wrote it, and I played it at the Rooms all that summer.', 'Then again, I suppose it was theirs too, every Saturday night.'],
        },
      },
      {
        id: 'calendar', sound: 'calendar', label: 'The calendar on the wall', art: '.calendar-sheet', area: { x: 784, y: 154, w: 108, h: 156 },
        closeUp: {
          // His crosses come apart like his log, and at the foot an arrow points on to November: he was
          // counting down to a day in it. Which day, the calendar does not say [R20.9].
          kind: 'calendar', title: 'October, crossed off day by day', ...VANE_CALENDAR,
          thought: [
            'Neat little crosses at first. Then harder and harder, as if every day cost Mr Vane more.',
            'The last one is on the 27th. Then nothing.',
            'At the foot, in pencil: Nov., and an arrow to the next sheet. He was counting down to some day in November.',
          ],
        },
      },
      {
        // He wound the clock every Sunday and noted it in the case. The last time is after he stopped, and
        // the case is locked, its key in his log.
        id: 'clock', sound: 'clock', label: 'The wall clock', art: '.clock', area: { x: 1180, y: 100, w: 104, h: 296 },
        closeUp: {
          kind: 'clock', title: 'Inside the case door, a card in Mr Vane’s handwriting',
          lines: ['Wound Sun. 18 Oct.', 'Wound Sun. 25 Oct.', 'Wound Sun. 1 Nov.'],
          thought: ['Wound every Sunday, always in his writing. Even the last time, on the 1st of November.', 'But his log stops on the 27th, and the key was in his log. So who has been winding it?'],
          needs: 'clockKey',
          locked: {
            kind: 'clock', title: 'The case door is locked', door: true,
            thought: ['It keeps perfect time, to the minute. Someone has been winding it.', 'But the case is locked. Mr Vane must have kept the key somewhere close.'],
            withKey: ['It keeps perfect time, to the minute. Someone has been winding it.', 'The case is locked. The little key from Mr Vane’s log looks about the right size.'],
          },
          // Turned, the key sticks a little: no one has turned it in weeks. Then who winds the clock?
          unlock: { action: 'Turn the key', thought: 'It turns stiffly, as if no one has turned it in weeks.' },
          // A second look: behind the winding card, the photograph the letter speaks of [R20.9]. `look`
          // is the button that turns to it; taken out from behind the card, it is put back.
          behind: {
            look: 'Look behind the card', action: 'Put it back', kind: 'photo', title: 'Behind the card, a photograph',
            back: ['M.,', 'her birthday,', '14. XI. 1901'],
            thought: ['Mrs Vane’s birthday, two years ago. A cake with the candles lit, and she looks very happy.', 'On the back, in Mr Vane’s writing: the fourteenth, and XI. The eleventh month.'],
          },
        },
      },
      {
        id: 'drawer', sound: 'drawer', label: "Mr Vane’s drawer, locked with four number wheels", art: '.drawer-front', area: { x: 706, y: 626, w: 152, h: 60 },
        closeUp: {
          kind: 'lock', title: 'Locked. Four brass wheels.',
          thought: ['A combination lock with four number wheels. Whatever Mr Vane kept in here, he did not want it found.', 'Maybe I can find some clues in here as to what the code could be.'],
          // Solved: the drawer's notes, and the button that pins them up and goes on [R20.8].
          opened: {
            kind: 'notes', action: 'Pin it up by the codebook',
            title: 'In the drawer: a page torn from Mr Vane’s log', lines: VANE_NOTES,
            thought: ['He tore this page out of his log and locked it away, as if he wanted to hide it from something.', 'Mrs Vane’s birthday is nine days from now. She will spend it waiting for a message.'],
          },
        },
      },
      // The telegraph itself, as the pianist is learning it from the guard on the train, once an operator himself, who
      // talked telegraphs all the way (story slide 4): a little about how it works, for the curious.
      {
        id: 'galvanometer', sound: 'galvanometer', label: 'The galvanometer', art: '.galvanometer', area: { x: 900, y: 274, w: 122, h: 96 },
        closeUp: {
          kind: 'fact', picture: 'galvanometer', title: 'The galvanometer',
          thought: [
            'The needle never quite settles. It trembles all night, like a held breath.',
            'It shows the current on the line, the guard on the train said. If it ever falls still, the wire is down somewhere out on the marsh.',
            'He told me Galvani found the trick with frogs’ legs twitching on a wire. I try not to think of that in the middle of the night.',
          ],
        },
      },
      {
        id: 'key', sound: 'key', label: 'The telegraph key', art: '.key', area: { x: 1008, y: 534, w: 120, h: 76 },
        closeUp: {
          kind: 'fact', picture: 'key', title: 'The key',
          thought: [
            'Press for a dot, hold for a dash. Simpler than any piano.',
            'But the guard swore every operator has a “fist”, a touch as plain as handwriting. He knew old friends by it down a hundred miles of wire.',
            'Like a pianist’s touch, then. Mine will give me away.',
          ],
        },
      },
      {
        id: 'sounder', sound: 'sounder', label: 'The sounder', art: '.sounder', area: { x: 914, y: 524, w: 92, h: 72 },
        closeUp: {
          kind: 'fact', picture: 'sounder', title: 'The sounder',
          thought: [
            'A click as the lever drops, a clack as it springs back. I listen to the gap between them, the way I count a rest.',
            'The guard tapped it out for me on the window frame, all the way across the marsh. Short for a dot, long for a dash.',
            'Once it all went onto paper tape, he said, till the operators found their ears were quicker. I can believe it.',
          ],
        },
      },
      {
        id: 'wires', sound: 'wires', label: 'The line, coming in over the window', art: '.line-wires', area: { x: 404, y: 0, w: 290, h: 118 },
        closeUp: {
          kind: 'fact', picture: 'line', title: 'The line',
          thought: [
            'One iron wire comes in over the window and runs off pole to pole across the marsh. The guard said the current comes home through the wet earth.',
            'A relay station, he called this. Every telegram on the line passes through this room and is sent on from here.',
            'Every one of them. I had not thought of that before.',
          ],
        },
      },
    ],
    // "The one day I never forget": M.'s birthday. The letter says whose day it is and points to the
    // photograph, the photograph behind the clock's card gives it: 14. XI. The clock's case opens only with
    // the key from the logbook, so the way to the date always goes through the log. The calendar says the
    // day is in November, but not which [R20.9].
    riddle: { kind: 'lock', thing: 'drawer', answer: '1411', digits: 4, sound: 'drawerOpen', wrongSound: 'drawer' },
    wrong: ['No. The drawer will not budge.', 'Not that. A day Mr Vane could never forget, he wrote.', 'Still shut. It must be written down somewhere in this room.'],
    // The likely wrong guesses get a nudge of their own.
    wrongFor: {
      '2710': 'Not the day Mr Vane stopped. The day he never forgets.',
      '0111': 'That is only when Mr Vane wound the clock.',
      '1114': 'Month first? Mr Vane puts the day first everywhere else.',
    },
    cutscene: ['night', 'logbook', 'label'],
  },
  // Morning 2 follows Vane out onto the marsh [R20.10, design 21]: his last note in the office window's
  // frame, then the causeway at mile nine (story/slides/marsh.js, viewBox 1600 x 900). The things are in
  // the order he left them. The riddle is the test set's tape: his last exchange with it, its last answer
  // left in dots and dashes. The player reads it with the codebook and pencils a letter under each group.
  2: {
    date: 'Friday, 6 November 1903',
    scene: 'marsh',
    label: 'The morning: mile nine, on the marsh',
    // Out on the marsh there is no room to go back to: a card closes with "Go back" [R20.10].
    close: 'Go back',
    hint: 'Look around. Tab and Enter work too.',
    // The tape read and taken, the scene stays a moment: the wind drops, and the heron lifts off.
    lingerMs: 5500,
    // Shown over the office before the marsh, with one button that goes out [R20.10].
    note: {
      kind: 'note', title: 'Tucked in the window frame', action: 'Follow him',
      lines: ['28 Oct. Two o’clock.', 'I have no questions left to ask it, and I will not sit here till three.', 'The causeway runs by the wire to Fenton.', 'E.V.'],
      thought: ['Mr Vane ran, in the dark. The causeway is the only way across the marsh, and it runs beside the wire the whole way.'],
    },
    things: [
      {
        // Its cross-arm, its shaft above and below the watch (down to the test set), and the mile post.
        id: 'posts', sound: 'pole', label: 'The ninth pole, and the mile post at its foot', art: '.ninth-pole',
        area: [{ x: 690, y: 150, w: 190, h: 110 }, { x: 764, y: 260, w: 32, h: 120 }, { x: 764, y: 510, w: 32, h: 166 }, { x: 796, y: 632, w: 64, h: 92 }],
        closeUp: {
          kind: 'find', picture: 'posts', title: 'Mile nine',
          thought: ['Mile nine. No station, as Mr Vane wrote. Only the pole.', 'The wire sings a little in the wind. I do not dare stand under it for long.'],
          // An ear to the pole: the hum turns into the waltz, then one click (main.js, wireWaltz near).
          listen: { action: 'Put your ear to the pole', thought: 'The wood hums. Then it is three notes I know, the waltz, slow. Then one click, like a key, and only the wind.' },
        },
      },
      {
        // Above, the tenth pole is snapped; in the dyke's still water it stands whole [R20.10].
        id: 'broken', sound: 'splinters', label: 'The tenth pole, snapped, its top bowed to the ground', art: '.broken-pole', area: { x: 1236, y: 490, w: 180, h: 140 },
        closeUp: {
          kind: 'find', picture: 'broken', title: 'The tenth pole',
          thought: ['Snapped clean through, the top hanging by its splinters. The wire drags in the grass.', 'Odd… the reflection looks like it is not broken. Must be an optical illusion. I look up again. It is still broken.'],
          gives: { item: 'tape2', code: '-- ... / .--. ..', action: 'Take the scrap', label: 'A piece of the paper tape', thought: 'Another piece, snagged on the fallen wire. As if the wire would not let it go.' },
        },
      },
      {
        id: 'lantern', sound: 'lantern', label: 'A lantern on its side in the reeds', art: '.marsh-lantern', area: { x: 150, y: 752, w: 190, h: 118 },
        closeUp: {
          kind: 'find', picture: 'lantern', title: 'Mr Vane’s lantern',
          thought: ['The oil is burnt dry. It must have been lying here for days.', 'Looks like he tried to run away from whatever was after him. Without success.'],
          gives: { item: 'tape1', code: '.-. --- ---', action: 'Take the scrap', label: 'A piece of the paper tape', thought: 'A scrap of the tape, caught in the reeds. The marks are neat and even, nothing like Mr Vane’s shaky writing.' },
        },
      },
      {
        id: 'boots', sound: 'boots', label: 'A pair of boots at the edge of the dyke', art: '.marsh-boots', area: { x: 940, y: 742, w: 95, h: 90 },
        closeUp: {
          kind: 'find', picture: 'boots', title: 'At the edge of the dyke',
          thought: ['These must be Mr Vane’s boots. He would not have left them here of his own free will.', 'The water is brown and still. Looking at it feels eerie. I would rather be away from it.'],

        },
      },
      {
        // A page torn from his log, lying flat with its end under his boots: where it comes from, and what
        // he made of it. The hint for HOME in the order; Vane's own guess, and it points at no question
        // [R20.10, R20.2a]. The last, wet scrap of the tape is under the page, so the riddle cannot be
        // solved without lifting it and seeing it.
        id: 'bootspage', sound: 'paper', label: 'A page torn from a logbook, under his boots', art: '.marsh-page', area: { x: 1035, y: 806, w: 66, h: 36 },
        closeUp: {
          kind: 'page', title: 'A page by the boots',
          lines: ['17 Oct. Asked the thing where it comes from. Mile nine, it said.', 'There is nothing at mile nine but a pole and some reeds. It never leaves the wire. I think this is its home.'],
          thought: ['He sounds almost fond of it here. That was before it offered him its terms.'],
          gives: { item: 'tape3', code: '.- -. .. ... -', wet: true, action: 'Take the scrap', label: 'A wet piece of the paper tape', thought: 'The last of it, under his page, wet through. The ink has run, but I can read it.' },
        },
      },
      {
        // The thing took his hand and left the watch: it gives love back word for word, and never knew
        // what the watch was for [R20.2a].
        id: 'watch', sound: 'watch', label: 'A watch hanging from the pole’s step', art: '.marsh-watch', area: { x: 744, y: 380, w: 84, h: 130 },
        closeUp: {
          kind: 'find', picture: 'watch', title: 'Mr Vane’s watch, hanging from the step',
          lines: ['E. from M.', 'Ever yours.'],
          thought: ['Stopped exactly at three.', 'It appears whatever was after him got him. But his watch and some of his other possessions stayed behind.'],
        },
      },
      {
        id: 'testset', sound: 'testset', label: 'A linesman’s test set at the foot of the pole', art: '.marsh-testset', area: { x: 640, y: 676, w: 140, h: 92 },
        closeUp: {
          // Its tape is in the operator's hands: it is put back on the test set, not walked away from.
          kind: 'tape', title: 'A linesman’s test set, at the ninth pole', action: 'Put it back',
          // The tape, row by row as it came off the inker: Vane's questions in his own shaky hand, its
          // answers dead even. He pencilled the letters over the first of it.
          rows: [
            { hand: 'vane', text: 'WHAT DO YOU WANT' },
            { hand: 'it', text: 'THE HAND THAT WROTE THE WALTZ' },
            { hand: 'vane', text: 'WHO' },
          ],
          // Its last answer, never pencilled over: ROOMS PIANIST, one slot under each letter. It is torn off
          // after "WHO", and the wind took the rest along the causeway in three pieces (`gives` above):
          // each shows on the tape once it is found, in its place.
          last: '.-. --- --- -- ... / .--. .. .- -. .. ... -',
          pieces: ['tape1', 'tape2', 'tape3'],
          thought: ['A linesman’s test set. It seems Mr Vane came out here to find out what was behind it all.', 'The tape is torn off after his last question. Looks like some pieces are still around.'],
          // With every piece found.
          whole: ['All of it, pieced together.', 'Its last answer is still in dots and dashes.'],
          opened: {
            action: 'Take the tape',
            thought: ['ROOMS PIANIST. The Rooms wired me at my lodgings, and it read the wire as it passed.', 'It was looking for me. Me, of all people. I do not like this at all.'],
          },
        },
      },
    ],
    // Every word of the answer is something it heard on the wire: the Rooms wired the pianist at their
    // lodgings on 26 October, and Station 7 relays every telegram on the line [R20.2, R20.10].
    // The tape can only be read once its three pieces are found [R20.10].
    riddle: { kind: 'word', thing: 'testset', answer: 'ROOMSPIANIST', needs: ['tape1', 'tape2', 'tape3'], missing: 'Part of the tape is still out there. The wind took it along the causeway.' },
    wrong: ['That is not what the tape says. Dot by dot, then.', 'Not quite. Letter by letter, as on the key.'],
    wrongFor: {
      ROOMS: 'There is more after it.',
      PIANIST: 'There is a word before it.',
      WALTZ: 'That is what it wants. Not who.',
    },
    cutscene: ['tape', 'dawnLetter'],
  },
};

// The mornings' cutscene slides, in the story's slide format (story/intro.js) [R20.8]. Their lines are a
// second letter to Ada, begun the morning after the first broke off at the sounder.
export const ARC_SLIDES = {
  // The night the first letter broke off, told to Ada over story slide 6's office.
  night: {
    scene: 'office', music: true, indoors: true, wind: 0.3, rain: 0.35, wires: 0.3, roomTone: true,
    lines: [
      'Dear Ada,',
      'the sounder called me to the key, and I sent telegrams until dawn.',
      'Most were ordinary. The last was not: Head Office, asking Mr Vane, the man before me, why he has not reported.',
    ],
  },
  // What his log says: the first rules, and the terms he lost [design 21 "The rules"].
  logbook: {
    scene: 'logbook', music: true, indoors: true, wind: 0.15, rain: 0.25, drips: 0.4, roomTone: true,
    sounds: [[600, 'paperRustle']],
    lines: [
      'This morning I read Mr Vane’s log.',
      'Something on the line answered him, and sent his own words back to him, tapped just the way he taps.',
      'It offered him terms: one question it could not answer, and he would go free.',
      'He asked and asked. It answered every one.',
    ],
  },
  label: {
    scene: 'label', music: true, indoors: true, wind: 0.15, rain: 0.2, roomTone: true,
    lines: [
      'The record is labelled “Our waltz. E. and M. Vane.”',
      'I remember them, Ada. They danced to it every Saturday.',
      'That June a man recorded me playing it.',
      'I never heard the record until last night.',
      // The letters to Ada go by post, never down the wire: it never learns who the operator writes to,
      // and on Day 3 it asks [R20.2a, R20.5].
      'I will post this myself. Some things should not go down the wire.',
    ],
  },
  // Morning 2: the tape in the operator's gloved hand, the ninth pole behind in the fog [R20.10].
  tape: {
    scene: 'tape', music: true, wind: 0.5, wires: 0.7,
    sounds: [[500, 'paperRustle'], [7000, 'curlew']],
    lines: [
      'Mr Vane asked the line what it wanted. The answer: the hand that wrote the waltz.',
      'The Rooms wired me at my lodgings, through his station.',
      'Then it wired the paper the old advertisement that brought Mr Vane here, word for word.',
      'Ada, I was sent for.',
    ],
  },
  // The letter to Ada on the desk at dawn, finished, to post by hand: it repeats love word for word and
  // knows nothing of what it means [R20.2a, R20.10].
  dawnLetter: {
    scene: 'dawnLetter', music: true, indoors: true, wind: 0.15, roomTone: true,
    sounds: [[600, 'paperRustle']],
    lines: [
      'Every telegram on this line passes this desk: every goodnight, every IS HE WITH YOU.',
      'Whatever is out there can give them all back, word for word. I do not think it knows what a single one of them means.',
      'I will walk this letter to the post myself.',
    ],
  },
};

// The epilogue [R20.11, design 21]: after the Day 3 dawn in Night Shift, before the closing notice. The
// end of the letter to Ada, written in the spring of 1904 and looking back: the station at first light,
// mile nine on the fourteenth of November, and the waltz in print.
export const EPILOGUE_SLIDES = [
  {
    scene: 'station', art: { dawn: true }, music: true, wind: 0.25, wires: 0.2,
    sounds: [[2600, 'curlew'], [10000, 'curlew']],
    lines: [
      'The line has been quiet since that night. The office clock has stopped, and no one winds it now.',
      'Head Office has sent a linesman out to mend the line at mile nine.',
    ],
  },
  // Mile nine on Mrs Vane's birthday, the fourteenth, the day his note was sorry to miss [R20.9, R20.11]:
  // the line mended, the birds back on it, and the marker the operator made him.
  {
    scene: 'marsh', art: { mended: true }, music: true, wind: 0.3, wires: 0.12,
    sounds: [[3000, 'curlew']],
    lines: [
      'On the fourteenth, Mrs Vane’s birthday, I walked out to mile nine. The birds are back on the wire, all along the line.',
      'I made Mr Vane a cross from the wood of the broken pole, and left him Michaelmas daisies and his photograph.',
    ],
  },
  {
    scene: 'printed', music: true, indoors: true, wind: 0.05,
    sounds: [[600, 'paperRustle']],
    lines: [
      'I have had the waltz printed at last. The first copy went to Mrs Vane.',
      'The second is for you, Ada. With all my love, as ever.',
    ],
  },
];

// The morning after `day` in Night Shift, or null when there is none (yet).
export const morningAfter = (day) => MORNINGS[day] ?? null;
