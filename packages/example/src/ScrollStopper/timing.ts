export const FPS = 30;

// 112.5 beats per minute
export const BEAT = 16;

// The first frame of every part
export const CUTS = {
	scroll: 54,
	type: 106,
	color: 172,
	motion: 220,
	sound: 276,
	drop: 320,
	desk: 384,
	ads: 480,
	layers: 640,
	callback: 768,
	offer: 832,
} as const;

export const VIDEO_DURATION = 992;

export const AD_DURATION = BEAT * 2;

// The frames at which the words are spoken
export const CUES = {
	scroll: [59, 65, 72, 81],
	type: [109, 112, 136, 141, 149],
	color: [173, 175, 183, 191],
	motion: [221, 223, 233, 247],
	sound: [278, 281, 292],
	click: 308,
	win: [320, 328],
	desk: [391, 398, 425, 431, 432],
	layers: [654, 674, 696, 717, 731],
	callback: [776, 787, 792, 797, 806],
	offer: [839, 842, 854],
	comment: 886,
	keyword: 901,
	send: 928,
} as const;
