// Which way does the sound take to the loudspeaker? Normally through Web Audio.
/** Seconds by which an <audio> element is heard before its clock says so, in Firefox on Android. Measured with the microphone of one phone: no sound arrives before it is played, so it is .049 or more, another way through the same phone leaves .091 at most, and .065 is the best guess. See "Firefox on Android" in docs/SOUND.md. */
const LATE = .065;
export const FAULT = 'https://bugzilla.mozilla.org/show_bug.cgi?id=2087144';
/**
 * Firefox on Android gives each AudioContext a buffer of 6 ms since version 151, and a phone cannot fill it in time: all that sounds crackles, also in an <audio> element beside it. Mozilla knows it, see FAULT.
 * An <audio> element alone is clean there. So the page then opens no AudioContext at all, and all its sound goes through elements: see by-file.js. When Mozilla has repaired it, give the last version that has the fault here.
 * agent: navigator.userAgent. search: location.search, where ?sound=file and ?sound=live take one way in each browser, for tests.
 */
export function byFile(agent, search = '') { const want = new URLSearchParams(search).get('sound'); return want === 'file' || want === 'live' ? want === 'file' : faulty(agent); }
const faulty = agent => /Android/.test(agent) && +(agent.match(/ Firefox\/(\d+)/)?.[1] ?? 0) >= 151;
/** So many seconds the clock of an <audio> element is behind the ear in this browser. In each other one it is right, also where the address asks for the way of the element. */
export const lateness = agent => (faulty(agent) ? LATE : 0);
