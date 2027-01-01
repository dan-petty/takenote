// The ear in a thread of its own, so that a slow phone can draw while it listens. Each message has a number n, and its answer has the same one. What it can do stands in hearing.js.
import { hearing } from './hearing.js';
const answer = hearing();
onmessage = ({ data }) => postMessage({ n: data.n, ...answer(data) });
postMessage('here');
