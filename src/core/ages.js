// The seven periods of this project. An instrument belongs to the period of its first year, and each period has a style: the technique in which its own time made such pictures.
export const AGES = [
  { era: 1, name: 'Renaissance and before', all: 'Early instruments' /* beside instruments of the whole world, which had no Renaissance */, years: 'until 1649', from: -50000, style: 'woodcut', look: 'woodcut' },
  { era: 2, name: 'Baroque and Classical', years: '1650 to 1799', from: 1650, style: 'copper', look: 'copperplate' },
  { era: 3, name: 'Romantic', years: '1800 to 1899', from: 1800, style: 'chromo', look: 'color lithograph' },
  { era: 4, name: 'Jazz age', years: '1900 to 1945', from: 1900, style: 'poster', look: 'silkscreen poster' },
  { era: 5, name: 'Record age', years: '1946 to 1967', from: 1946, style: 'sleeve', look: 'record sleeve' },
  { era: 6, name: 'Synthesizer age', years: '1968 to 1999', from: 1968, style: 'panel', look: 'control panel' },
  { era: 7, name: 'Now', years: 'since 2000', from: 2000, style: 'studio', look: 'studio photograph' },
];
/** The period of a year, 1 to 7. */
export const eraOf = year => AGES.findLast(a => year >= a.from)?.era ?? 1;
/** A year in words: -3000 is "3000 BCE". about: true for "about 1700", or a word of its own: "before" when one knows only the year in which the composer died. */
export const yearText = (y, about) => `${about ? `${about === true ? 'about' : about} ` : ''}${y < 0 ? `${-y} BCE` : y}`;
/** The pieces of music by their period: a composed one by its year, and one that was written for this page by its kind of music. */
const PIECES = ['come-again mantua-1607', 'canon cello-suite brandenburg-4 leipzig-1730 quoniam london-1749 mannheim-1758 vienna-1781 emperor-quartet', 'mo-li-hua beethoven-5 beethoven-5-exposition three-birds ode-to-joy ode-to-joy-grows vienna-1824 hurdy-gurdy-man witches-sabbath paris-1830 bayreuth-1876 alphorn aloha-oe gymnopedie-1 mountain-king faun gladiators maple-leaf-rag', 'el-choclo munich-1910 irish-dances silent-film charleston bolero boogie-woogie', 'twelve-bar-blues', 'rock-groove drum-machine acid-bass hip-hop-beat'].map(l => l.split(' '));
/** The kinds of music, as a visitor looks for a piece, in the order of the page. Each piece of data/scores/index.json has one of them as its `kind`. */
export const KINDS = ['Orchestra', 'Choir and songs', 'Small groups and solo', 'Songs and dances of many lands', 'Marches, circus and film', 'Ragtime, blues and jazz', 'Rock, hip-hop and machines'];
/** The period of a piece, 1 to 7, or 0 for one that is not in the list. */
export const eraOfPiece = id => PIECES.findIndex(l => l.includes(id)) + 1;
