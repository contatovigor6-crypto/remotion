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
import type {ScrollStopperProps} from './content';
import {
	ContentContext,
	defaultScrollStopperProps,
	scrollStopperSchema,
} from './content';
import {fontsLoaded} from './fonts';
import {FPS, VIDEO_DURATION} from './timing';
import {Video} from './Video';

const ScrollStopper: React.FC<ScrollStopperProps> = (props) => {
	const frame = useCurrentFrame();
	const [handle] = useState(() => delayRender('Loading the fonts'));
	const [isReady, setIsReady] = useState(false);

	useEffect(() => {
		fontsLoaded.then(() => {
			setIsReady(true);
			continueRender(handle);
		});
	}, [handle]);

	return isReady ? (
		<ContentContext.Provider value={props}>
			<Video frame={frame} />
			{[props.soundtrack, props.narration].map((src) =>
				src === null ? null : (
					<Audio
						key={src}
						src={src.startsWith('http') ? src : staticFile(src)}
					/>
				),
			)}
		</ContentContext.Provider>
	) : null;
};

export const ScrollStopperCompositions: React.FC = () => (
	<>
		<Composition
			id="ScrollStopper"
			component={ScrollStopper}
			width={CANVAS_WIDTH}
			height={CANVAS_HEIGHT}
			fps={FPS}
			durationInFrames={VIDEO_DURATION}
			schema={scrollStopperSchema}
			defaultProps={defaultScrollStopperProps}
		/>
		{/* Offers to teach it instead of to do it */}
		<Composition
			id="ScrollStopper-Create"
			component={ScrollStopper}
			width={CANVAS_WIDTH}
			height={CANVAS_HEIGHT}
			fps={FPS}
			durationInFrames={VIDEO_DURATION}
			schema={scrollStopperSchema}
			defaultProps={{
				...defaultScrollStopperProps,
				offer: ['Quer criar', 'vídeos assim?'],
				narration: 'scroll-stopper/narration-create.mp3',
			}}
		/>
	</>
);
