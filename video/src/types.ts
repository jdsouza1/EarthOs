/** The shape of video/brief-data.json, written by scripts/generate_brief_script.py. */
export type Scene = {
  id: string;
  narration: string;
  captions: string[];
  estimateSec: number;
  /** Length of the voice for this scene, once scripts/generate_brief_audio.py has run. */
  audioSec: number | null;
  durationSec: number;
  startSec: number;
  /** Pairs of [character position in the narration, seconds into the scene], written with the voice. Absent for a silent render. */
  marks?: [number, number][] | null;
};

export type Area = {
  id: string;
  name: string;
  score: number;
  status: string;
  /** span: 1M = against last month's issue, 1Y = against a year earlier (used until a second issue exists). */
  delta: { value: number; text: string; since: string; span: string } | null;
};

export type Mover = {
  name: string;
  tierId: string;
  valueText: string;
  unit: string;
  period: string;
  change1yText: string | null;
  scoreChange: number;
  spark: number[];
  sourceName: string;
  kind: string;
  /** Shown under the figure where it could be misread, e.g. the baseline of a temperature reading. */
  note: string | null;
};

export type Context = {
  type: string;
  dateLabel: string;
  text: string;
  kind: string;
  sourceName: string;
  sourceUrl: string;
};

export type Labelled = { kind: string; name: string };

/** The editor's own line that opens the video. Shown with its label so it is not taken for a measured fact. */
export type Hook = { label: string; text: string };

/** The month's top story, from data/brief_stories. */
export type Story = {
  areas: string[];
  headline: string;
  whatHappened: string;
  sources: Labelled[];
  hitsHome: string;
  homeSource: Labelled;
};

export type BriefProps = {
  version: number;
  month: string;
  label: string;
  title: string;
  asOf: string;
  issued: string;
  indicatorCount: number;
  theme: Record<string, string>;
  siteUrl: string;
  reportUrl: string;
  audio: { file: string; model: string; voice: string; durationSec: number } | null;
  totalSec: number;
  scenes: Scene[];
  scoreboard: Area[];
  mover: Mover | null;
  context: Context | null;
  hook: Hook | null;
  story: Story | null;
  transcript: string;
};

/** The shape of video/why-data.json, written by scripts/generate_why_script.py. */
export type WhyProps = {
  version: number;
  film: string;
  title: string;
  /** Shown during the storytelling scenes, so the words are not taken for measured data. */
  voiceTag: string;
  asOf: string;
  theme: Record<string, string>;
  siteUrl: string;
  address: string;
  audio: { file: string; model: string; voice: string; durationSec: number } | null;
  totalSec: number;
  scenes: Scene[];
  species: { text: string; kind: string; sourceName: string };
  areas: { id: string; name: string; question: string; score: number }[];
  proof: { id: string; title: string; headline: string; kind: string; sourceName: string }[];
  transcript: string;
};
