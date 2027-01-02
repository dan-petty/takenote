// The levels of the conducting game, and the address of each one. Plain data, tested in Node.
/** The pieces of the levels go from Mantua in 1607 to Munich in 1910, and the free mode has each ensemble with a score. tap: a tap is enough. loud: the size of the movement is the loudness. asks: what the review looks at beside the time, see core/review.js. pieces: the ids of data/ensembles.json that fit, the best one first. */
export const LEVELS = [
  { id: '1', name: 'Keep the time', tap: true, asks: [], pieces: ['mantua-1607', 'london-1749'], how: 'Tap the beat with a finger or with the space bar. After some taps the players begin. Then go faster or slower when you like: they go with you.' },
  { id: '2', name: 'The way of the hand', asks: [], pieces: ['vienna-1824', 'bayreuth-1876', 'london-1749'], how: 'Draw the beat with a finger or the mouse. The beat is at the lowest point, where your hand turns up again.' },
  { id: '3', name: 'Loud and soft', loud: true, asks: ['loud'], pieces: ['mannheim-1758', 'paris-1830'], how: 'A large movement makes them loud, and a small one makes them soft. The wedge shows what the composer wants.' },
  { id: '4', name: 'Give the signs', asks: ['entries'], pieces: ['leipzig-1730', 'munich-1910', 'paris-1830'], how: 'Who has rested for a long time needs a sign. One beat before the entry, beat at the name that shows, tap it, or press Enter. Without a sign they come in softly.' },
  { id: '5', name: 'With freedom', loud: true, asks: ['loud', 'entries'], pieces: ['vienna-1781'], how: 'This piece gets slower, faster, and stops. In a hold they wait for you: the music goes on when your hand moves on.' },
  { id: 'free', name: 'Free', loud: true, asks: [], pieces: null, how: 'Take the piece and the tempo that you like. Nobody counts your points.' },
];
/** The three steps of a level: the way of the hand is there, then only its shadow, and then nothing. */
export const HELP = [{ id: 'show', name: 'shows the way', part: 1 }, { id: 'shadow', name: 'is only a shadow', part: .3 }, { id: 'alone', name: 'leaves you alone', part: 0 }];
/** An address: a level, a level and its piece as in 4-leipzig-1730, or only a piece for the free mode. ids: all pieces that can be played. An address that fits nothing opens the first level. */
export function addressOf(arg, ids) {
  const [, first, rest] = /^([^-]*)-?(.*)$/.exec(arg || ''), level = LEVELS.find(l => l.id === first) || (ids.includes(arg) ? LEVELS.at(-1) : null); if (!level) return { level: LEVELS[0], piece: LEVELS[0].pieces[0], known: !arg };
  const all = level.pieces || ids, piece = level.id === first ? rest : arg; return { level, piece: all.includes(piece) ? piece : all[0], known: !piece || all.includes(piece) };
}
/** The address of a level with a piece. */
export const slugOf = (level, piece) => (level.pieces ? `${level.id}${piece === level.pieces[0] ? '' : `-${piece}`}` : piece);
