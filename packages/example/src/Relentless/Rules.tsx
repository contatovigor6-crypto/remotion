import React from 'react';
import {Easing} from 'remotion';
import {useContent} from './content';
import {Cutout} from './Cutouts';
import {Cracks, Dots, ease, fall, pulse, recoil, Shatter, Sliced} from './fx';
import type {Warp} from './letters';
import {Drawing, Word} from './letters';
import {BEAT, CUTS, IMPACTS} from './timing';

const LEFT = 75;
const WIDTH = 930;

// "Without" on top of whatever this video does without
const Lines: React.FC<{
	readonly frame: number;
	readonly start: number;
	readonly word: string;
	readonly color: string;
	readonly wordColor: string;
	readonly warp: Warp | null;
	// When the first word takes some room from the second one
	readonly fightsAt: number | null;
}> = ({frame, start, word, color, wordColor, warp, fightsAt}) => {
	const {without, colors} = useContent();
	const fight = fightsAt === null ? 0 : 150 * pulse(frame, fightsAt);
	const rows = [
		{text: without, top: 446, height: 236 + fight, at: start, fill: color},
		{
			text: word,
			top: 760 + fight,
			height: 470 - fight,
			at: start + 3,
			fill: wordColor,
		},
	];

	return (
		<Drawing style={null}>
			{rows.map(({text, top, height, at, fill}) => {
				const size = 1 + 1.3 * fall(frame, at, 3);
				return frame < at - 2 ? null : (
					<g
						key={text}
						transform={`translate(540 ${top + height / 2}) scale(${size}) translate(-540 ${-top - height / 2})`}
					>
						<Word
							text={text}
							box={{left: LEFT, top, width: WIDTH, height}}
							color={fill}
							outline={{color: colors.ink, width: 24}}
							block={{color: colors.ink, x: 12, y: 16}}
							warp={warp}
							pose={null}
						/>
					</g>
				);
			})}
		</Drawing>
	);
};

const STOPS = CUTS.pause + 6;
const RESUMES = IMPACTS.pause;

const PauseSign: React.FC = () => {
	const {colors} = useContent();
	return (
		<Drawing style={null}>
			{[290, 570].map((x) => (
				<rect
					key={x}
					x={x}
					y={480}
					width={220}
					height={730}
					rx={30}
					fill="white"
					stroke={colors.ink}
					strokeWidth={30}
					paintOrder="stroke"
				/>
			))}
		</Drawing>
	);
};

// Somebody presses pause. The fist does not agree.
export const Pause: React.FC<{readonly frame: number}> = ({frame}) => {
	const {pause, colors} = useContent();
	const isStopped = frame >= STOPS && frame < RESUMES;
	const age = frame - RESUMES;

	return (
		<div
			style={{
				position: 'absolute',
				inset: 0,
				backgroundColor: isStopped ? '#77777f' : colors.blue,
			}}
		>
			<Dots color={isStopped ? '#5f5f68' : '#0a1fc4'} from={900} />
			<div
				style={{
					position: 'absolute',
					inset: 0,
					filter: isStopped ? 'grayscale(1) contrast(0.6)' : undefined,
				}}
			>
				<Lines
					frame={isStopped ? STOPS : frame}
					start={CUTS.pause}
					word={pause}
					color="white"
					wordColor={colors.yellow}
					warp={null}
					fightsAt={RESUMES + BEAT}
				/>
			</div>
			{isStopped ? <PauseSign /> : null}
			{age < 0 ? null : (
				<>
					{/* An uppercut, from below */}
					<Cutout
						name="fist-down"
						x={555}
						y={
							1235 +
							ease(age, [0, 7], [-90, 60], Easing.out(Easing.quad)) +
							36 * recoil(frame, RESUMES, 3)
						}
						width={640}
						anchor={[0.55, 0.985]}
						transform="rotate(184deg)"
						style={null}
					/>
					{age < 13 ? (
						<Shatter x={540} y={1130} age={age + 1} seed="pause">
							<PauseSign />
						</Shatter>
					) : null}
				</>
			)}
		</div>
	);
};

const CUT = IMPACTS.mercy;
const CUT_ANGLE = -24;

