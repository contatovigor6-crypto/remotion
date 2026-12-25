import React from 'react';
import {Easing, interpolate} from 'remotion';
import {SERIF} from '../YearRecap/fonts';
import {useContent} from './content';
import {Cutout, Mask} from './Cutouts';
import {
	Cracks,
	Dots,
	ease,
	fall,
	Rays,
	recoil,
	Shatter,
	SpeedLines,
} from './fx';
import type {Warp} from './letters';
import {Drawing, Word} from './letters';
import {BEAT, CUTS} from './timing';

// Where the fist comes through
const X = 786;
const Y = 632;

// The only calm moment of the video
export const Quiet: React.FC<{readonly frame: number}> = ({frame}) => {
	const {quiet, colors} = useContent();
	const strain = ease(
		frame,
		[CUTS.strike - 5, CUTS.strike],
		[0, 1],
		Easing.in(Easing.quad),
	);

	return (
		<div style={{position: 'absolute', inset: 0, backgroundColor: '#ffffff'}}>
			<div
				style={{
					position: 'absolute',
					left: 0,
					right: 0,
					top: 780,
					textAlign: 'center',
					fontFamily: SERIF,
					fontSize: 62,
					lineHeight: '80px',
					color: colors.ink,
				}}
			>
				{quiet}
			</div>
			{strain === 0 ? null : (
				<Drawing style={null}>
					<Cracks
						x={X}
						y={Y}
						reach={420 * strain}
						seed="glass"
						color={colors.ink}
						weight={6}
					/>
				</Drawing>
			)}
		</div>
	);
};

// Pushes the letters away from the fist
const dent =
	(depth: number): Warp =>
	(x, y) => {
		const distance = Math.max(1, Math.hypot(x - X, y - Y));
		const push = depth * Math.exp(-((distance / 420) ** 2));
		return [x + ((x - X) / distance) * push, y + ((y - Y) / distance) * push];
	};

// Three letters, and the fist takes the place of the fourth one
export const Strike: React.FC<{readonly frame: number}> = ({frame}) => {
	const {strike, colors} = useContent();
	const f = frame - CUTS.strike;
	const beat = Math.floor(f / BEAT);
	const age = f % BEAT;
	const punch = beat === 0 ? 2.6 : 0.42 + 0.12 * beat;
	const size =
		0.6 +
		punch * Math.exp(-age / (beat === 0 ? 1.6 : 2.4)) +
		(beat < 3 && age > 8 ? -0.05 * (age - 8) : 0);
	const push = 70 * Math.exp(-age / 2.6) * (beat === 0 ? 1.6 : 1);
	const cells = [
		{index: 0, left: 75, top: 446},
		{index: 2, left: 75, top: 858},
		{index: 3, left: 555, top: 858},
	];

	return (
		<div
			style={{position: 'absolute', inset: 0, backgroundColor: colors.yellow}}
		>
			{/* Slow on purpose: black and yellow would flash if they turned faster */}
			<Rays x={X} y={Y} angle={f * 0.3} color={colors.ink} count={16} />
			<Drawing style={null}>
				<SpeedLines
					seed="strike"
					x={X}
					y={Y}
					inner={480 + 300 * (1 - Math.exp(-age / 4)) + 8 * age}
					count={44}
					color="white"
				/>
				{cells.map(({index, left, top}) => (
					<Word
						key={index}
						text={strike[index]}
						box={{left, top, width: 450, height: 382}}
						color="white"
						outline={{color: colors.ink, width: 34}}
						block={{color: colors.ink, x: 16, y: 20}}
						warp={dent(push)}
						pose={null}
					/>
				))}
				<Cracks
					x={X}
					y={Y}
					reach={420 + 330 * beat + 120 * Math.min(1, age / 3)}
					seed="glass"
					color={colors.ink}
					weight={9 + 2 * beat}
				/>
			</Drawing>
			<Cutout
				name="fist-front"
				x={X}
				y={Y}
				width={920}
				anchor={[0.5, 0.56]}
				transform={`rotate(${[-6, 5, -9, 8][beat]}deg) scale(${size})`}
				style={null}
			/>
			{f < 12 ? (
				<Shatter x={X} y={Y} age={f + 1} seed="quiet">
					<Quiet frame={CUTS.strike - 1} />
				</Shatter>
			) : null}
		</div>
	);
};

// The frames of the syllables, and of the whole word
const SYLLABLES = [0, 6, 12];
const WHOLE = 18;

export const Power: React.FC<{readonly frame: number}> = ({frame}) => {
	const {power, colors} = useContent();
	const f = frame - CUTS.power;

	if (f < WHOLE) {
		const index = SYLLABLES.filter((at) => f >= at).length - 1;
		const age = f - SYLLABLES[index];
		const [paper, print] = [
			[colors.ink, colors.yellow],
			[colors.yellow, colors.ink],
			[colors.pink, 'white'],
		][index];
		const size = 1.04 + 0.5 * Math.exp(-age / 1.1) + age * 0.006;

		return (
			<div style={{position: 'absolute', inset: 0, backgroundColor: paper}}>
				<Drawing style={null}>
					<SpeedLines
						seed={`power-${index}`}
						x={540}
						y={844}
						inner={600 + 300 * (1 - Math.exp(-age / 3))}
						count={50}
						color={print}
					/>
					<g
						transform={`translate(540 844) scale(${size}) translate(-540 -844)`}
					>
						<Word
							text={power.syllables[index]}
							box={{
								left: 90,
								top: index === 2 ? 560 : 460,
								width: 900,
								height: index === 2 ? 680 : 770,
							}}
							color={print}
							outline={{color: paper, width: 40}}
							block={null}
							warp={null}
							pose={null}
						/>
					</g>
				</Drawing>
			</div>
		);
	}

	const age = f - WHOLE;
	const size = 0.94 + 0.9 * Math.exp(-age / 1.5) + age * 0.0022;
	const glow = 0.55 + 0.45 * Math.cos(age * 1.3);

	return (
		<div
			style={{position: 'absolute', inset: 0, backgroundColor: colors.yellow}}
		>
			<Rays x={540} y={800} angle={frame * -1.4} color="#f0b600" count={20} />
			<Dots color="#e0a400" from={1200} />
			<div
				style={{
					position: 'absolute',
					inset: 0,
					transformOrigin: '540px 860px',
					transform: `scale(${size}) rotate(${2.5 * recoil(frame, CUTS.power + WHOLE, 4)}deg)`,
				}}
			>
				<Mask x={540} y={425} width={1000} color={colors.pink} glow={glow} />
			</div>
			<Drawing
				style={{
					transformOrigin: '540px 1110px',
					transform: `rotate(-4deg) scale(${1 + 1.5 * fall(frame, CUTS.power + WHOLE + 1, 3)})`,
				}}
			>
				<rect
					x={-60}
					y={1010}
					width={interpolate(age, [0, 3], [600, 1200], {
						extrapolateRight: 'clamp',
					})}
					height={226}
					fill={colors.ink}
				/>
				<Word
					text={power.word}
					box={{left: 82, top: 1062, width: 916, height: 146}}
					color={colors.yellow}
					outline={null}
					block={null}
					warp={null}
					pose={null}
				/>
			</Drawing>
		</div>
	);
};
