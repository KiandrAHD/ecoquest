# 03 — Worldbuilding and Narrative Design

## 1. Canon status

The world name **Verdantia** and all names below are working proposals. They are not final canon until the product owner approves them. Agents may use them in prototypes but must keep names centralized in content data so they can be renamed without code rewrites.

## 2. World premise

Verdantia is a fictional region whose communities are experiencing ecological imbalance. The problems are connected: waste affects waterways, damaged ecosystems affect local livelihoods, and resource choices influence the long-term health of the region.

The story should avoid presenting environmental issues as isolated textbook facts. Players discover how everyday decisions, community cooperation, infrastructure, and long-term stewardship affect the world.

## 3. Proposed regions

| Region | Narrative role | Educational themes |
|---|---|---|
| Greenhaven Village | Starting area and safe tutorial | Community, daily habits, shared responsibility |
| Whispering Woods | First major exploration region | Biodiversity, habitat loss, conservation |
| Silverstream River | Investigation and evidence gathering | Water pollution, watershed, clean water |
| Emberfield Town | Community and consumption conflict | Waste sorting, reuse, circular economy |
| Sunpeak Highlands | Resource and infrastructure decisions | Renewable energy, energy efficiency |
| The Forgotten Sanctuary | Final convergence region | Interdependence, restoration, collective action |

One connected overworld is preferred, but the first release may load regions as separate maps connected by transitions if this is safer and more performant.

## 4. Narrative structure

Recommended structure:
- Prologue: arrival in Greenhaven and introduction to the central problem.
- Chapter 1: investigate an early ecological disturbance.
- Chapter 2: discover that the problem affects more than one region.
- Chapter 3: help communities address connected challenges.
- Finale: decide how the communities will cooperate and evaluate the long-term consequences.

The exact chapter count and length remain open design decisions. Build the content model so episodes can be added without changing core engine code.

## 5. Narrative delivery

Use four complementary channels:
1. NPC dialogue for relationships, information, and choices.
2. Cutscenes for major emotional or plot beats.
3. Environmental storytelling through changed locations, props, signs, and visual clues.
4. Explorer's Journal for collected records, context, and recap.

Keep dialogue concise and age-appropriate. Environmental explanations should be accurate and reviewed; avoid oversimplified claims that imply a single action solves complex ecological issues.

## 6. Character design

Create a character registry with stable IDs and data-driven definitions. Proposed roles:
- Player protagonist: the person who arrives in the region and becomes involved in the community's problems.
- Local guide: introduces the area and helps the player understand the first objective.
- Community organizer: coordinates local action and represents collective decision-making.
- Researcher or naturalist: provides evidence and ecological context.
- Local residents: show different needs, concerns, and perspectives.

Names, identities, visual designs, motivations, and dialogue are not finalized. Do not invent a fixed protagonist biography or canon character name without approval.

## 7. Central conflict

The central conflict should be systemic rather than a simplistic villain. Human choices, weak infrastructure, short-term incentives, and lack of coordination have created interconnected environmental problems.

A person or organization may contribute to the conflict, but the narrative should show causes, trade-offs, accountability, and paths to repair. Avoid making one character solely responsible for every problem.

## 8. Choices and consequences

Each major choice should be recorded with:
- Choice ID.
- Selected option ID.
- Timestamp or sequence number.
- Resulting story flags/effects.
- Optional chapter or context ID.

Consequences may be delayed. The game should provide feedback through changed NPC dialogue, regional visuals, quest availability, journal records, or ending conditions.

## 9. Ending framework

Proposed ending archetypes:
- **A New Beginning:** communities cooperate and meaningful restoration is underway.
- **A Fragile Balance:** some improvements are achieved, but unresolved challenges remain.
- **The Last Echo:** missed opportunities and poor coordination leave the world in a worse state.

These are narrative directions, not moral labels for the player. Endings should reflect accumulated decisions and world state, not one arbitrary final button.

Use deterministic rule evaluation with explicit priorities and a documented fallback ending. Test ties and incomplete state.

## 10. Narrative safety and quality

- Avoid shaming players for imperfect choices.
- Explain consequences without claiming that one individual can solve systemic problems alone.
- Make optional content optional.
- Ensure all essential story context is accessible without finding every collectible.
- Provide recap or journal support after long breaks.
- Avoid choices that are only cosmetic unless clearly presented as such.
