#!/usr/bin/env python3
"""The scores on the stands of the ensembles: data/scores/<id>.abc from stage-recipes.json, by from_musicxml.py. usage: stage.py <id> [...] or --all.

A recipe is one of from_musicxml.py with three more fields. source: lines about the notes and their license, which come into the text as comments. first: the number of the first bar in print, when the file counts in another way. fix: { voice: [[wrong, right], ...] }, places where the file is not as in print; each one must occur once in its voice.
The scores of the stage that are not in stage-recipes.json were typed from old prints. Their own comment lines say from which one and how they were checked.
"""
import json, re, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import from_musicxml as tool  # noqa: E402


def build(pid, r):
    tool.build(pid, r)
    f = tool.ROOT / 'data' / 'scores' / f'{pid}.abc'
    head, sep, rest = f.read_text().partition('\nM:')
    head = re.sub(r'\n%%setbarnb \d+', '', head) + ''.join(f'\n% {s}' for s in r['source']) + f'\n%%setbarnb {r.get("first", r["bars"][0])}'
    rest = rest.replace('!other-dynamics!', '')
    for v, pairs in r.get('fix', {}).items():
        a = rest.index('\n', rest.index(f'\nV:{v}\n') + 1)
        b = rest.find('\nV:', a) if '\nV:' in rest[a:] else len(rest)
        part = rest[a:b]
        for wrong, right in pairs:
            assert part.count(wrong) == 1, f'{pid}: {v} has {part.count(wrong)} times {wrong}'
            part = part.replace(wrong, right)
        rest = rest[:a] + part + rest[b:]
    f.write_text(head + sep + rest)


if __name__ == '__main__':
    recipes = json.loads((Path(__file__).resolve().parent / 'stage-recipes.json').read_text())
    for name in sys.argv[1:] if sys.argv[1:] != ['--all'] else recipes:
        build(name, recipes[name])
