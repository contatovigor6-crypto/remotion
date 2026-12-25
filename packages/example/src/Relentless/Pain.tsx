import React from 'react';
import {Easing, random} from 'remotion';
import {useContent} from './content';
import {Finger, Fist} from './Cutouts';
import {Ordinary, Page, Slam, swipe} from './Dare';
import {ease, fall} from './fx';
import {Drawing, Word} from './letters';

const LEFT = 75;
const WIDTH = 930;

// When the finger flicks the ad away, and the words that follow
const ROUNDS = [
	{comes: -20, goes: 3},
	{comes: 45, goes: 52},
	{comes: 70, goes: 77},
];

const LINES = [
	{at: 9, top: 446, height: 236},
	{at: 21, top: 716, height: 168},
	{at: 30, top: 986, height: 250},
];

// Where the finger lies on the ad
export const AD_REST = {x: 690, y: 1230, angle: 6};

// The first picture of opening B: a video like any other, about to be skipped
const Skipped: React.FC<{readonly frame: number}> = ({frame}) => {
	const {pain, colors} = useContent();
	const current = ROUNDS.filter(({comes}) => frame >= comes).at(-1);
	const next = ROUNDS.find(({comes}) => frame < comes);
	const since = current === undefined ? 0 : frame - current.goes;
	const flick = swipe(since, 0, 7);
	const reset = ease(since, [9, 17], [0, 1], Easing.inOut(Easing.quad));
	const isLast = next === undefined;

	return (
		<>
			<Drawing style={null}>
				{frame < 48
					? pain.skipped.map((line, index) => {
							const {at, top, height} = LINES[index];
							const size = 1 + 1.4 * fall(frame, at, 3);
							return frame < at - 2 ? null : (
								<g
									key={line}
									transform={`translate(540 ${top + height / 2}) scale(${size}) translate(-540 ${-top - height / 2})`}
								>
									<Word
										text={line}
										box={{left: LEFT, top, width: WIDTH, height}}
										color={index === 2 ? colors.yellow : 'white'}
										outline={null}
										block={null}
										warp={null}
										pose={null}
									/>
								</g>
							);
						})
					: pain.again[frame < 73 ? 0 : 1].map((line, index) => {
							const top = [470, 858][index];
							const at = (frame < 73 ? 54 : 78) + index * 3;
							const size = 1 + 1.4 * fall(frame, at, 3);
							return frame < at - 2 ? null : (
								<g
									key={line}
									transform={`translate(540 ${top + 180}) scale(${size}) translate(-540 ${-top - 180})`}
								>
									<Word
										text={line}
										box={{left: LEFT, top, width: WIDTH, height: 360}}
										color={index === 1 ? colors.yellow : 'white'}
										outline={null}
										block={null}
										warp={null}
										pose={null}
									/>
								</g>
							);
						})}
			</Drawing>
			{ROUNDS.map(({comes, goes}) => (
				<Page
					key={goes}
					background="#e3e4e8"
					offset={
						frame < comes
							? 1
							: 1 - swipe(frame, comes, 5) - swipe(frame, goes, 7)
					}
				>
					<Ordinary text={pain.yourVideo} />
				</Page>
			))}
			<Finger
				x={AD_REST.x - 70 * flick * (1 - reset)}
				y={
					AD_REST.y -
					520 * flick +
					620 * reset -
					(isLast || next === undefined
						? 0
						: 510 *
							ease(
								frame,
								[next.comes - 1, next.goes - 1],
								[0, 1],
								Easing.inOut(Easing.quad),
							))
				}
				angle={AD_REST.angle - 14 * flick * (1 - reset)}
				scale={1.12}
				height={1}
				isBandaged={false}
			/>
		</>
	);
};

const SLAM = 120;

// How the openings B and C end, frames 96 to 144
export const Challenge: React.FC<{readonly frame: number}> = ({frame}) => {
	const {challenge, colors} = useContent();

	if (frame >= SLAM) {
		return (
			<div
				style={{position: 'absolute', inset: 0, backgroundColor: colors.ink}}
			>
				<Slam frame={frame} lines={challenge.slice(1)} at={[SLAM, SLAM]} />
			</div>
		);
	}

	const tops = [446, 692, 938];
	const heights = [218, 218, 250];
	const tremble = (random(`tremble-${frame}`) - 0.5) * 10;
	const reach = ease(frame, [103, 115], [0, 1], Easing.out(Easing.cubic));

	return (
		<div
			style={{position: 'absolute', inset: 0, backgroundColor: colors.yellow}}
		>
			<Drawing style={null}>
				{challenge.map((line, index) => {
					const at = [96, 105, 117][index];
					const size = 1 + 1.4 * fall(frame, at, 3);
					const top = tops[index];
					const height = heights[index];
					return frame < at - 2 ? null : (
						<g
							key={line}
							transform={`translate(540 ${top + height / 2}) scale(${size}) translate(-540 ${-top - height / 2})`}
						>
							<Word
								text={line}
								box={{left: LEFT, top, width: WIDTH, height}}
								color={colors.ink}
								outline={null}
								block={null}
								warp={null}
								pose={null}
							/>
						</g>
					);
				})}
			</Drawing>
			<Finger
				x={620 + tremble}
				y={2150 - 760 * reach}
				angle={6 - 10 * reach}
				scale={1.12}
				height={1}
				isBandaged={false}
			/>
			{frame < SLAM - 5 ? null : (
				<Fist
					x={560}
					y={1410 - 1700 * fall(frame, SLAM, 5)}
					angle={3}
					scale={0.86}
				/>
			)}
		</div>
	);
};

// Opening B, frames 0 to 144
export const Pain: React.FC<{readonly frame: number}> = ({frame}) => {
	const {colors} = useContent();

	return frame < 96 ? (
		<div style={{position: 'absolute', inset: 0, backgroundColor: colors.ink}}>
			<Skipped frame={frame} />
		</div>
	) : (
		<Challenge frame={frame} />
	);
};
