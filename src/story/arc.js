// The story across the three nights, as data [design 21, R20]: the mornings (their things, close-ups,
// riddle and cutscene) and the cutscene slides with the letter to Ada under them. No DOM here, so the
// rules in core/morning.js and core/game.js can use it.

// Vane's notes, found in his drawer on Morning 1: the thing's rules as he found them, and below them, in a
// shakier hand, the last line [R20.9, design 21 "The rules"].
export const VANE_NOTES = [
  'It must answer every call. It cannot keep silent.',
  'It can only give back what it has heard. It cannot make anything.',
  'It keeps to its terms, to the letter. Send it a word it has never heard, and it must let you go.',
  'It has heard every word ever sent down this wire. I have none left.',
];

// Each thing: its id, its name for screen readers, where it is in slide 6's picture (the office,
// story/slides/office.js, viewBox 1600 x 900), the part of the picture that lifts when it is pointed at
// (`art`) and its close-up. A close-up's `kind` says how it is drawn (office/morning.js): a logbook
// page, a letter, a record label, the calendar, the clock, the lock, or a picture of a telegraph thing
// (`fact`: a little about how the telegraph works, for the curious). Every close-up ends with the
// pianist's own `thought` about it, in their voice, as in the letter to Ada.
export const MORNINGS = {
  1: {
    date: 'Thursday, 5 November 1903',
    time: [7, 10], // the wall clock, ticking on from ten past seven
    things: [
      {
        id: 'logbook', label: "Vane's logbook, open on the desk", art: '.logbook', area: { x: 774, y: 562, w: 140, h: 44 },
        closeUp: {
          kind: 'page', title: 'Station 7. Log.', chaos: true, // his hand loses its hold, entry by entry
          lines: [
            // He finds its rules one by one, and loses its terms [design 21 "The rules"].
            '14 Oct. Mile nine answered my call. There is no station at mile nine.',
            '20 Oct. It sends back what I send. Late, and in my own hand.',
            '22 Oct. Head Office asks why I wired them at three in the morning. I was asleep.',
            '24 Oct. Played our waltz to keep my nerve. The sounder tapped along in three-four time.',
            '26 Oct. It offered terms. A word it has never heard, and I go free. If not, it keeps my hand.',
            '26 Oct, later. Sent it ~~nonsense~~ gibberish. It sent back: NOT A WORD.',
            '27 Oct. Every word I know, it has heard. It knows my hand better than I do. Locked my ~~no~~ notes away. The key is the one day I never forget.',
          ],
          thought: ['His writing starts out neat and steady, and by the last page it is all over the lines.', 'The one day he never forgets. A date, then. But whose?'],
        },
      },
      {
        id: 'coat', label: 'His coat on the hook', art: '.coat', area: { x: 1366, y: 222, w: 134, h: 480 },
        closeUp: {
          kind: 'letter', title: 'A letter in the coat pocket, never sent',
          lines: ['Dearest M.,', 'do not come out here. If a wire comes in my name, do not believe it.', 'I am sorry to miss your birthday. Keep the photograph safe.', 'E.'],
          thought: ['It still smells of pipe smoke. Whoever M. is, this never reached her.'],
        },
      },
      {
        id: 'record', label: 'The record on the phonograph', art: '.phonograph', area: { x: 478, y: 540, w: 144, h: 92 },
        closeUp: {
          kind: 'label', title: 'The label, in his handwriting', lines: ['Our waltz.', 'E. & M.', 'Excelsior Rooms,', 'June 1899'],
          thought: ['Our waltz, he wrote. As if it were theirs.', 'I suppose it was, every Saturday night.'],
        },
      },
      {
        id: 'calendar', label: 'The calendar on the wall', art: '.calendar-sheet', area: { x: 784, y: 154, w: 108, h: 156 },
        closeUp: {
          kind: 'calendar', title: 'October, crossed off day by day', month: 'October 1903', firstWeekday: 4, days: 31, crossedTo: 27,
          thought: ['He crossed off every day, as if he were counting down to something.', 'After the 27th, nothing.'],
        },
      },
      {
        // He wound the clock every Sunday and noted it in the case. The last time is after he stopped.
        id: 'clock', label: 'The wall clock', art: '.clock', area: { x: 1180, y: 100, w: 104, h: 296 },
        closeUp: {
          kind: 'clock', title: 'Inside the case door, a card in his handwriting',
          lines: ['Wound Sun. 18 Oct.', 'Wound Sun. 25 Oct.', 'Wound Sun. 1 Nov.'],
          thought: ['It keeps perfect time, so someone has been winding it.', 'The same handwriting every Sunday. Even the last one.'],
          // A second look: behind the winding card, the photograph the letter speaks of [R20.9].
          behind: {
            action: 'Look behind the card', kind: 'photo', title: 'Behind the card, a photograph',
            back: ['M.,', 'her birthday,', '14. XI. 1901'],
            thought: ['Her birthday, two years ago. A cake with the candles lit, and she is laughing at whoever held the camera.', 'On the back, fourteen. And XI, the eleventh month.'],
          },
        },
      },
      {
        id: 'drawer', label: "His drawer, locked with four number wheels", art: '.drawer-front', area: { x: 706, y: 626, w: 152, h: 60 },
        closeUp: {
          kind: 'lock', title: 'Locked. Four brass wheels.',
          thought: ['The only locked thing in the room. Somewhere in here he must have left the numbers.'],
          opened: {
            title: 'In the drawer: a page torn from his log', lines: VANE_NOTES,
            thought: ['He tore this out of his log and locked it away. From whom?', 'Her birthday is nine days from now. She will spend it waiting for a wire.'],
          },
        },
      },
      // The telegraph itself, as the pianist is learning it from the guard on the train, once an operator himself, who
      // talked telegraphs all the way (story slide 4): a little about how it works, for the curious.
      {
        id: 'galvanometer', label: 'The galvanometer', art: '.galvanometer', area: { x: 900, y: 274, w: 122, h: 96 },
        closeUp: {
          kind: 'fact', picture: 'galvanometer', title: 'The galvanometer',
          thought: [
            'The needle on the wall trembles all night, like a held breath.',
            'The guard on the train said it shows the current on the line. If it ever falls still, the wire is down somewhere out on the marsh.',
            'He told me Galvani found the trick with frogs’ legs twitching on a wire. I try not to think of that at three in the morning.',
          ],
        },
      },
      {
        id: 'key', label: 'The telegraph key', art: '.key', area: { x: 1008, y: 534, w: 120, h: 76 },
        closeUp: {
          kind: 'fact', picture: 'key', title: 'The key',
          thought: [
            'Press for a dot, hold for a dash. Simpler than any piano.',
            'Yet the guard swore every operator has a “fist”, a touch as plain as handwriting. He knew old friends by it down a hundred miles of wire.',
            'Like a pianist’s touch, then. Mine will give me away.',
          ],
        },
      },
      {
        id: 'sounder', label: 'The sounder', art: '.sounder', area: { x: 914, y: 524, w: 92, h: 72 },
        closeUp: {
          kind: 'fact', picture: 'sounder', title: 'The sounder',
          thought: [
            'A click as the lever drops, a clack as it springs back. I listen to the space between them, the way I count a rest.',
            'The guard tapped it out for me on the window frame, all across the marsh. Short for a dot, long for a dash.',
            'Once it was all printed on paper tape, he said, until the operators found their ears were quicker. I believe it.',
          ],
        },
      },
      {
        id: 'wires', label: 'The line, coming in over the window', art: '.line-wires', area: { x: 404, y: 0, w: 290, h: 118 },
        closeUp: {
          kind: 'fact', picture: 'line', title: 'The line',
          thought: [
            'One iron wire comes in over the window and runs pole to pole across the marsh. The current finds its way home through the wet earth.',
            'This is a relay station, the guard said. Every telegram on the line passes through this room and is sent on fresh.',
            'Every one of them. I had not thought of that before.',
          ],
        },
      },
    ],
    // "The one day I never forget": M.'s birthday. The letter says whose day it is and points to the
    // photograph, the photograph behind the clock's card gives it: 14. XI. [R20.9]
    riddle: { kind: 'lock', thing: 'drawer', answer: '1411', digits: 4 },
    wrong: ['Nothing.', 'The wheels will not give.', 'Not that. He wrote it down somewhere.'],
    // The likely wrong guesses get a nudge of their own.
    wrongFor: {
      '2710': 'Not the day he stopped. The day he never forgot.',
      '0111': 'That is only when he wound the clock.',
      '1114': 'Month first? He would not have written it that way.',
      '1901': 'That is the year. The lock wants the day.',
    },
    cutscene: ['logbook', 'label'],
  },
};

// The mornings' cutscene slides, in the story's slide format (story/intro.js) [R20.8].
export const ARC_SLIDES = {
  logbook: {
    scene: 'logbook', music: true, indoors: true, wind: 0.15, rain: 0.25, drips: 0.4, roomTone: true,
    sounds: [[600, 'paperRustle']],
    lines: [
      'The man before me was called Vane. He kept his log until the 27th of October, and then it stops.',
      'Something on the line offered him terms: a word it had never heard, and it would let him go. He had none left.',
    ],
  },
  label: {
    scene: 'label', music: true, indoors: true, wind: 0.15, rain: 0.2, roomTone: true,
    lines: [
      'His record has a label. Our waltz. E. and M., Excelsior Rooms, June 1899.',
      'I remember them, Ada. They danced every Saturday, and always asked for it.',
      'A man from a gramophone company recorded me one night that summer. I never heard the record.',
    ],
  },
};

// The morning after `day` in Night Shift, or null when there is none (yet).
export const morningAfter = (day) => MORNINGS[day] ?? null;
