export const FPS = 30;

// 150 beats per minute
export const BEAT = 12;

// The first frame of every scene
export const CUTS = {
	problem: 144,
	quiet: 216,
	strike: 240,
	power: 288,
	pause: 336,
	mercy: 372,
	windings: 408,
	hunger: 444,
	sleep: 480,
	laziness: 516,
	roach: 552,
	escape: 588,
	question: 624,
	reveal: 672,
	nudge: 780,
	button: 816,
	or: 888,
} as const;

export const VIDEO_DURATION = 912;

// Where things break. Always on a sixteenth note, which takes 3 frames.
export const IMPACTS = {
	pause: 348,
	mercy: 390,
	windings: 426,
	hunger: 462,
	sleep: 498,
	laziness: 534,
	roach: 570,
	escape: 606,
	mask: 684,
} as const;

export type Hit = {readonly at: number; readonly force: number};

// Everything that shakes the picture. The sound effects land on the same frames.
const BODY_HITS: readonly Hit[] = [
	{at: 240, force: 1.5},
	{at: 252, force: 0.8},
	{at: 264, force: 0.8},
	{at: 276, force: 1},
	{at: 288, force: 0.7},
	{at: 294, force: 0.7},
	{at: 300, force: 1},
	{at: 306, force: 1.2},
	{at: IMPACTS.pause, force: 1.3},
	{at: 360, force: 0.4},
	{at: IMPACTS.mercy, force: 1},
	{at: IMPACTS.windings, force: 1.1},
	{at: 438, force: 0.4},
	{at: IMPACTS.hunger, force: 1},
	{at: IMPACTS.sleep, force: 0.8},
	{at: IMPACTS.laziness, force: 1.4},
	{at: IMPACTS.roach, force: 1.2},
	{at: IMPACTS.escape, force: 1.4},
	{at: 618, force: 0.4},
	{at: 624, force: 0.6},
	{at: 630, force: 0.7},
	{at: 642, force: 1},
	{at: 672, force: 0.5},
	{at: IMPACTS.mask, force: 1.4},
	{at: 702, force: 0.9},
	{at: 708, force: 1},
	{at: 714, force: 0.4},
	{at: 717, force: 0.4},
	{at: 720, force: 0.5},
	{at: CUTS.button, force: 1},
	{at: CUTS.button + 12, force: 1},
	{at: CUTS.button + 24, force: 1.1},
];

// How the openings B and C end
const CHALLENGE_HITS: readonly Hit[] = [
	{at: 96, force: 0.5},
	{at: 105, force: 0.5},
	{at: 117, force: 0.7},
	{at: 120, force: 1.4},
	{at: 132, force: 0.6},
];

export const HITS: Record<'dare' | 'pain' | 'machine', readonly Hit[]> = {
	dare: [
		{at: 12, force: 1.3},
		{at: 72, force: 1.4},
		{at: 78, force: 0.8},
		{at: 84, force: 0.6},
		{at: 102, force: 0.3},
		{at: 108, force: 0.4},
		{at: 114, force: 0.5},
		{at: 120, force: 1.1},
		{at: 126, force: 0.7},
		{at: 132, force: 0.4},
		...BODY_HITS,
	],
	pain: [
		{at: 9, force: 0.8},
		{at: 30, force: 1},
		{at: 54, force: 0.8},
		{at: 81, force: 0.8},
		...CHALLENGE_HITS,
		...BODY_HITS,
	],
	machine: [
		// Not on the very first frame, which has to be easy to read
		{at: 1, force: 0.9},
		{at: 12, force: 0.5},
		{at: 24, force: 0.8},
		{at: 39, force: 1},
		{at: 60, force: 0.9},
		{at: 72, force: 1.1},
		...CHALLENGE_HITS,
		...BODY_HITS,
	],
};
