import React from 'react';
import {Easing, random} from 'remotion';
import {SANS} from '../YearRecap/fonts';
import {useContent} from './content';
import {Cutout} from './Cutouts';
import {Burst, Cracks, Dots, ease, fall, Rays, recoil} from './fx';
import {Drawing, setWord, Word} from './letters';
import {CUTS, IMPACTS} from './timing';

const LEFT = 75;
const WIDTH = 930;

// Who your brand is up against, until the rival takes over the picture
const Before: React.FC<{
	readonly frame: number;
	readonly text: string;
	readonly from: number;
	readonly until: number;
}> = ({frame, text, from, until}) => {
	const {colors} = useContent();
	const width = Math.min(WIDTH, text.length * 48);
	return frame >= until ? null : (
		<Drawing
			style={{
				transform: `translateX(${-1100 * fall(frame, from + 1, 4)}px)`,
			}}
		>
			<Word
				text={text}
				box={{left: 540 - width / 2, top: 452, width, height: 62}}
				color="white"
				outline={{color: colors.ink, width: 18}}
				block={null}
				warp={null}
				pose={null}
			/>
		</Drawing>
	);
};

// Says that the business is only an example
const Label: React.FC<{readonly text: string}> = ({text}) => {
	const {exampleLabel, colors} = useContent();
	return (
		<div
			style={{
				position: 'absolute',
				left: 0,
				right: 0,
				top: 1178,
				display: 'flex',
				justifyContent: 'center',
			}}
		>
			<div
				style={{
					backgroundColor: colors.ink,
					color: 'white',
					fontFamily: SANS,
					fontSize: 38,
					fontWeight: 700,
					lineHeight: '62px',
					padding: '0 26px',
					transform: 'rotate(-2deg)',
				}}
			>
				{exampleLabel}: {text}
			</div>
		</div>
	);
};

const BITE = IMPACTS.hunger;

// The word ends up as the filling of a burger
export const Hunger: React.FC<{readonly frame: number}> = ({frame}) => {
	const {hunger, colors} = useContent();
	const age = frame - BITE;
	const squash = age < 0 ? 0 : 1 - 0.3 * recoil(frame, BITE, 3.2);
	const drop = fall(frame, BITE, 7);
	const rise = fall(frame, BITE, 7);
	const bounce = 18 * recoil(frame, BITE, 3.2);
	const height = age < 0 ? 520 : 520 + (224 - 520) * squash;
	const top = age < 0 ? 580 : 914 - height / 2;
	const growl = age < 0 ? Math.sin(frame * 2.1) * 5 : 0;
	const drip = 1 - Math.exp(-age / 7);

	return (
		<div
			style={{position: 'absolute', inset: 0, backgroundColor: colors.orange}}
		>
			<Rays x={540} y={900} angle={frame * 0.9} color="#ff8126" count={14} />
			<Dots color="#e05500" from={1100} />
			{age < 0 ? null : (
				<Drawing style={null}>
					<Burst
						x={540}
						y={905}
						radius={760 + 90 * Math.exp(-age / 2)}
						spikes={17}
						seed={`bite-${Math.floor(age / 6)}`}
						color={colors.yellow}
						outline={null}
					/>
				</Drawing>
			)}
			<Cutout
				name="bun-base"
				x={540}
				y={982 + 1100 * rise + bounce}
				width={920}
				anchor={[0.5, 0]}
				transform={null}
				style={null}
			/>
			<Drawing style={null}>
				<Word
					text={hunger.word}
					box={{
						left: LEFT - 30 * squash + growl,
						top,
						width: WIDTH + 60 * squash,
						height,
					}}
					color={age < 0 ? 'white' : '#5a1a06'}
					outline={{color: age < 0 ? colors.ink : 'white', width: 22}}
					block={null}
					warp={
						age < 0
							? null
							: (x, y) => [
									x +
										(x - 540) * 0.05 * Math.cos(((y - 914) / height) * Math.PI),
									y,
								]
					}
					pose={null}
				/>
				{/* A slice of cheese which drips over the word */}
				{age < 1 ? null : (
					<path
						d={`M64 776L1016 776L1020 812Q960 ${830 + 34 * drip} 930 814L850 812Q820 ${840 + 58 * drip} 780 814L560 812Q520 ${826 + 26 * drip} 486 814L330 812Q292 ${846 + 62 * drip} 252 814L150 812Q110 ${828 + 28 * drip} 60 812Z`}
						fill={colors.yellow}
						stroke={colors.ink}
						strokeWidth={8}
						strokeLinejoin="round"
					/>
				)}
			</Drawing>
			<Cutout
				name="bun-top"
				x={540}
				y={812 - 1300 * drop - bounce}
				width={900}
				anchor={[0.5, 1]}
				transform={null}
				style={null}
			/>
			<Before
				frame={frame}
				text={hunger.before}
				from={CUTS.hunger}
				until={BITE - 2}
			/>
			<Label text={hunger.ad} />
		</div>
	);
};

