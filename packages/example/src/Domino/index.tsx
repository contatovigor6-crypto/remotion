import {Audio} from '@remotion/media';
import React, {useEffect, useState} from 'react';
import {Composition, continueRender, delayRender, staticFile} from 'remotion';
import {DURATION, FPS, HEIGHT, WIDTH} from './timing';
import {fontsLoaded} from './type';
import {DominoVideo} from './Video';

const Domino: React.FC = () => {
	const [handle] = useState(() => delayRender('Loading the typeface'));
	const [isReady, setIsReady] = useState(false);

	useEffect(() => {
		fontsLoaded.then(() => {
			setIsReady(true);
			continueRender(handle);
		});
	}, [handle]);

	return isReady ? (
		<>
			<DominoVideo />
			<Audio src={staticFile('domino/soundtrack.flac')} />
		</>
	) : null;
};

export const DominoCompositions: React.FC = () => (
	<Composition
		id="Domino"
		component={Domino}
		width={WIDTH}
		height={HEIGHT}
		fps={FPS}
		durationInFrames={DURATION}
	/>
);
