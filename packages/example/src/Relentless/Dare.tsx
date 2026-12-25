import React from 'react';
import {Easing, interpolate, random} from 'remotion';
import {SANS} from '../YearRecap/fonts';
import {useContent} from './content';
import {Finger, Fist} from './Cutouts';
import {
	Burst,
	Cracks,
	Dots,
	ease,
	fall,
	pulse,
	Rays,
	recoil,
	Shatter,
	SpeedLines,
} from './fx';
import {Drawing, Word} from './letters';
import {BEAT} from './timing';

const LEFT = 75;
const WIDTH = 930;

// How far a page has been swiped away, from 0 to 1
export const swipe = (frame: number, at: number, duration: number) =>
	ease(frame, [at, at + duration], [0, 1], Easing.bezier(0.3, 0, 0.1, 1));

export const Page: React.FC<{
	readonly background: string;
	// In heights of the screen
	readonly offset: number;
	readonly children: React.ReactNode;
}> = ({background, offset, children}) =>
	offset <= -1 || offset >= 1 ? null : (
		<div
			style={{
				position: 'absolute',
				inset: 0,
				overflow: 'hidden',
				backgroundColor: background,
				transform: `translateY(${offset * 1920}px)`,
			}}
		>
			{children}
		</div>
	);

// The first picture of the video, and the one the ending leads back to
export const Start: React.FC<{readonly frame: number}> = ({frame}) => {
	const {dare, colors} = useContent();
	const fight = 190 * pulse(frame, 24) - 210 * pulse(frame, 36);
	// The second word comes up from below and squeezes the first one
	const below =
		854 + 1200 * fall(frame, 12, 5) - 30 * recoil(frame, 12, 3.4) + fight;
	const height = Math.min(800 - 26 * recoil(frame, 0, 2.5), below - 28 - 440);

	return (
		<>
			<Dots color="#eeb200" from={1100} />
			<Drawing style={null}>
				<Word
					text={dare.start[0]}
					box={{left: LEFT, top: 440, width: WIDTH, height}}
					color={colors.ink}
					outline={null}
					block={null}
					warp={null}
					pose={null}
				/>
				{frame < 7 ? null : (
					<Word
						text={dare.start[1]}
						box={{left: LEFT, top: below, width: WIDTH, height: 386 - fight}}
						color={colors.ink}
						outline={null}
						block={null}
						warp={null}
						pose={null}
					/>
				)}
			</Drawing>
		</>
	);
};

// Where the finger waits while the first word stands still
export const REST = {x: 700, y: 1490, angle: 8};

// An advertisement nobody will remember
export const Ordinary: React.FC<{readonly text: string}> = ({text}) => (
	<div
		style={{
			position: 'absolute',
			inset: 0,
			backgroundColor: '#e3e4e8',
			color: '#8d9098',
			fontFamily: SANS,
			textAlign: 'center',
		}}
	>
		<div
			style={{
				position: 'absolute',
				left: 190,
				top: 520,
				width: 700,
				height: 480,
				backgroundColor: '#d0d2d8',
			}}
		>
			<svg width={700} height={480} viewBox="0 0 700 480">
				<circle cx={215} cy={165} r={42} fill="#bcbfc7" />
				<path
					d="M130 370L290 200L390 300L460 235L590 370Z"
					fill="#bcbfc7"
					stroke="#bcbfc7"
					strokeWidth={14}
					strokeLinejoin="round"
				/>
			</svg>
		</div>
		<div
			style={{
				position: 'absolute',
				left: 0,
				right: 0,
				top: 1050,
				fontSize: 50,
				lineHeight: '64px',
			}}
		>
			{text}
		</div>
	</div>
);