const WAKES = IMPACTS.sleep;

// Two cups of coffee are the eyes, and they can hardly stay open
export const Sleep: React.FC<{readonly frame: number}> = ({frame}) => {
	const {sleep, colors} = useContent();
	const age = frame - WAKES;
	const isAwake = age >= 0;
	const f = frame - CUTS.sleep;
	// How far the lids have come down, from -1 to 1
	const lid = isAwake
		? -1
		: ease(f, [0, 13], [-0.1, 0.82], Easing.inOut(Easing.quad)) +
			0.12 * Math.sin(f * 1.1);
	const nod = isAwake
		? 0
		: 26 * ease(f, [2, 16], [0, 1], Easing.in(Easing.quad));
	const size = isAwake ? 1.13 + 0.3 * recoil(frame, WAKES, 4) : 0.98;
	const cups = [
		{x: 420, letter: 1},
		{x: 868, letter: 3},
	];
	const letters = [
		{index: 0, left: 75, width: 190},
		{index: 2, left: 566, width: 156},
	];
	const radius = 137;

	return (
		<div
			style={{
				position: 'absolute',
				inset: 0,
				backgroundColor: isAwake ? colors.violet : '#2a1170',
			}}
		>
			{isAwake ? (
				<Rays x={644} y={850} angle={frame * 1.6} color="#7e45ff" count={22} />
			) : null}
			<Dots color={isAwake ? '#4c14d6' : '#1c0a52'} from={1000} />
			<div
				style={{
					position: 'absolute',
					inset: 0,
					transformOrigin: '540px 1100px',
					transform: `translateY(${nod}px) rotate(${nod * 0.16}deg)`,
				}}
			>
				<Drawing style={null}>
					{letters.map(({index, left, width}) => (
						<Word
							key={index}
							text={sleep.word[index]}
							box={{
								left,
								top: isAwake ? 600 - 24 * recoil(frame, WAKES, 4) : 640,
								width,
								height: isAwake ? 510 + 24 * recoil(frame, WAKES, 4) : 470,
							}}
							color="white"
							outline={{color: colors.ink, width: 20}}
							block={null}
							warp={null}
							pose={null}
						/>
					))}
				</Drawing>
				{cups.map(({x, letter}) => (
					<Cutout
						key={letter}
						name="cup"
						x={x + (isAwake ? (random(`eye-${frame}`) - 0.5) * 8 : 0)}
						y={866}
						width={radius * 2 * size}
						anchor={[0.5, 0.5]}
						transform={null}
						style={null}
					/>
				))}
				<Drawing style={null}>
					{cups.map(({x, letter}) => {
						const r = radius * size + 6;
						return isAwake ? (
							<path
								key={letter}
								d={new Array(5)
									.fill(null)
									.map((_, index) => {
										const angle = ((index - 2) * 24 - 90) * (Math.PI / 180);
										const from = r + 16;
										const to = r + 58 + 12 * recoil(frame, WAKES, 5);
										return `M${x + Math.cos(angle) * from} ${866 + Math.sin(angle) * from}L${x + Math.cos(angle) * to} ${866 + Math.sin(angle) * to}`;
									})
									.join('')}
								stroke="white"
								strokeWidth={13}
							/>
						) : (
							<g key={letter}>
								<path
									d={`M${x - r} 866A${r} ${r} 0 0 1 ${x + r} 866Q${x} ${866 + r * 1.9 * lid} ${x - r} 866Z`}
									fill="#8f68ff"
									stroke={colors.ink}
									strokeWidth={11}
									strokeLinejoin="round"
								/>
								<path
									d={[-0.6, -0.3, 0, 0.3, 0.6]
										.map((t) => {
											const y = 866 + r * 0.95 * lid * (1 - t * t);
											return `M${x + t * r} ${y}l${t * 34} 34`;
										})
										.join('')}
									stroke={colors.ink}
									strokeWidth={11}
								/>
							</g>
						);
					})}
					{isAwake
						? null
						: [0, 1, 2].map((index) => {
								const life = (f + index * 9) % 27;
								const box = 34 + life * 2.6;
								return (
									<Word
										key={index}
										text="Z"
										box={{
											left:
												700 + index * 40 + life * 7 + 14 * Math.sin(life / 3),
											top: 700 - life * 9,
											width: box * 0.9,
											height: box,
										}}
										color="white"
										outline={null}
										block={null}
										warp={null}
										pose={null}
									/>
								);
							})}
				</Drawing>
			</div>
			<Before
				frame={frame}
				text={sleep.before}
				from={CUTS.sleep}
				until={WAKES}
			/>
			<Label text={sleep.ad} />
		</div>
	);
};

