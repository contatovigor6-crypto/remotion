export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;

// The music runs at 100 beats a minute, so a beat is 18 frames and cuts can sit on it
export const BEAT = 18;

// Where each scene starts, in frames. All of them are on a beat.
export const SCENES = {
	hook: 0,
	raw: 6 * BEAT,
	ask: 14 * BEAT,
	reframe: 20 * BEAT,
	rhythm: 24 * BEAT,
	warm: 27 * BEAT,
	title: 30 * BEAT,
	done: 33 * BEAT,
	offer: 40 * BEAT,
	call: 49 * BEAT,
} as const;

export const DURATION = 55 * BEAT;

// What the narration says, measured on the recording
export const CUES = {
	raw: {sentence: 112, horizontal: 176, noCut: 207, noMusic: 234},
	done: 600,
	offer: {first: 724, professional: 798, claude: 845},
	call: 886,
} as const;

// The four requests: each is typed while the narration says it
export const REQUESTS = {
	reframe: {text: 'Enquadre para o celular.', from: 364, to: 400},
	rhythm: {text: 'Corte no ritmo.', from: 436, to: 462},
	warm: {text: 'Aqueça as cores.', from: 488, to: 514},
	title: {text: 'Coloque o título.', from: 542, to: 566},
} as const;
