"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Play, Pause, RotateCcw, Shuffle, Sparkles } from "lucide-react";

// Particle types (colors)
const COLORS = [
  "#ef4444", // red
  "#22c55e", // green
  "#3b82f6", // blue
  "#eab308", // yellow
  "#a855f7", // purple
  "#06b6d4", // cyan
];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  type: number;
}

// Preset attraction matrices that produce interesting behaviors
const PRESETS: { name: string; matrix: number[][] }[] = [
  {
    name: "Cells",
    matrix: [
      [0.5, -0.3, 0.0, 0.0, 0.0, 0.0],
      [0.3, 0.5, -0.3, 0.0, 0.0, 0.0],
      [0.0, 0.3, 0.5, -0.3, 0.0, 0.0],
      [0.0, 0.0, 0.3, 0.5, -0.3, 0.0],
      [0.0, 0.0, 0.0, 0.3, 0.5, -0.3],
      [-0.3, 0.0, 0.0, 0.0, 0.3, 0.5],
    ],
  },
  {
    name: "Chains",
    matrix: [
      [0.1, 0.5, -0.5, 0.0, 0.0, 0.0],
      [-0.5, 0.1, 0.5, -0.5, 0.0, 0.0],
      [0.0, -0.5, 0.1, 0.5, -0.5, 0.0],
      [0.0, 0.0, -0.5, 0.1, 0.5, -0.5],
      [0.0, 0.0, 0.0, -0.5, 0.1, 0.5],
      [0.5, 0.0, 0.0, 0.0, -0.5, 0.1],
    ],
  },
  {
    name: "Symbiosis",
    matrix: [
      [-0.1, 0.8, -0.8, 0.0, 0.0, 0.0],
      [0.8, -0.1, 0.8, -0.8, 0.0, 0.0],
      [-0.8, 0.8, -0.1, 0.8, -0.8, 0.0],
      [0.0, -0.8, 0.8, -0.1, 0.8, -0.8],
      [0.0, 0.0, -0.8, 0.8, -0.1, 0.8],
      [0.8, 0.0, 0.0, -0.8, 0.8, -0.1],
    ],
  },
  {
    name: "Hunters",
    matrix: [
      [0.3, 1.0, -1.0, 0.0, 0.0, 0.0],
      [-1.0, 0.3, 1.0, 0.0, 0.0, 0.0],
      [1.0, -1.0, 0.3, 0.0, 0.0, 0.0],
      [0.0, 0.0, 0.0, 0.3, 1.0, -1.0],
      [0.0, 0.0, 0.0, -1.0, 0.3, 1.0],
      [0.0, 0.0, 0.0, 1.0, -1.0, 0.3],
    ],
  },
  {
    name: "Clusters",
    matrix: [
      [1.0, 0.2, 0.2, 0.2, 0.2, 0.2],
      [0.2, 1.0, 0.2, 0.2, 0.2, 0.2],
      [0.2, 0.2, 1.0, 0.2, 0.2, 0.2],
      [0.2, 0.2, 0.2, 1.0, 0.2, 0.2],
      [0.2, 0.2, 0.2, 0.2, 1.0, 0.2],
      [0.2, 0.2, 0.2, 0.2, 0.2, 1.0],
    ],
  },
  {
    name: "Orbits",
    matrix: [
      [0.0, 0.6, 0.0, 0.0, 0.0, -0.6],
      [-0.6, 0.0, 0.6, 0.0, 0.0, 0.0],
      [0.0, -0.6, 0.0, 0.6, 0.0, 0.0],
      [0.0, 0.0, -0.6, 0.0, 0.6, 0.0],
      [0.0, 0.0, 0.0, -0.6, 0.0, 0.6],
      [0.6, 0.0, 0.0, 0.0, -0.6, 0.0],
    ],
  },
];

function generateRandomMatrix(): number[][] {
  const matrix: number[][] = [];
  for (let i = 0; i < 6; i++) {
    matrix[i] = [];
    for (let j = 0; j < 6; j++) {
      matrix[i][j] = Math.random() * 2 - 1; // -1 to 1
    }
  }
  return matrix;
}