const DROPS = IMPACTS.laziness;

// Hangs there, until the kettlebell arrives
export const Laziness: React.FC<{readonly frame: number}> = ({frame}) => {
	const {laziness, colors} = useContent();
	const age = frame - DROPS;
	const f = frame - CUTS.laziness;
	const isOver = age >= 0;
	const slack = ease(f, [0, 17], [0.35, 1], Easing.inOut(Easing.quad));
	const flat = 128 - 34 * recoil(frame, DROPS, 3.4);
	const ground = 1108;

	return (
		<div
			style={{
				position: 'absolute',
				inset: 0,
				backgroundColor: isOver ? colors.yellow : '#c9c6bd',
			}}
		>
			{isOver ? (
				<>
					<Rays x={540} y={1090} angle={8} color="#f2b800" count={20} />
					<Drawing style={null}>
						<Cracks
							x={540}
							y={ground}
							reach={ease(age, [0, 4], [350, 1200], Easing.out(Easing.quad))}
							seed="ground"
							color={colors.ink}
							weight={12}
						/>
					</Drawing>
				</>
			) : (
				<Dots color="#aeaaa0" from={900} />
			)}
			<Drawing style={null}>
				{isOver ? (
					<Word
						text={laziness.word}
						box={{
							left: 62 - 14 * recoil(frame, DROPS, 3.4),
							top: ground - flat,
							width: 956 + 28 * recoil(frame, DROPS, 3.4),
							height: flat,
						}}
						color={colors.ink}
						outline={{color: 'white', width: 18}}
						block={null}
						warp={null}
						pose={null}
					/>
				) : (
					<Word
						text={laziness.word}
						box={{left: 100, top: 640, width: 880, height: 330}}
						color={colors.ink}
						outline={null}
						block={null}
						warp={(x, y) => {
							// Like wet laundry, and every letter drips a little further
							const middle = 1 - ((x - 540) / 440) ** 2;
							const down = (y - 640) / 330;
							return [
								x + Math.sin(y / 90 + f / 4) * 12 * slack,
								y +
									slack *
										(middle * 120 +
											Math.max(0, down) ** 2 *
												(50 + 44 * Math.sin(x / 47 + 1.3))),
							];
						}}
						pose={null}
					/>
				)}
			</Drawing>
			{frame < DROPS - 6 ? null : (
				<Cutout
					name="kettlebell"
					x={540}
					y={
						ground -
						flat +
						14 -
						1500 * fall(frame, DROPS, 6) -
						(age > 2
							? 34 * Math.abs(Math.sin((age - 2) / 2.2)) * Math.exp(-age / 4)
							: 0)
					}
					width={384}
					anchor={[0.5, 0.995]}
					transform={`rotate(${isOver ? 5 * recoil(frame, DROPS, 5) : -7}deg)`}
					style={null}
				/>
			)}
			<Before
				frame={frame}
				text={laziness.before}
				from={CUTS.laziness}
				until={DROPS}
			/>
			<Label text={laziness.ad} />
		</div>
	);
};

const SMASH = IMPACTS.roach;

