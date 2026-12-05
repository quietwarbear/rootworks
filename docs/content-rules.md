# Content rules

These apply to everything: the app, the site, store listings, ads and applications.

## 1. Cultural, not religious
No spells, magic, rituals, hexes, "workings", protection or road-opening planners, or moon-phase timing for intentions.

## 2. No health claims
Never say a plant or practice will cure, remedy or treat anything, in any form of those words (cures, remedies, treatment). Describe documented **traditional uses** as history, with a source.

| Use | Don't use |
|---|---|
| traditional uses, traditionally used for (as history, with its source) | cure, remedy, treat, treatment, heals [condition] |
| plant knowledge, herbal heritage, folk knowledge | spell, magic, ritual, working, conjure |
| healing traditions, ancestral practice, lineage | hex, protection work, road opening |
| elders, keepers, carriers of the practice | "for beginners" witchcraft framing |

## 3. Every entry has a source and a safety note
- **Source:** the lead practitioner's own practice (stated as hers), a named elder who has agreed to be credited, or published scholarship / oral history, cited. No AI-generated folklore.
- **Safety note:** toxicity, known interactions with common medicines, and pregnancy cautions where documented, each with its source.

## 4. Standing disclaimer
Every page carries: *"This is cultural and historical information, not medical advice. For any health concern, see a doctor."*

## How it's enforced
`python3 scripts/check_claims.py` scans `content/`, `README.md` and app source for banned words and fails the build if it finds any. This file and the checker itself are exempt, since they have to name the words.
