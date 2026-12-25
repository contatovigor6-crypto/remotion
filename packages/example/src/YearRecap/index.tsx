import {Audio} from '@remotion/media';
import React, {useEffect, useState} from 'react';
import {
	AbsoluteFill,
	Composition,
	continueRender,
	delayRender,
	staticFile,
	useCurrentFrame,
} from 'remotion';
import {CANVAS_HEIGHT, CANVAS_WIDTH} from './camera';
import type {YearRecapProps} from './content';
import {
	ContentContext,
	defaultYearRecapProps,
	yearRecapSchema,
} from './content';
import {Editor} from './Editor';
import {fontsLoaded} from './fonts';
import {SCREEN_HEIGHT, SCREEN_WIDTH} from './Laptop';
import {Reel} from './Reel';
import {Room} from './Room';
import {FPS, REEL_DURATION, REEL_START, VIDEO_DURATION} from './timing';

const WithContent: React.FC<{
	readonly content: YearRecapProps;
	// The frame of the audio at which the composition starts
	readonly audioFrom: number;
	readonly children: React.ReactNode;
}> = ({content, audioFrom, children}) => {
	const [handle] = useState(() => delayRender('Loading the fonts'));
	const [isReady, setIsReady] = useState(false);

	useEffect(() => {
		fontsLoaded.then(() => {
			setIsReady(true);
			continueRender(handle);
		});
	}, [handle]);

	return isReady ? (
		<ContentContext.Provider value={content}>
			{children}
			{[content.soundtrack, content.narration].map((src) =>
				src === null ? null : (
					<Audio
						key={src}
						src={src.startsWith('http') ? src : staticFile(src)}
						trimBefore={audioFrom}
					/>
				),
			)}
		</ContentContext.Provider>
	) : null;
};

const YearRecap: React.FC<YearRecapProps> = (props) => {
	const frame = useCurrentFrame();

	return (
		<WithContent content={props} audioFrom={0}>
			<Room frame={frame} />
		</WithContent>
	);
};

const ReelOnly: React.FC<YearRecapProps> = (props) => {
	const frame = useCurrentFrame();

	return (
		<WithContent content={props} audioFrom={REEL_START}>
			<AbsoluteFill style={{width: 540, height: 960, zoom: 2}}>
				<Reel frame={frame} build={null} />
			</AbsoluteFill>
		</WithContent>
	);
};

const EditorOnly: React.FC<YearRecapProps> = (props) => {
	const frame = useCurrentFrame();

	return (
		<WithContent content={props} audioFrom={0}>
			<Editor frame={frame} />
		</WithContent>
	);
};

export const YearRecapCompositions: React.FC = () => (
	<>
		<Composition
			id="YearRecap"
			component={YearRecap}
			width={CANVAS_WIDTH}
			height={CANVAS_HEIGHT}
			fps={FPS}
			durationInFrames={VIDEO_DURATION}
			schema={yearRecapSchema}
			defaultProps={defaultYearRecapProps}
		/>
		<Composition
			id="YearRecap-Reel"
			component={ReelOnly}
			width={1080}
			height={1920}
			fps={FPS}
			durationInFrames={REEL_DURATION}
			schema={yearRecapSchema}
			defaultProps={defaultYearRecapProps}
		/>
		<Composition
			id="YearRecap-Editor"
			component={EditorOnly}
			width={SCREEN_WIDTH}
			height={SCREEN_HEIGHT}
			fps={FPS}
			durationInFrames={VIDEO_DURATION}
			schema={yearRecapSchema}
			defaultProps={defaultYearRecapProps}
		/>
	</>
);