// A feather comes down slowly. In Portuguese, "pena" means feather and mercy.
export const Mercy: React.FC<{readonly frame: number}> = ({frame}) => {
	const {mercy, colors} = useContent();
	const age = frame - CUT;
	const f = Math.min(frame, CUT) - CUTS.mercy;
	const apart = ease(age, [0, 5], [0, 1], Easing.out(Easing.cubic));

	const picture = (
		<>
			<div
				style={{
					position: 'absolute',
					inset: -300,
					backgroundColor: colors.pink,
				}}
			/>
			<Dots color="#e0206c" from={900} />
			<Lines
				frame={frame}
				start={CUTS.mercy}
				word={mercy}
				color="white"
				wordColor={colors.yellow}
				fightsAt={null}
				warp={null}
			/>
			<Cutout
				name="feather"
				x={560 + 130 * Math.sin(f / 5.2)}
				y={420 + f * 27}
				width={250}
				anchor={[0.5, 0.5]}
				transform={`rotate(${38 - 34 * Math.sin(f / 5.2 + 0.7)}deg)`}
				style={null}
			/>
		</>
	);

	return (
		<div style={{position: 'absolute', inset: 0, backgroundColor: colors.ink}}>
			{age < 0 ? (
				picture
			) : (
				<Sliced
					x={540}
					y={880}
					angle={CUT_ANGLE}
					gap={8 + 28 * apart}
					slide={84 * apart + Math.max(0, age - 5) * 1.8}
				>
					{picture}
				</Sliced>
			)}
			{age < 0 || age > 3 ? null : (
				<Drawing style={null}>
					<path
						d={`M-1300 0Q0 ${-46 / (age + 1)} 1300 0Q0 ${46 / (age + 1)} -1300 0Z`}
						transform={`translate(540 880) rotate(${CUT_ANGLE})`}
						fill="white"
					/>
				</Drawing>
			)}
		</div>
	);
};

const RIPS = IMPACTS.windings;

const TAPES = [
	{at: 411, angle: -9, y: 850, color: 'white'},
	{at: 414, angle: 7, y: 1100, color: 'yellow'},
	{at: 417, angle: 11, y: 940, color: 'white'},
	{at: 420, angle: -6, y: 1010, color: 'yellow'},
] as const;

// Wrapped in blah blah, until the word has had enough
export const Windings: React.FC<{readonly frame: number}> = ({frame}) => {
	const {windings, waffle, colors} = useContent();
	const tight = TAPES.reduce(
		(sum, {at}) => sum + ease(frame, [at, at + 3], [0, 0.25], Easing.linear),
		0,
	);
	const age = frame - RIPS;
	const squeeze =
		frame < RIPS
			? tight * (1 + 0.12 * Math.sin(frame * 2.4))
			: -0.55 * Math.exp(-age / 2) * Math.cos(age / 1.4);
	const line = `${waffle} ${waffle} ${waffle}`;

	return (
		<div
			style={{position: 'absolute', inset: 0, backgroundColor: colors.green}}
		>
			<Dots color="#009e55" from={900} />
			{age < 0 ? null : (
				<Drawing style={null}>
					<Cracks
						x={540}
						y={995}
						reach={ease(age, [0, 3], [400, 1200], Easing.out(Easing.quad))}
						seed="rip"
						color="#007a42"
						weight={8}
					/>
				</Drawing>
			)}
			<Lines
				frame={frame}
				start={CUTS.windings}
				word={windings}
				color="white"
				wordColor={colors.yellow}
				fightsAt={RIPS + BEAT}
				warp={(x, y) => {
					if (y < 725) {
						return [x, y];
					}

					const waist = Math.exp(-(((x - 540) / 330) ** 2));
					return [
						540 + (x - 540) * (1 - 0.2 * squeeze),
						995 + (y - 995) * (1 - squeeze * (0.24 + 0.34 * waist)),
					];
				}}
			/>
			<Drawing style={null}>
				{TAPES.map(({at, angle, y, color}, index) => {
					const come = ease(
						frame,
						[at - 3, at],
						[1, 0],
						Easing.in(Easing.quad),
					);
					const side = index % 2 === 0 ? 1 : -1;
					return frame < at - 3 || age > 9
						? null
						: [-1, 1].map((half) => {
								const flight = Math.max(0, age);
								return (
									<g
										key={`${at}-${half}`}
										transform={`translate(${540 + 1500 * come * side + half * flight * 92} ${y - flight * (30 + 14 * index) + flight ** 2 * 7}) rotate(${angle + half * flight * (7 + 2 * index)})`}
									>
										<svg
											x={half === -1 ? -760 : 0}
											y={-45}
											width={760}
											height={90}
											viewBox={`${half === -1 ? -760 : 0} -45 760 90`}
										>
											<rect
												x={-760}
												y={-41}
												width={1520}
												height={82}
												fill={color === 'white' ? 'white' : colors.pink}
												stroke={colors.ink}
												strokeWidth={8}
											/>
											<Word
												text={line}
												box={{left: -740, top: -17, width: 1480, height: 38}}
												color={color === 'white' ? colors.ink : 'white'}
												outline={null}
												block={null}
												warp={null}
												pose={null}
											/>
										</svg>
									</g>
								);
							});
				})}
			</Drawing>
		</div>
	);
};
