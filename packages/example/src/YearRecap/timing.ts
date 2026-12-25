// Every time in this folder is counted in frames at 30 fps.
export const FPS = 30;

// The soundtrack runs at 120 BPM, so every page turns on a beat.
export const BEAT = 15;

// The reel that the twelve months edit: 25 seconds, 11 pages of a wall calendar.
export const REEL_DURATION = 750;

// The whole video: 5 seconds of building, a rewind, then the reel.
export const REWIND_START = 136;
export const REEL_START = 150;
export const VIDEO_DURATION = REEL_START + REEL_DURATION;

export type SceneId =
	| 'months'
	| 'flew'
	| 'villain'
	| 'hero'
	| 'cut'
	| 'present'
	| 'people'
	| 'breathe'
	| 'countdown'
	| 'newYear'
	| 'outro';

// How a page gives way to the next one
export type Exit = 'flip' | 'snip' | 'iris' | 'cut';

export type SceneTiming = {
	readonly id: SceneId;
	// Frame of the reel on which this page takes over
	readonly from: number;
	readonly exit: Exit;
	// When each word is spoken, in frames since the page took over
	readonly before: readonly number[];
	readonly key: number;
	readonly after: readonly number[];
	// The moment that is shown on a thumbnail and while the page is being built
	readonly still: number;
};

export const SCENES: readonly SceneTiming[] = [
	{
		id: 'months',
		from: 0,
		exit: 'flip',
		before: [1],
		key: 12,
		after: [],
		still: 22,
	},
	{
		id: 'flew',
		from: 60,
		exit: 'flip',
		before: [1],
		key: 16,
		after: [],
		still: 34,
	},
	{
		id: 'villain',
		from: 120,
		exit: 'flip',
		before: [1],
		key: 10,
		after: [],
		still: 24,
	},
	{
		id: 'hero',
		from: 165,
		exit: 'flip',
		before: [1],
		key: 8,
		after: [],
		still: 26,
	},
	{
		id: 'cut',
		from: 210,
		exit: 'snip',
		before: [1],
		key: 10,
		after: [],
		still: 14,
	},
	{
		id: 'present',
		from: 255,
		exit: 'flip',
		before: [1],
		key: 8,
		after: [],
		still: 23,
	},
	{
		id: 'people',
		from: 300,
		exit: 'iris',
		before: [1, 7],
		key: 13,
		after: [26, 34, 56, 67, 73],
		still: 92,
	},
	{
		id: 'breathe',
		from: 435,
		exit: 'cut',
		before: [2],
		key: 21,
		after: [],
		still: 40,
	},
	{
		id: 'countdown',
		from: 495,
		exit: 'cut',
		before: [],
		key: 0,
		after: [],
		still: 8,
	},
	{
		id: 'newYear',
		from: 555,
		exit: 'flip',
		before: [1],
		key: 10,
		after: [],
		still: 62,
	},
	{
		id: 'outro',
		from: 645,
		exit: 'cut',
		before: [1, 11],
		key: 16,
		after: [36, 72, 78],
		still: 90,
	},
];

export const MONTHS = [
	{name: 'jan', long: 'janeiro', days: 31, color: '#4C5BFF'},
	{name: 'fev', long: 'fevereiro', days: 28, color: '#FF5CAB'},
	{name: 'mar', long: 'março', days: 31, color: '#22BF83'},
	{name: 'abr', long: 'abril', days: 30, color: '#9A6BFF'},
	{name: 'mai', long: 'maio', days: 31, color: '#FFC62E'},
	{name: 'jun', long: 'junho', days: 30, color: '#FF6A2B'},
	{name: 'jul', long: 'julho', days: 31, color: '#3DBDF5'},
	{name: 'ago', long: 'agosto', days: 31, color: '#D7A143'},
	{name: 'set', long: 'setembro', days: 30, color: '#FF8A80'},
	{name: 'out', long: 'outubro', days: 31, color: '#1FC9C1'},
	{name: 'nov', long: 'novembro', days: 30, color: '#A5B0FF'},
	{name: 'dez', long: 'dezembro', days: 31, color: '#F0443A'},
] as const;

export const getSceneIndex = (reelFrame: number) =>
	SCENES.reduce(
		(found, scene, index) => (reelFrame >= scene.from ? index : found),
		0,
	);

export const getSceneDuration = (index: number) =>
	(SCENES[index + 1]?.from ?? REEL_DURATION) - SCENES[index].from;
