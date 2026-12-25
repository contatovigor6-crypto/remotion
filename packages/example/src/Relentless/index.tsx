import {Audio} from '@remotion/media';
import React, {useEffect, useState} from 'react';
import {
	Composition,
	continueRender,
	delayRender,
	staticFile,
	useCurrentFrame,
} from 'remotion';
import {CANVAS_HEIGHT, CANVAS_WIDTH} from '../YearRecap/camera';
import {fontsLoaded} from '../YearRecap/fonts';
import type {RelentlessProps} from './content';
import {
	ContentContext,
	defaultRelentlessProps,
	relentlessSchema,
} from './content';
import {FPS, VIDEO_DURATION} from './timing';
import {Video} from './Video';

const Relentless: React.FC<RelentlessProps> = (props) => {
	const frame = useCurrentFrame();
	const [handle] = useState(() => delayRender('Loading the fonts'));
	const [isReady, setIsReady] = useState(false);
	const {soundtrack} = props;

	useEffect(() => {
		fontsLoaded.then(() => {
			setIsReady(true);
			continueRender(handle);
		});
	}, [handle]);

	return isReady ? (
		<ContentContext.Provider value={props}>
			<Video frame={frame} />
			{soundtrack === null ? null : (
				<Audio
					src={
						soundtrack.startsWith('http') ? soundtrack : staticFile(soundtrack)
					}
				/>
			)}
		</ContentContext.Provider>
	) : null;
};

// Three openings to compare in a paid test, each as 9:16 and as 4:5
const VERSIONS = [
	{id: 'Relentless-A', opening: 'dare', height: CANVAS_HEIGHT},
	{id: 'Relentless-A-Feed', opening: 'dare', height: 1350},
	{id: 'Relentless-B', opening: 'pain', height: CANVAS_HEIGHT},
	{id: 'Relentless-B-Feed', opening: 'pain', height: 1350},
	{id: 'Relentless-C', opening: 'machine', height: CANVAS_HEIGHT},
	{id: 'Relentless-C-Feed', opening: 'machine', height: 1350},
] as const;

export const RelentlessCompositions: React.FC = () => (
	<>
		{VERSIONS.map(({id, opening, height}) => (
			<Composition
				key={id}
				id={id}
				component={Relentless}
				width={CANVAS_WIDTH}
				height={height}
				fps={FPS}
				durationInFrames={VIDEO_DURATION}
				schema={relentlessSchema}
				defaultProps={{
					...defaultRelentlessProps,
					opening,
					soundtrack: `relentless/${opening}.mp3`,
				}}
			/>
		))}
	</>
);
