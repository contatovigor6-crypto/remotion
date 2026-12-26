import {Video} from '@remotion/media';
import React from 'react';
import {
	Easing,
	interpolate,
	Sequence,
	staticFile,
	useCurrentFrame,
} from 'remotion';
import type {Phrase} from './timing';
import {CAP_HEIGHT, fitLine, MONA} from './type';

export const RED = '#e12a06';
export const IVORY = '#f5ede1';
export const INK = '#120e0b';

const LEFT = 70;
const WIDTH = 940;

const between = (
	frame: number,
	[from, to]: readonly [number, number],
	[start, end]: readonly [number, number],
	easing: (t: number) => number,
) =>
	interpolate(frame, [from, to], [start, end], {
		easing,
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

// One of the 3D shots. They are made by the scripts in ./studio.
export const Shot: React.FC<{
	readonly name: string;
	readonly from: number;
	readonly to: number;
}> = ({name, from, to}) => (
	<Sequence name={name} from={from} durationInFrames={to - from}>
		<Video
			src={staticFile(`domino/${name}.mp4`)}
			muted
			style={{position: 'absolute', width: '100%', height: '100%'}}
		/>
	</Sequence>
);

// A block of type in which all lines are equally wide.
// Every word stands up when it is spoken, and at the end they fall like the slabs do.
export const Block: React.FC<{readonly phrase: Phrase}> = ({phrase}) => {
	const frame = useCurrentFrame();
	const {from, to, falls, top, cap, lines} = phrase;

	if (frame < from || frame >= to) {
		return null;
	}

	let index = 0;

	return (
		<div
			style={{
				position: 'absolute',
				left: LEFT,
				width: WIDTH,
				top,
				color: IVORY,
				fontFamily: MONA,
				fontWeight: 900,
			}}
		>
			{lines.map((line) => {
				const text = line.map(([word]) => word).join(' ');
				const {size, stretch} = fitLine(text, WIDTH, cap);

				return (
					<div
						key={text}
						style={{
							fontSize: size,
							fontStretch: `${stretch}%`,
							lineHeight: `${size * CAP_HEIGHT}px`,
							marginBottom: cap * 0.48,
							whiteSpace: 'pre',
						}}
					>
						{line.map(([word, at], i) => {
							const fallsAt = falls === null ? null : falls + index;
							index++;
							const angle =
								between(
									frame,
									[at, at + 5],
									[-78, 0],
									Easing.out(Easing.cubic),
								) +
								(fallsAt === null
									? 0
									: between(
											frame,
											[fallsAt, fallsAt + 7],
											[0, 90],
											Easing.in(Easing.quad),
										));

							return (
								<React.Fragment key={word}>
									{i > 0 ? ' ' : null}
									<span
										style={{
											display: 'inline-block',
											transformOrigin: '50% 100%',
											transform: `perspective(900px) rotateX(${angle}deg)`,
											visibility:
												frame < at || (fallsAt !== null && frame >= fallsAt + 7)
													? 'hidden'
													: 'visible',
										}}
									>
										{word}
									</span>
								</React.Fragment>
							);
						})}
					</div>
				);
			})}
		</div>
	);
};
