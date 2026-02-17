# Particle Life

Emergent artificial life simulation where particles of different types interact based on simple attraction and repulsion rules. Watch as complex behaviors emerge from elementary physics — cells, chains, symbiosis, and hunting patterns.

**Live:** https://particle-life-neon.vercel.app

## Features

- 6 particle types with unique interactions
- Configurable attraction matrix (positive = attract, negative = repel)
- 6 curated presets: Cells, Chains, Symbiosis, Hunters, Clusters, Orbits
- Randomize button for discovering new emergent behaviors
- Adjustable parameters: particle count, friction, force range, force strength
- Real-time visualization with motion trails
- Visual matrix display showing attraction relationships

## How It Works

Each particle experiences forces from nearby particles based on its type and their type. The attraction matrix defines the relationship:

- **Positive values**: Particles attract each other
- **Negative values**: Particles repel each other
- **Near zero**: Minimal interaction

These simple rules produce complex emergent behaviors:

- **Cells**: Particles cluster into membrane-like structures
- **Chains**: Linked structures that snake across the canvas
- **Symbiosis**: Intertwined orbits and codependent clusters
- **Hunters**: Chase-and-flee dynamics between groups
- **Clusters**: Same types clump together, different types mingle
- **Orbits**: Circular motion patterns and vortices

## Tech Stack

- Next.js 16
- TypeScript
- Tailwind CSS v4
- shadcn/ui
- Lucide React icons
- HTML Canvas

## Development

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Credits

Inspired by the Particle Life project and research on artificial life systems. The concept demonstrates how complexity can emerge from simple interaction rules.
