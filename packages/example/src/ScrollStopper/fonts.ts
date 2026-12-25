import {loadFont} from '@remotion/fonts';
import {staticFile} from 'remotion';
import {fontsLoaded as sharedFontsLoaded} from '../YearRecap/fonts';

// Tall and heavy, for the headlines
export const DISPLAY = 'Scroll Stopper Display';

// One tone of voice each
export const GOTHIC = 'Scroll Stopper Gothic';
export const SCRIPT = 'Scroll Stopper Script';
export const PIXEL = 'Scroll Stopper Pixel';
export const SIGN = 'Scroll Stopper Sign';

// Text is measured while rendering, so nothing is drawn before this resolves.
export const fontsLoaded = Promise.all([
	sharedFontsLoaded,
	...[
		{family: DISPLAY, file: 'display'},
		{family: GOTHIC, file: 'voice-gothic'},
		{family: SCRIPT, file: 'voice-script'},
		{family: PIXEL, file: 'voice-pixel'},
		{family: SIGN, file: 'voice-sign'},
	].map(({family, file}) =>
		loadFont({
			family,
			url: staticFile(`scroll-stopper/${file}.woff2`),
			weight: '400',
		}),
	),
]);
