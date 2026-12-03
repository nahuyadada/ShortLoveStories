---
type: continuity-state
story: open-until-10-15
current-chapter: 1
character-state:
  - character: hana
    chapter: chapter-01
    location: train-station
    state: "Cried in front of Ren for the first time (Mrs. Ono). Still hasn't played Grandma's voicemail. Thinks the sign is just broken."
  - character: ren
    chapter: chapter-01
    location: cafe-interior
    state: "Sat down in her booth for the first time. Left the sign on past 10:15 for the first time. Has a grocery list of her things."
  - character: kenji
    chapter: chapter-01
    location: cafe-interior
    state: "Knows the sign stays on for Hana. Pushing Ren to tell her."
  - character: mina
    chapter: chapter-01
    location: cafe-interior
    state: "Rated Ren 9, then 8 out of 10 over the phone. Walks into the cafe at 10:09 the next night."
object-state:
  - artifact: open-sign
    chapter: chapter-01
    owner: ren
    location: cafe-interior
    status: active
  - artifact: the-note
    chapter: chapter-01
    owner: ren
    location: cafe-interior
    status: hidden
  - artifact: pink-umbrella
    chapter: chapter-01
    owner: hana
    location: ""
    status: active
knowledge-state:
  - character: hana
    chapter: chapter-01
    knows: "Kenji says Ren lives upstairs; Ren says the sign is broken."
  - character: ren
    chapter: chapter-01
    knows: "Mrs. Ono died today; Hana has an unplayed voicemail from her grandmother; she is left-handed; her hands are always cold."
  - character: kenji
    chapter: chapter-01
    knows: "Why the sign stays on. That the note exists (not what it says)."
---

# Continuity State

## Current Story State

Track facts that must carry forward between chapters. The CLI reads the
`character-state`, `object-state`, and `knowledge-state` lists in the
frontmatter above; the tables below are optional notes it does not read.

## Character State

| Character | Location | Physical State | Emotional State | Knowledge |
|-----------|----------|----------------|-----------------|-----------|
| *No state entries yet* | | | | |

## Object State

| Artifact | Owner | Location | Status |
|----------|-------|----------|--------|
| The Open Sign | Ren | cafe window | On until 10:15 every night; on until 11:04 after Ep 1 |
| The Note | Ren | register drawer | Hidden; viewers have not seen the words |
| Pink Umbrella | Hana | her bag | Clasp broken, held with a hair tie; Ren has looked at the clasp |

## Knowledge State

| Character | Knows | Learned In |
|-----------|-------|------------|
| *No knowledge entries yet* | | |
