import { useRef, useState } from "react";
import { Scene } from "./Scene";
import type { CameraPreset } from "./Scene";

const PRESETS: { id: CameraPreset; label: string }[] = [
  { id: "front", label: "Front" },
  { id: "three-quarter", label: "3/4" },
  { id: "side", label: "Side" },
];

const DEFAULT_URL = "https://example.com";

export function IphoneMockup() {
  const [url, setUrl] = useState(DEFAULT_URL);
  const [input, setInput] = useState(DEFAULT_URL);
  const sceneRef = useRef<{ goToPreset: (p: CameraPreset) => void } | null>(null);

  const load = () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    setUrl(withScheme);
  };

  return (
    <div className="relative h-dvh w-full bg-[#0d0d10] text-white overflow-hidden">
      {/* 3D viewport */}
      <Scene ref={sceneRef} url={url} />

      {/* Top-left: title */}
      <div className="absolute top-6 left-6 z-10 pointer-events-none">
        <h1 className="text-xl font-semibold tracking-tight">iPhone Mockup</h1>
        <p className="text-xs text-white/50 mt-1">Drop any iframe-friendly URL on the screen.</p>
      </div>

      {/* Bottom-center: URL input */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 flex gap-2 items-center bg-black/60 backdrop-blur border border-white/10 rounded-full px-2 py-2 shadow-lg">
        <input
          className="bg-transparent outline-none px-4 py-1.5 text-sm w-[380px] placeholder:text-white/30"
          placeholder="https://your-prototype.com"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && load()}
        />
        <button
          onClick={load}
          className="bg-white text-black text-sm font-medium px-4 py-1.5 rounded-full hover:bg-white/90 transition"
        >
          Load
        </button>
      </div>

      {/* Top-right: camera presets */}
      <div className="absolute top-6 right-6 z-10 flex gap-1 bg-black/60 backdrop-blur border border-white/10 rounded-full p-1">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            onClick={() => sceneRef.current?.goToPreset(p.id)}
            className="text-xs px-3 py-1.5 rounded-full hover:bg-white/10 transition"
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Bottom-left: hint */}
      <div className="absolute bottom-6 left-6 z-10 pointer-events-none text-xs text-white/40 max-w-[240px]">
        Click-drag to rotate · scroll to zoom · idle 4s auto-rotates.
        <br />
        Tip: Many sites block iframes. Use Figma embed URLs or your own staging deploys.
      </div>
    </div>
  );
}
