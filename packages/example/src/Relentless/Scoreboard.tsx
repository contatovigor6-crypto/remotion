import React from 'react';
import {Easing, interpolate} from 'remotion';
import {useContent} from './content';
import {clamp, fall, recoil} from './fx';
import {Drawing, Word} from './letters';
import {CUTS, IMPACTS} from './timing';

const TOP = 322;
const LEFT = 65;
const RIGHT = 1015;
const GAP = 88;
const BAR = 38;
const LABEL = 25;
const WIDTH = (RIGHT - LEFT - GAP) / 2;

type Damage = {readonly at: number; readonly left: number};

const FINGER_DAMAGE = {
	dare: [
		{at: 72, left: 0.78},
		{at: 120, left: 0.64},
	],
	pain: [{at: 120, left: 0.64}],
	machine: [{at: 120, left: 0.64}],
};

const BODY_DAMAGE: readonly Damage[] = [
	{at: CUTS.strike, left: 0.5},
	{at: CUTS.strike + 12, left: 0.44},
	{at: CUTS.strike + 24, left: 0.38},
	{at: CUTS.strike + 36, left: 0.32},
	{at: IMPACTS.pause, left: 0.26},
	{at: IMPACTS.mercy, left: 0.2},
	{at: IMPACTS.windings, left: 0.14},
	{at: IMPACTS.escape, left: 0},
];

// Health bars, as if this video fought against the finger of whoever watches it
export const Scoreboard: React.FC<{readonly frame: number}> = ({frame}) => {
	const {opening, scoreboard, colors, hunger, sleep, laziness, roach} =
		useContent();
	const enter = opening === 'dare' ? 15 : 97;
	const isQuiet = frame >= CUTS.quiet && frame < CUTS.strike;

	if (frame < enter - 4 || isQuiet || frame >= CUTS.question) {
		return null;
	}

	const rounds = [
		{from: CUTS.hunger, name: hunger.word, hit: IMPACTS.hunger},
		{from: CUTS.sleep, name: sleep.word, hit: IMPACTS.sleep},
		{from: CUTS.laziness, name: laziness.word, hit: IMPACTS.laziness},
		{from: CUTS.roach, name: roach.word, hit: IMPACTS.roach},
	];
	const round =
		frame < CUTS.escape
			? rounds.filter(({from}) => frame >= from).at(-1)
			: undefined;
	const damage: readonly Damage[] =
		round === undefined
			? [...FINGER_DAMAGE[opening], ...BODY_DAMAGE]
			: [{at: round.hit, left: 0}];
	const level = (now: number) =>
		damage.filter(({at}) => now >= at).at(-1)?.left ?? 1;
	const last = damage.filter(({at}) => frame >= at).at(-1);
	// The part that was just lost stays white for a moment
	const lost =
		last === undefined
			? 1
			: interpolate(
					frame,
					[last.at + 5, last.at + 13],
					[level(last.at - 1), last.left],
					{...clamp, easing: Easing.inOut(Easing.quad)},
				);
	const filled =
		round === undefined
			? interpolate(frame, [enter + 2, enter + 14], [0, 1], clamp)
			: interpolate(frame, [round.from, round.from + 6], [0, 1], clamp);
	const drop = -260 * fall(frame, enter, 4);
	const jolt = last === undefined ? 0 : 12 * recoil(frame, last.at, 3);
	const isOver = frame >= IMPACTS.escape;
	const sides = [
		{
			x: LEFT,
			name: round === undefined ? scoreboard.video : scoreboard.brand,
			color: colors.yellow,
			value: filled,
			ghost: filled,
			direction: 1,
		},
		{
			x: RIGHT,
			name: round === undefined ? scoreboard.finger : round.name,
			color: round === undefined ? colors.cyan : colors.pink,
			value: Math.min(filled, level(frame)),
			ghost: Math.min(filled, lost),
			direction: -1,
		},
	];

	return (
		<Drawing style={{transform: `translateY(${drop + jolt}px)`}}>
			{sides.map(({x, name, color, value, ghost, direction}) => {
				const labelWidth = Math.min(WIDTH, name.length * 21.5);
				return (
					<g key={direction}>
						<g transform={`translate(${x} ${TOP + LABEL + 12}) skewX(-16)`}>
							<rect
								x={direction === 1 ? -8 : -WIDTH - 8}
								y={-8}
								width={WIDTH + 16}
								height={BAR + 16}
								fill={colors.ink}
							/>
							<rect
								x={direction === 1 ? -3 : -WIDTH - 3}
								y={-3}
								width={WIDTH + 6}
								height={BAR + 6}
								fill="white"
							/>
							<rect
								x={direction === 1 ? 0 : -WIDTH}
								y={0}
								width={WIDTH}
								height={BAR}
								fill="#3a3a42"
							/>
							{/* Both bars are lost towards the middle */}
							<rect
								x={direction === 1 ? 0 : -WIDTH * ghost}
								y={0}
								width={WIDTH * ghost}
								height={BAR}
								fill="white"
							/>
							<rect
								x={direction === 1 ? 0 : -WIDTH * value}
								y={0}
								width={WIDTH * value}
								height={BAR}
								fill={color}
							/>
							<rect
								x={direction === 1 ? 0 : -WIDTH * value}
								y={0}
								width={WIDTH * value}
								height={9}
								fill="white"
								opacity={0.55}
							/>
						</g>
						<Word
							text={name}
							box={{
								left: direction === 1 ? x + 4 : x - labelWidth - 10,
								top: TOP,
								width: labelWidth,
								height: LABEL,
							}}
							color="white"
							outline={{color: colors.ink, width: 11}}
							block={null}
							warp={null}
							pose={null}
						/>
					</g>
				);
			})}
			<g
				transform={`translate(540 ${TOP + LABEL + 12 + BAR / 2}) rotate(${isOver ? -8 : 0}) scale(${isOver ? 2 + recoil(frame, 608, 3) * 0.6 : 1})`}
			>
				<circle r={isOver ? 0 : 33} fill={colors.ink} />
				{isOver ? (
					<Word
						text={scoreboard.knockout}
						box={{left: -72, top: -30, width: 144, height: 60}}
						color={colors.pink}
						outline={{color: 'white', width: 14}}
						block={null}
						warp={null}
						pose={null}
					/>
				) : (
					<path
						d="M-15 -15L15 15M15 -15L-15 15"
						stroke="white"
						strokeWidth={10}
					/>
				)}
			</g>
		</Drawing>
	);
};