// The fist comes down on the finger
export const Slam: React.FC<{
	readonly frame: number;
	readonly lines: readonly string[];
	readonly at: readonly number[];
}> = ({frame, lines, at}) => {
	const {colors} = useContent();
	const hit = at[0];
	const age = frame - hit;
	// Once is not enough: it strikes again on the next beat
	const again = hit + BEAT;
	const swing =
		ease(frame, [again - 6, again - 3], [0, 1], Easing.out(Easing.quad)) *
		fall(frame, again, 3);
	const press =
		0.5 +
		0.12 * recoil(frame, hit, 4) +
		0.14 * swing +
		0.1 * recoil(frame, again, 4);
	const fight = 120 * pulse(frame, again) - 120 * pulse(frame, again + BEAT);
	const lift = ease(
		frame,
		[hit + 25, hit + 29],
		[0, 1],
		Easing.in(Easing.quad),
	);

	return (
		<>
			<Drawing style={null}>
				<SpeedLines
					seed="slam"
					x={540}
					y={1390}
					inner={430 + 260 * (1 - Math.exp(-age / 6)) + 4 * age}
					count={64}
					color={colors.yellow}
				/>
				<Burst
					x={545}
					y={1400}
					radius={430 + 60 * Math.exp(-age / 2)}
					spikes={13}
					seed={`slam-${Math.floor(age / 6)}`}
					color="white"
					outline={null}
				/>
			</Drawing>
			<Finger
				x={500}
				y={1392 - 40 * lift}
				angle={-4 + 5 * recoil(frame, hit, 5)}
				scale={1.12}
				height={press + 0.3 * lift}
				isBandaged={false}
			/>
			<Fist
				x={560}
				y={
					1410 -
					1700 * lift -
					130 * swing +
					26 * (recoil(frame, hit, 3) + recoil(frame, again, 3))
				}
				angle={3}
				scale={0.86}
			/>
			<Drawing style={null}>
				{lines.map((line, index) => {
					const height = 330 + (index === 0 ? fight : -fight);
					const top = 448 + index * (364 + fight);
					const size = 1 + 1.6 * fall(frame, at[index], 3);
					return frame < at[index] - 2 ? null : (
						<g
							key={line}
							transform={`translate(540 ${top + height / 2}) scale(${size}) translate(-540 ${-top - height / 2})`}
						>
							<Word
								text={line}
								box={{left: LEFT, top, width: WIDTH, height}}
								color={colors.yellow}
								outline={{color: colors.ink, width: 56}}
								block={{color: colors.ink, x: 14, y: 18}}
								warp={null}
								pose={null}
							/>
						</g>
					);
				})}
			</Drawing>
		</>
	);
};

const SWIPES = [102, 108, 114];

