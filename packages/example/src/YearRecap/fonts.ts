import {loadFont} from '@remotion/fonts';
import {staticFile} from 'remotion';

export const SANS = 'Year Recap Archivo';
export const SERIF = 'Year Recap Instrument Serif';
export const MONO = 'Year Recap JetBrains Mono';

// Text is measured while rendering, so nothing is drawn before this resolves.
export const fontsLoaded = Promise.all([
	loadFont({
		family: SANS,
		url: staticFile('year-recap/archivo.woff2'),
		weight: '100 900',
		stretch: '62% 125%',
	}),
	loadFont({
		family: SERIF,
		url: staticFile('year-recap/instrument-serif-italic.woff2'),
		weight: '400',
	}),
	loadFont({
		family: MONO,
		url: staticFile('year-recap/jetbrains-mono.woff2'),
		weight: '100 800',
	}),
]);
