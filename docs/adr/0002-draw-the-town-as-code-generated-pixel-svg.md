# Draw the Town as code-generated pixel SVG

The Town is drawn by code, pixel by pixel, into a standalone SVG string: Buildings, trees, Roads and grass are all small pixel grids defined in source, and nothing loads image files, fonts or other assets. We chose this because the second version will serve the same Town as an SVG image embedded in a GitHub profile README, where only a self-contained SVG works (GitHub's image proxy strips scripts and external references). Sprite-sheet PNGs or a canvas renderer would look the same in the browser, but they could not be reused there.

## Consequences

- Turning a Contribution Calendar into a Town Layout, and a Town Layout into SVG, are pure functions with no dependency on React, the DOM, Next.js or the network. The web page shows their output, and a later SVG route can return it unchanged.
- The same Contribution Calendar always gives byte-identical SVG. Any variety (which tree, which roof colour) comes from a seed derived from the Contribution Day, never from `Math.random` or the current time.
- The SVG uses `shape-rendering="crispEdges"` and integer coordinates so pixels stay sharp at any scale. It contains no `<script>`, no `<image>`, no external `href`, and no web fonts.
- The look is an original warm, wood-toned pixel style. It must not copy the art, characters or palette of any existing game.
