# skills

Three skills written from building this project. They are the transferable
part: the conventions, the failure modes, and the working method.

```
cp -r skills/* ~/.claude/skills/        # available everywhere
cp -r skills/* .claude/skills/          # or scoped to one project
```

Each is a single `SKILL.md` with frontmatter, so an agent loads it when the
description matches what is being asked.

| skill | use it when |
|---|---|
| [`plan-to-data`](plan-to-data/SKILL.md) | extracting measurements from drawings into structured data. Renderer-agnostic. |
| [`threejs-architecture`](threejs-architecture/SKILL.md) | turning that data into 3D geometry in three.js or react-three-fiber. |
| [`spatial-feedback-loop`](spatial-feedback-loop/SKILL.md) | directing an agent on any visual or spatial work, where prose is a poor way to say what is wrong. |

The first two are sequential and pair naturally: `plan-to-data` covers reading
the drawing and choosing the encoding, `threejs-architecture` covers what to do
with the result. The third is independent of both and applies to any visual
project, not only buildings.

## Why they exist separately from the code

The code in this repository describes one building. These describe how to build
something like it, which is the part that survives being pointed at a different
project.

`threejs-architecture` was originally researched and written by a planning
model before any code existed, then rewritten afterwards with everything the
build went on to learn. Doing the research once, up front, is much cheaper than
correcting scene-graph boilerplate for the first several sessions.
