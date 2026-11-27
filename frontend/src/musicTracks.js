export const COLLECTIONS = [
  { id: "ambient", name: "Ambient", description: "Continuous environmental soundscapes.", artwork: null },
  { id: "focus", name: "Focus", description: "Background music for concentration.", artwork: null },
  { id: "reset", name: "Reset", description: "Calming sounds for taking a break.", artwork: null },
];

export const TRACKS = [
  { id: "rain", collection: "ambient", title: "Rainfall", artist: "Unknown", src: "/audio/ambient/rainfall.mp3", license: "Pixabay Content License", status: "manual-download-required", available: false },
  { id: "ocean", collection: "ambient", title: "Ocean waves", artist: "Unknown", src: "/audio/ambient/ocean-waves.mp3", license: "Pixabay Content License", status: "manual-download-required", available: false },
  { id: "forest", collection: "ambient", title: "Forest ambience", artist: "Unknown", src: "/audio/ambient/forest.mp3", license: "Pixabay Content License", status: "manual-download-required", available: false },
  { id: "stream", collection: "ambient", title: "Flowing stream", artist: "Unknown", src: "/audio/ambient/stream.mp3", license: "Pixabay Content License", status: "manual-download-required", available: false },
  { id: "wind", collection: "ambient", title: "Wind", artist: "Unknown", src: "/audio/ambient/wind.mp3", license: "Pixabay Content License", status: "manual-download-required", available: false },
  { id: "instrumental", collection: "ambient", title: "Soft instrumental ambience", artist: "Unknown", src: "/audio/ambient/soft-instrumental.mp3", license: "Pixabay Content License", status: "manual-download-required", available: false },
  { id: "generated-wind", collection: "ambient", title: "Generated Wind", artist: "Generated", src: null, generated: true, available: true, status: "web-audio" },
  { id: "deep-relax", collection: "reset", title: "Deep Relaxing Meditation Music", artist: "Alexander Blu", src: "/audio/deep-relaxing-meditation-music.mp3", license: "CC BY 4.0", status: "available", available: true, source: "https://www.youtube.com/watch?v=..." },
];
