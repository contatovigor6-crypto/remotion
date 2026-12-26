export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;

// The music runs at 120 beats a minute, so a beat is 15 frames. Every cut sits on one.
export const BEAT = 15;

// The 3D shots, in the order of the film: the beats on which they start.
// The scripts in ./studio read these numbers too, so that the pictures, the sound and
// the text cannot drift apart.
export const SHOTS = {
	hook: 0,
	front: 5,
	side: 8,
	curve: 9,
	gap: 11,
	proof: 35,
	field: 39,
	names: 51,
} as const;

export const DURATION = 71 * BEAT;

// What happens inside the shots, in frames of the film
export const CUES = {
	// The last slab before the gap is hit, falls flat, and nothing moves any more
	last: 195,
	floor: 210,
	// The picture is swiped away, and a lamp comes on over the gap
	swipe: 270,
	lamp: 339,
	// The request is typed, the last slab stands up again, the gap closes, the row runs on
	type: 385,
	typed: 448,
	rewind: 462,
	close: 484,
	go: 510,
	// The camera rises over the field, and the falling slabs uncover the poster line by line
	rise: 640,
	como: 690,
	editar: 696,
	bom: 705,
	video: 714,
	// The big slabs are pushed one after the other. They land 13 frames later, on a beat.
	perfil: 782,
	clientes: 812,
	proxima: 857,
	toque: 917,
} as const;

// The request that closes the gap
export const REQUEST = 'Corte o tempo morto entre as cenas 9 e 10.';

type Word = readonly [text: string, frame: number];

export type Phrase = {
	readonly from: number;
	readonly to: number;
	// The frame in which the first word falls, or null when a cut takes the text away
	readonly falls: number | null;
	// The first line starts here, and this is how tall its capitals should be, in pixels
	readonly top: number;
	readonly cap: number;
	// Each word appears when the narration says it, measured on the recording
	readonly lines: readonly (readonly Word[])[];
};

export const PHRASES: readonly Phrase[] = [
	{
		// No entrance: this has to be readable on the very first frame
		from: 0,
		to: 75,
		falls: 60,
		top: 290,
		cap: 100,
		lines: [
			[
				['POR', -5],
				['QUE', -5],
			],
			[
				['NINGUÉM', -5],
				['VÊ', -5],
			],
			[
				['O', -5],
				['SEU', -5],
				['VÍDEO', -5],
			],
			[
				['ATÉ', -5],
				['O', -5],
				['FIM?', -5],
			],
		],
	},
	{
		from: 75,
		to: 120,
		falls: null,
		top: 290,
		cap: 116,
		lines: [
			[
				['NUM', 75],
				['BOM', 79],
				['VÍDEO,', 86],
			],
			[
				['CADA', 106],
				['CENA', 113],
			],
		],
	},
	{
		from: 120,
		to: 135,
		falls: null,
		top: 290,
		cap: 170,
		lines: [[['DERRUBA', 118]]],
	},
	{
		from: 135,
		to: 165,
		falls: null,
		top: 330,
		cap: 150,
		lines: [
			[
				['A', 131],
				['PRÓXIMA.', 135],
			],
		],
	},
	{
		from: 165,
		to: 234,
		falls: null,
		top: 290,
		cap: 116,
		lines: [
			[
				['QUANDO', 169],
				['SOBRA', 178],
			],
			[
				['UM', 187],
				['ESPAÇO…', 194],
			],
		],
	},
	{
		from: 234,
		to: 279,
		falls: null,
		top: 290,
		cap: 116,
		lines: [
			[
				['A', 236],
				['PESSOA', 240],
			],
			[
				['VAI', 246],
				['EMBORA.', 252],
			],
		],
	},
	{
		from: 290,
		to: 340,
		falls: 332,
		top: 290,
		cap: 110,
		lines: [
			[
				['O', 290],
				['PROBLEMA', 296],
			],
			[
				['NÃO', 303],
				['É', 308],
				['A', 311],
				['SUA', 313],
			],
			[['CÂMERA.', 316]],
		],
	},
	{
		from: 340,
		to: 375,
		falls: null,
		top: 290,
		cap: 130,
		lines: [
			[
				['É', 340],
				['A', 343],
				['EDIÇÃO.', 346],
			],
		],
	},
	{
		from: 468,
		to: 525,
		falls: null,
		top: 290,
		cap: 116,
		lines: [
			[
				['E', 469],
				['O', 472],
				['CLAUDE', 476],
			],
			[
				['FAZ', 482],
				['O', 488],
				['CORTE.', 493],
			],
		],
	},
	{
		from: 525,
		to: 585,
		falls: null,
		top: 290,
		cap: 116,
		lines: [
			[
				['ESTE', 520],
				['ANÚNCIO', 527],
			],
			[
				['FOI', 537],
				['FEITO', 541],
				['ASSIM.', 549],
			],
		],
	},
	{
		from: 585,
		to: 662,
		falls: 641,
		top: 290,
		cap: 100,
		lines: [
			[
				['MAS', 588],
				['VOCÊ', 593],
			],
			[
				['PRECISA', 603],
				['SABER', 610],
			],
			[
				['O', 620],
				['QUE', 623],
				['PEDIR.', 627],
			],
		],
	},
];