// The letters have grown legs. Not for long.
export const Roach: React.FC<{readonly frame: number}> = ({frame}) => {
	const {roach, colors} = useContent();
	const age = frame - SMASH;
	const isOver = age >= 0;
	const f = frame - CUTS.roach;
	const top = isOver ? 940 + 16 * recoil(frame, SMASH, 3) : 640;
	const height = isOver ? 176 - 30 * recoil(frame, SMASH, 3) : 340;
	const box = {left: LEFT + 20, top, width: WIDTH - 40, height};
	const crawl = isOver ? 0 : 34 * Math.sin(f / 2.7);
	const flee = isOver
		? 0
		: 40 * ease(f, [10, 17], [0, 1], Easing.in(Easing.quad));
	const letters = setWord(roach.word, box, null);
	const lift = ease(age, [2, 9], [0, 1], Easing.inOut(Easing.quad));

	return (
		<div style={{position: 'absolute', inset: 0, backgroundColor: colors.cyan}}>
			<Dots color="#00a5da" from={1000} />
			{isOver ? (
				<Drawing style={null}>
					<Burst
						x={540}
						y={1026}
						radius={650 + 130 * Math.exp(-age / 2)}
						spikes={21}
						seed="splat"
						color={colors.green}
						outline={colors.ink}
					/>
				</Drawing>
			) : null}
			<Drawing style={null}>
				{letters.map(({left, right}, index) => {
					const middle = (left + right) / 2;
					const hop = isOver ? 0 : 13 * Math.sin(f * 1.9 + index * 1.7);
					const turn = isOver
						? (random(`flat-${index}`) - 0.5) * 9
						: 6 * Math.sin(f * 1.4 + index);
					const half = (right - left) / 2;
					const legs = [-1, 1].flatMap((side) =>
						[0.3, 0.55, 0.8].map((down, leg) => {
							const step = isOver
								? 0
								: 16 * Math.sin(f * 2.6 + leg * 2 + index + side);
							const x = middle + side * half * 0.8;
							const y = top + height * down;
							const long = isOver ? 74 : 46;
							return `M${x} ${y}l${side * long} ${isOver ? (leg - 1) * 46 : -22 + step}l${side * 20} ${isOver ? (leg - 1) * 40 : 52}`;
						}),
					);
					const feelers = [-1, 1].map((side) => {
						const wave = isOver ? 30 * side : 14 * Math.sin(f * 1.7 + index);
						return `M${middle + side * 16} ${top + 8}q${side * 12 + wave} -70 ${side * 52 + wave} -96`;
					});

					return (
						<g
							key={index}
							transform={`translate(${crawl + flee} ${hop}) rotate(${turn} ${middle} ${top + height / 2})`}
						>
							<path
								d={[...legs, ...feelers].join('')}
								fill="none"
								stroke={colors.ink}
								strokeWidth={9}
								strokeLinejoin="round"
								strokeLinecap="round"
							/>
						</g>
					);
				})}
				<Word
					text={roach.word}
					box={box}
					color={isOver ? 'white' : '#7a2c0c'}
					outline={{color: colors.ink, width: 20}}
					block={null}
					warp={null}
					pose={(index, x, y) => {
						const hop = isOver ? 0 : 13 * Math.sin(f * 1.9 + index * 1.7);
						const turn = isOver
							? (random(`flat-${index}`) - 0.5) * 9
							: 6 * Math.sin(f * 1.4 + index);
						return `translate(${crawl + flee} ${hop}) rotate(${turn} ${x} ${y})`;
					}}
				/>
			</Drawing>
			{frame < SMASH - 5 ? null : (
				<Cutout
					name="flip-flop"
					x={560 + 190 * lift}
					y={1080 - 1500 * fall(frame, SMASH, 5) - 250 * lift}
					width={600}
					anchor={[0.4, 0.93]}
					transform={`rotate(${-12 + 5 * recoil(frame, SMASH, 4) + 26 * lift}deg) scale(${1 - 0.14 * lift})`}
					style={null}
				/>
			)}
			<Before
				frame={frame}
				text={roach.before}
				from={CUTS.roach}
				until={SMASH - 3}
			/>
			<Label text={roach.ad} />
		</div>
	);
};
