# Night Shift Operator: Retro-Futuristic Mission Patch

[![make.fun](https://make.fun/badge/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e.svg)](https://make.fun/bounty/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e)
[![rank](https://make.fun/badge/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e/marzukymavlogig-cloud/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e/rank.svg)](https://make.fun/bounty/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e)
[![reward](https://make.fun/badge/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e/marzukymavlogig-cloud/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e/reward.svg)](https://make.fun/bounty/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e)

Entry for the make.fun bounty
[Night Shift Operator: Retro-Futuristic Mission Patch](https://make.fun/bounty/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e):
one original illustration card for an autonomous night-shift AI operator,
made as a retro-futuristic mission patch.

![Night Shift Operator mission patch](entry.png)

## The patch

A circular sleeve patch fills the frame: a cream stitched ring on deep
navy, a bold robot operator in a communications headset with a glowing
teal visor, a burnt-orange crescent moon behind it, a thin orbital ring,
and large four-point stars. The palette is deliberately limited — deep
navy, cream, burnt orange, teal and mustard — in flat mid-century
screen-print shapes with thick outlines, so the emblem stays readable at
patch size. Lettering is kept to exactly two crisp elements: **NIGHT
SHIFT** curved along the top of the ring and **03:00** on a mustard banner
tab at the bottom.

The artwork was generated as a 1024×1024 illustration, inspected visually
for correct lettering and composition, then converted to a 256-colour
palette PNG (390,670 bytes, well under the 1 MiB gate) with no visible
loss for this flat-colour design. `main.ts` grades that palette
deterministically — a saturation lift so the burnt orange and teal pop,
plus slightly deepened shadows under the cream ring — and marks the
result with a `tEXt` chunk so re-running on the graded file is a no-op.

## Run

Node 22, no dependencies, no network. The program grades the bundled
`entry.png` palette (resolved relative to `main.ts`) and writes the
result atomically to `$MAKEFUN_OUTPUT_DIR/entry.png`, after checking the
PNG signature, every chunk CRC, the 1024×1024 dimensions and the 1 MiB
size limit:

```sh
MAKEFUN_OUTPUT_DIR=/output node main.ts
```

Output: `/output/entry.png`, 1024×1024 PNG.
