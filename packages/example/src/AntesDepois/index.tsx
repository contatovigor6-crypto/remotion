import {Audio} from '@remotion/media';
import React, {useEffect, useState} from 'react';
import {Composition, continueRender, delayRender, staticFile} from 'remotion';
import {fontsLoaded} from '../YearRecap/fonts';
import {DURATION, FPS, HEIGHT, WIDTH} from './timing';
import {AntesDepoisVideo} from './Video';

// Needs the files that public/antes-depois/prepare.sh makes
const AntesDepois: React.FC = () => {
	const [handle] = useState(() => delayRender('Loading the fonts'));
	const [isReady, setIsReady] = useState(false);

	useEffect(() => {
		fontsLoaded.then(() => {
			setIsReady(true);
			continueRender(handle);
		});
	}, [handle]);

	return isReady ? (
		<>
			<AntesDepoisVideo />
			<Audio src={staticFile('antes-depois/soundtrack.flac')} />
		</>
	) : null;
};

export const AntesDepoisCompositions: React.FC = () => (
	<Composition
		id="AntesDepois"
		component={AntesDepois}
		width={WIDTH}
		height={HEIGHT}
		fps={FPS}
		durationInFrames={DURATION}
	/>
);