export default function ParticleLife() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const animationRef = useRef<number>(0);

  const [isPlaying, setIsPlaying] = useState(true);
  const [particleCount, setParticleCount] = useState(800);
  const [numTypes, setNumTypes] = useState(6);
  const [friction, setFriction] = useState(0.5);
  const [attractionMatrix, setAttractionMatrix] = useState<number[][]>(
    PRESETS[0].matrix
  );
  const [forceRange, setForceRange] = useState(80);
  const [forceStrength, setForceStrength] = useState(1);
  const [selectedPreset, setSelectedPreset] = useState(0);

  const initParticles = useCallback(
    (width: number, height: number) => {
      const particles: Particle[] = [];
      for (let i = 0; i < particleCount; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: 0,
          vy: 0,
          type: Math.floor(Math.random() * numTypes),
        });
      }
      particlesRef.current = particles;
    },
    [particleCount, numTypes]
  );

  const updateParticles = useCallback(
    (width: number, height: number) => {
      const particles = particlesRef.current;
      const dt = 1;

      for (let i = 0; i < particles.length; i++) {
        let fx = 0;
        let fy = 0;

        for (let j = 0; j < particles.length; j++) {
          if (i === j) continue;

          const dx = particles[j].x - particles[i].x;
          const dy = particles[j].y - particles[i].y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist > 0 && dist < forceRange) {
            const attraction =
              attractionMatrix[particles[i].type][particles[j].type] *
              forceStrength;

            // Force function: repulsive at close range, attractive/repulsive at medium range
            let force = 0;
            const minDist = 20;

            if (dist < minDist) {
              // Strong repulsion at very close range (prevents overlap)
              force = (dist / minDist - 1) * 2;
            } else {
              // Attraction/repulsion based on matrix
              const normalizedDist = (dist - minDist) / (forceRange - minDist);
              force = attraction * (1 - normalizedDist);
            }

            fx += (dx / dist) * force;
            fy += (dy / dist) * force;
          }
        }

        // Apply force
        particles[i].vx += fx * dt;
        particles[i].vy += fy * dt;

        // Apply friction
        particles[i].vx *= 1 - friction * 0.1;
        particles[i].vy *= 1 - friction * 0.1;

        // Update position
        particles[i].x += particles[i].vx * dt;
        particles[i].y += particles[i].vy * dt;

        // Wrap around edges
        if (particles[i].x < 0) particles[i].x += width;
        if (particles[i].x >= width) particles[i].x -= width;
        if (particles[i].y < 0) particles[i].y += height;
        if (particles[i].y >= height) particles[i].y -= height;
      }
    },
    [attractionMatrix, friction, forceRange, forceStrength]
  );

  const draw = useCallback((ctx: CanvasRenderingContext2D) => {
    const particles = particlesRef.current;

    // Clear with fade effect for trails
    ctx.fillStyle = "rgba(10, 10, 10, 0.3)";
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    // Draw particles
    for (const particle of particles) {
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = COLORS[particle.type];
      ctx.fill();
    }
  }, []);

  const animate = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (isPlaying) {
      updateParticles(canvas.width, canvas.height);
    }
    draw(ctx);

    animationRef.current = requestAnimationFrame(animate);
  }, [isPlaying, updateParticles, draw]);

  // Initialize canvas and particles
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resizeCanvas = () => {
      const container = canvas.parentElement;
      if (container) {
        canvas.width = container.clientWidth;
        canvas.height = container.clientHeight;
        initParticles(canvas.width, canvas.height);
      }
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    return () => {
      window.removeEventListener("resize", resizeCanvas);
    };
  }, [initParticles]);

  // Animation loop
  useEffect(() => {
    animationRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationRef.current);
  }, [animate]);

  const handleReset = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      initParticles(canvas.width, canvas.height);
    }
  };

  const handleRandomize = () => {
    setAttractionMatrix(generateRandomMatrix());
    setSelectedPreset(-1);
  };

  const handlePreset = (index: number) => {
    setSelectedPreset(index);
    setAttractionMatrix(PRESETS[index].matrix);
    handleReset();
  };

  return (
    <div className="flex flex-col h-screen bg-[#0a0a0a] text-neutral-200">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-neutral-800">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Particle Life
          </h1>
          <p className="text-sm text-neutral-500">
            Emergent artificial life from simple attraction rules
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setIsPlaying(!isPlaying)}
            className="bg-neutral-900 border-neutral-700 hover:bg-neutral-800"
          >
            {isPlaying ? (
              <Pause className="h-4 w-4" />
            ) : (
              <Play className="h-4 w-4" />
            )}
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={handleReset}
            className="bg-neutral-900 border-neutral-700 hover:bg-neutral-800"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={handleRandomize}
            className="bg-neutral-900 border-neutral-700 hover:bg-neutral-800"
          >
            <Shuffle className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Canvas */}
        <div className="flex-1 relative">
          <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
        </div>

        {/* Sidebar */}
        <aside className="w-80 border-l border-neutral-800 p-4 overflow-y-auto">
          {/* Presets */}
          <div className="mb-6">
            <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-neutral-500" />
              Presets
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {PRESETS.map((preset, index) => (
                <Button
                  key={preset.name}
                  variant="outline"
                  size="sm"
                  onClick={() => handlePreset(index)}
                  className={`${
                    selectedPreset === index
                      ? "bg-neutral-700 border-neutral-600"
                      : "bg-neutral-900 border-neutral-700 hover:bg-neutral-800"
                  }`}
                >
                  {preset.name}
                </Button>
              ))}
            </div>
          </div>

          {/* Parameters */}
          <div className="space-y-5">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span>Particles</span>
                <span className="text-neutral-500">{particleCount}</span>
              </div>
              <Slider
                value={[particleCount]}
                onValueChange={([v]) => setParticleCount(v)}
                onValueCommit={handleReset}
                min={100}
                max={2000}
                step={100}
                className="cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-sm mb-2">
                <span>Particle Types</span>
                <span className="text-neutral-500">{numTypes}</span>
              </div>
              <Slider
                value={[numTypes]}
                onValueChange={([v]) => setNumTypes(v)}
                onValueCommit={handleReset}
                min={2}
                max={6}
                step={1}
                className="cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-sm mb-2">
                <span>Friction</span>
                <span className="text-neutral-500">{friction.toFixed(2)}</span>
              </div>
              <Slider
                value={[friction]}
                onValueChange={([v]) => setFriction(v)}
                min={0}
                max={1}
                step={0.05}
                className="cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-sm mb-2">
                <span>Force Range</span>
                <span className="text-neutral-500">{forceRange}px</span>
              </div>
              <Slider
                value={[forceRange]}
                onValueChange={([v]) => setForceRange(v)}
                min={30}
                max={200}
                step={10}
                className="cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-sm mb-2">
                <span>Force Strength</span>
                <span className="text-neutral-500">
                  {forceStrength.toFixed(1)}x
                </span>
              </div>
              <Slider
                value={[forceStrength]}
                onValueChange={([v]) => setForceStrength(v)}
                min={0.1}
                max={3}
                step={0.1}
                className="cursor-pointer"
              />
            </div>
          </div>

          {/* Attraction Matrix */}
          <div className="mt-6">
            <h3 className="text-sm font-medium mb-3">Attraction Matrix</h3>
            <div className="bg-neutral-900 rounded-lg p-3 border border-neutral-800">
              <div className="grid gap-1" style={{ gridTemplateColumns: `24px repeat(${numTypes}, 1fr)` }}>
                {/* Header row */}
                <div />
                {Array.from({ length: numTypes }).map((_, i) => (
                  <div
                    key={`h-${i}`}
                    className="w-6 h-6 rounded-sm"
                    style={{ backgroundColor: COLORS[i] }}
                  />
                ))}

                {/* Matrix rows */}
                {Array.from({ length: numTypes }).map((_, i) => (
                  <>
                    <div
                      key={`r-${i}`}
                      className="w-6 h-6 rounded-sm"
                      style={{ backgroundColor: COLORS[i] }}
                    />
                    {Array.from({ length: numTypes }).map((_, j) => {
                      const value = attractionMatrix[i]?.[j] ?? 0;
                      const intensity = Math.abs(value);
                      const color =
                        value > 0
                          ? `rgba(34, 197, 94, ${intensity})`
                          : value < 0
                          ? `rgba(239, 68, 68, ${intensity})`
                          : "transparent";
                      return (
                        <div
                          key={`${i}-${j}`}
                          className="w-full aspect-square rounded-sm border border-neutral-700"
                          style={{ backgroundColor: color }}
                          title={`${COLORS[i].slice(1)} → ${COLORS[j].slice(1)}: ${value.toFixed(2)}`}
                        />
                      );
                    })}
                  </>
                ))}
              </div>
              <div className="flex justify-between text-xs text-neutral-500 mt-2">
                <span className="text-red-500">Repel</span>
                <span className="text-green-500">Attract</span>
              </div>
            </div>
          </div>

          {/* Info */}
          <div className="mt-6 p-4 bg-neutral-900 rounded-lg border border-neutral-800">
            <h3 className="text-sm font-medium mb-2">How it works</h3>
            <p className="text-xs text-neutral-400 leading-relaxed">
              Each particle type interacts with others based on the attraction
              matrix. Positive values create attraction, negative values create
              repulsion. These simple rules produce complex emergent behaviors —
              cells, chains, symbiosis, and hunting patterns.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
