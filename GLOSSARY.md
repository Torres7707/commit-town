# commit-town

A pixel town grown from one GitHub User's contributions over the past year. Every day becomes one Plot, and the day's Contribution Count decides what stands on it.

## Language

### Contributions

**GitHub User**:
The person whose town is shown, identified by their GitHub username (login). Anyone can look up any public GitHub User; no sign-in is involved.
_Avoid_: account, member, player

**Contribution Calendar**:
The per-day record of a GitHub User's contributions over the past year, as GitHub counts them for the profile contribution graph.
_Avoid_: heatmap, activity graph, commit history

**Contribution Day**:
One date in the Contribution Calendar together with its Contribution Count.
_Avoid_: entry, cell, square

**Contribution Count**:
The number of contributions GitHub credits to a GitHub User on one Contribution Day. Commits are only one kind of contribution.
_Avoid_: commit count, activity score

**Contribution Source**:
Where a Contribution Calendar comes from: GitHub itself, or a stand-in that returns made-up calendars.
_Avoid_: provider, fetcher, API

### Town

**Town**:
The picture of one GitHub User's Contribution Calendar: one Plot per Contribution Day, laid out in date order and joined by Roads.
_Avoid_: city, village, map, board

**Plot**:
The square of land in the Town that belongs to one Contribution Day.
_Avoid_: tile, lot, cell, block

**Building**:
What stands on a Plot whose Contribution Count is above zero. Its size comes from its Building Tier.
_Avoid_: house (as the general term), structure

**Building Tier**:
The size class of a Building, from a small cottage (1) up to the tallest building in town (5), chosen by where the day's Contribution Count sits among the same GitHub User's other non-zero Contribution Days that year (ADR-0005). Within one Town, more contributions never give a lower tier and equal counts share a tier; tiers from different Towns can't be compared.
_Avoid_: level, rank, quartile

**Grass Plot**:
A Plot whose Contribution Count is zero. It grows grass and may carry a tree, but never a Building.
_Avoid_: empty tile, vacant lot

**Road**:
Pixel paths between groups of Plots that make the Town read as streets. Roads belong to no Contribution Day.
_Avoid_: street, path, separator

**Town Layout**:
Where every Plot, Building, tree and Road sits in the Town, before it is drawn.
_Avoid_: grid, scene, model

### Sharing

**Share Link**:
The address that opens a given GitHub User's Town, in the form `/u/<username>`.
_Avoid_: permalink, profile URL

**Town Image**:
The same Town as on the Share Link page, served on its own as a standalone SVG at `/u/<username>/town.svg`, so it can be embedded in a GitHub README. When it can't show a Town it shows a small error picture instead (ADR-0006).
_Avoid_: badge, card, widget, embed

**README Snippet**:
The Markdown a GitHub User pastes into a README to show their Town Image, linking to their Share Link.
_Avoid_: embed code, badge code
