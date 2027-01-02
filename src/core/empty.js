// An empty shape: somebody who does not play has no color, no pattern and no shadow, like a picture that nobody has colored yet. In a dark style he is a dark shape that one can still see.
const PALE = .97, DARK = .06;
/** node: the figures. on: empty, or with their colors again. dark: the style is a dark one. Ask again after a change of the style, and with false at the end of the drawing. Then eng.index(), because the shadows are other ones. The points of a shape stay as they are, and only the tones are new, so this costs nothing in the pictures after it. */
export function empty({ T }, node, on, dark) {
  node.traverse(m => {
    if (!m.isMesh || m.isLinks) return; const d = m.userData, { full } = d; if (full) { const bare = m.geometry; for (const k in bare.attributes) if (k !== 'aTone') bare.deleteAttribute(k); bare.setIndex(null).dispose(); /* what the two shapes share stays on the graphics card */ m.geometry = full.geometry; Object.assign(d, full.look); d.full = null; } if (!on) return;
    const { geometry } = m, bare = new T.BufferGeometry(), { attributes, index } = geometry; for (const k in attributes) bare.setAttribute(k, attributes[k]); bare.setAttribute('aTone', new T.BufferAttribute(new Float32Array(attributes.position.count).fill(dark ? DARK : PALE), 1)); bare.setIndex(index); bare.userData = geometry.userData;
    d.full = { geometry, look: { tone: d.tone, accent: d.accent, cast: d.cast } }; m.geometry = bare; Object.assign(d, { tone: 0, accent: 0, cast: false });
  });
}
