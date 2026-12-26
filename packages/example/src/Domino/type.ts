import {loadFont} from '@remotion/fonts';
import {staticFile} from 'remotion';

export const MONA = 'Domino Mona Sans';

// Text is measured while rendering, so nothing is drawn before this resolves
export const fontsLoaded = loadFont({
	family: MONA,
	url: staticFile('domino/mona-sans.ttf'),
	weight: '200 900',
	stretch: '75% 125%',
});

// How tall a capital is, as a part of the font size
export const CAP_HEIGHT = 0.729;

type Fit = {readonly size: number; readonly stretch: number};

const cache = new Map<string, Fit>();

// Makes a line exactly as wide as asked. The letters get wider first, which this
// typeface does without distorting them, and only then bigger or smaller.
export const fitLine = (text: string, width: number, cap: number): Fit => {
	const key = `${text}/${width}/${cap}`;
	const known = cache.get(key);
	if (known) {
		return known;
	}

	const probe = document.createElement('span');
	probe.textContent = text;
	Object.assign(probe.style, {
		position: 'absolute',
		visibility: 'hidden',
		whiteSpace: 'pre',
		fontFamily: `'${MONA}'`,
		fontWeight: '900',
	});
	document.body.append(probe);

	const measure = (size: number, stretch: number) => {
		probe.style.fontSize = `${size}px`;
		probe.style.fontStretch = `${stretch}%`;
		return probe.getBoundingClientRect().width;
	};

	const size = cap / CAP_HEIGHT;
	let narrow = 75;
	let wide = 125;
	for (let i = 0; i < 12; i++) {
		const middle = (narrow + wide) / 2;
		if (measure(size, middle) < width) {
			narrow = middle;
		} else {
			wide = middle;
		}
	}

	const fit = {
		size: (size * width) / measure(size, narrow),
		stretch: narrow,
	};
	probe.remove();
	cache.set(key, fit);
	return fit;
};
