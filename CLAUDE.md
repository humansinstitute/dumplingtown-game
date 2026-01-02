# Dumpling Town

A cute Japanese-themed life simulation game built with vanilla JavaScript and HTML5 Canvas.

## Running the Game

Open `index.html` in a browser, or use a local server:
```bash
python -m http.server 8080
# or
npx serve .
```

## Architecture

| File | Purpose |
|------|---------|
| `game.js` | Main game controller, state machine, input handling, quest system |
| `renderer.js` | Canvas 2D rendering, draws dumplings/buildings/UI |
| `entities.js` | Entity classes (Player, NPC, House, Decoration) |
| `world.js` | Town layout, tile map, house definitions, collision detection |
| `nostr.js` | Nostr authentication (NIP-07 extension or ephemeral keypairs) |
| `index.html` | Entry point, fullscreen canvas, CSS styling |

## Game States

The game uses a state machine (`GameState` enum in game.js):

- `START` - Title screen with Nostr login
- `CHARACTER_SELECT` - Choose dumpling filling type
- `PLAYING` - Main overworld exploration
- `DIALOGUE` - NPC conversation with branching choices
- `INSIDE_BUILDING` - Interior exploration (homes, shops)
- `SHOPPING` - Shop UI for purchasing items
- `INVENTORY` - View/equip owned items
- `SLEEPING` - Sleep transition animation

## Key Systems

### Dialogue Trees
NPCs have branching dialogue defined in `world.js`. Each node has:
- `text` - What the NPC says
- `choices` - Array of player responses with `next` pointing to next node
- `questCheck` - Optional quest state to check
- `questProgress` - Advances quest state when reached
- `reward` - Optional coin reward

### Quest System
Tracked in `game.activeQuests` object. Example quest flow:
```
ebiDelivery: 'none' -> 'active' -> 'delivered' -> 'complete'
```

### Equipment Slots
Players can equip items to three slots:
- `hat` - Worn on head
- `accessory` - Side decoration
- `held` - Carried item

### NPC Behavior
NPCs have wandering behavior with:
- `wanderArea` - Bounds they patrol within
- `homeHouse` - House they may be inside
- `isIndoors` - Toggle between indoor/outdoor state

### Player Home
The player's home supports:
- Free movement inside
- Bed for sleeping (restores energy, time passes)
- Decoration placement (P to place, X to pick up)

## Controls

| Key | Action |
|-----|--------|
| WASD/Arrows | Move |
| E/Space | Interact/Confirm |
| Escape | Back/Cancel |
| I | Open inventory |
| P | Place decoration (in home) |
| X | Pick up decoration (in home) |
| 1-4 | Select dialogue choices |

## Rendering

Uses 2x pixel art scaling on canvas. Camera follows player with smooth scrolling in overworld. Buildings cast shadows and have kawaii-style designs matching owner's filling type.

## Nostr Integration

- Uses NIP-07 browser extension if available
- Falls back to ephemeral keypair generation
- Player npub displayed on character select screen