// Opening A, frames 0 to 144
export const Dare: React.FC<{readonly frame: number}> = ({frame}) => {
	const {dare, colors} = useContent();

	if (frame < 72) {
		const gone = swipe(frame, 48, 10);
		// It gets a fright from the second word, and then it tries anyway
		const fright = ease(frame, [12, 15], [0, 1], Easing.out(Easing.quad));
		const reach = ease(frame, [32, 45], [0, 1], Easing.inOut(Easing.quad));
		const tremble =
			(random(`tremble-${frame}`) - 0.5) * 14 * fright * (1 - reach);
		const back = ease(frame, [58, 68], [0, 1], Easing.inOut(Easing.quad));

		return (
			<>
				<Page background={colors.yellow} offset={-gone}>
					<Start frame={frame} />
				</Page>
				<Page background="#e3e4e8" offset={1 - gone}>
					<Ordinary text={dare.ordinary} />
				</Page>
				<Finger
					x={REST.x - 80 * gone + 20 * back + tremble}
					y={
						REST.y +
						110 * fright -
						290 * reach -
						540 * gone +
						620 * back +
						tremble
					}
					angle={REST.angle - 12 * gone + 6 * back}
					scale={1.12}
					height={1}
					isBandaged={false}
				/>
				{frame < 67 ? null : (
					<Fist
						x={560}
						y={1410 - 1700 * fall(frame, 72, 5)}
						angle={3}
						scale={0.86}
					/>
				)}
			</>
		);
	}

	if (frame < SWIPES[0]) {
		return (
			<div
				style={{position: 'absolute', inset: 0, backgroundColor: colors.ink}}
			>
				<Slam frame={frame} lines={dare.noWay} at={[72, 78]} />
				{frame < 82 ? (
					<Shatter x={540} y={1390} age={frame - 71} seed="ordinary">
						<Ordinary text={dare.ordinary} />
					</Shatter>
				) : null}
			</div>
		);
	}

	if (frame < 120) {
		// Whatever comes next is this video once more, and it is getting closer
		return (
			<>
				<Page background={colors.ink} offset={-swipe(frame, SWIPES[0], 5)}>
					<Slam frame={SWIPES[0] - 1} lines={dare.noWay} at={[72, 78]} />
				</Page>
				{SWIPES.map((at, index) => {
					const next = SWIPES[index + 1];
					const size = [0.62, 0.8, 1][index];
					const box = {
						left: 540 - (WIDTH / 2) * size,
						width: WIDTH * size,
						height: 386 * size,
					};
					const top = 844 - 400 * size;
					return (
						<Page
							key={at}
							background={colors.yellow}
							offset={
								frame < at
									? 1
									: 1 -
										swipe(frame, at, 5) -
										(next === undefined ? 0 : swipe(frame, next, 5))
							}
						>
							<Dots color="#eeb200" from={1100} />
							<Drawing style={null}>
								{dare.again.map((line, row) => (
									<Word
										key={line}
										text={line}
										box={{...box, top: top + row * 414 * size}}
										color={colors.ink}
										outline={null}
										block={null}
										warp={null}
										pose={null}
									/>
								))}
							</Drawing>
						</Page>
					);
				})}
				<Finger
					x={700 - 50 * Math.sin(((frame % 6) / 6) * Math.PI)}
					y={1560 - 290 * Math.sin(((frame % 6) / 6) * Math.PI)}
					angle={8 - 16 * ((frame % 6) / 6)}
					scale={1.12}
					height={1}
					isBandaged={false}
				/>
			</>
		);
	}

	// The page does not move any more
	const slip = Math.sin(((frame - 120) / 7) * Math.PI);
	const lines = dare.useless;
	const fight = 120 * pulse(frame, 132);
	return (
		<div style={{position: 'absolute', inset: 0, backgroundColor: colors.ink}}>
			<Rays x={540} y={840} angle={frame * 0.8} color="#1d1d24" count={18} />
			<Drawing style={null}>
				<Cracks
					x={540}
					y={840}
					reach={interpolate(frame, [120, 123], [300, 1250], {
						extrapolateRight: 'clamp',
					})}
					seed="useless"
					color="#5b5b68"
					weight={9}
				/>
				{lines.map((line, index) => {
					const height = [300 + fight, 330 - fight][index];
					const top = [490, 850 + fight][index];
					const hit = [120, 126][index];
					const size = 1 + 1.8 * fall(frame, hit, 3);
					return frame < hit - 2 ? null : (
						<g
							key={line}
							transform={`translate(540 ${top + height / 2}) scale(${size}) translate(-540 ${-top - height / 2})`}
						>
							<Word
								text={line}
								box={{left: LEFT, top, width: WIDTH, height}}
								color={index === 0 ? 'white' : colors.yellow}
								outline={{color: colors.ink, width: 26}}
								block={{color: '#34343e', x: 14, y: 18}}
								warp={null}
								pose={null}
							/>
						</g>
					);
				})}
			</Drawing>
			<Finger
				x={700 + 26 * slip}
				y={1390 - 90 * Math.abs(slip)}
				angle={6 + 9 * slip}
				scale={1.12}
				height={1}
				isBandaged={false}
			/>
		</div>
	);
};
