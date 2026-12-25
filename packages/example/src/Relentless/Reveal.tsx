import React from 'react';
import {Easing, random} from 'remotion';
import {SANS} from '../YearRecap/fonts';
import {useContent} from './content';
import {Cutout, Finger, Mask} from './Cutouts';
import {Burst, Dots, ease, fall, pulse, Rays, recoil} from './fx';
import {Drawing, Word} from './letters';
import {Stamp, Strip} from './Stamp';
import {BEAT, CUTS, IMPACTS} from './timing';

const LEFT = 75;
const WIDTH = 930;

// Where the mask is when it has come close to the camera
const CLOSE = {y: 590, width: 900};

// What a video is made of, on a tape that keeps running
const Ticker: React.FC<{readonly frame: number}> = ({frame}) => {
	const {ingredients, colors} = useContent();
	const gap = 2.4;
	const total = ingredients.reduce((sum, {length}) => sum + length + gap, 0);
	const length = 1240;
	const unit = length / total;

	return (
		<svg x={-100} y={1138} width={1280} height={78} viewBox="0 0 1280 78">
			<rect width={1280} height={78} fill="white" />
			<g transform={`translate(${-((frame * 6) % length)} 0)`}>
				{[0, 1, 2].flatMap((round) =>
					ingredients.map((word, index) => {
						const before = ingredients
							.slice(0, index)
							.reduce((sum, previous) => sum + previous.length + gap, 0);
						const left = round * length + before * unit;
						const end = left + (word.length + gap / 2) * unit;
						return (
							<React.Fragment key={`${round}-${word}`}>
								<Word
									text={word}
									box={{left, top: 22, width: word.length * unit, height: 35}}
									color={colors.ink}
									outline={null}
									block={null}
									warp={null}
									pose={null}
								/>
								<path
									d={`M${end - 18} 57l18 -35h16l-18 35z`}
									fill={colors.pink}
								/>
							</React.Fragment>
						);
					}),
				)}
			</g>
		</svg>
	);
};

export const Question: React.FC<{readonly frame: number}> = ({frame}) => {
	const {question, colors} = useContent();
	const f = frame - CUTS.question;
	const beat = (f % BEAT) / BEAT;
	const rise = ease(frame, [636, 644], [0, 1], Easing.out(Easing.back(1.6)));
	// The second word makes itself comfortable, until the third one arrives
	const stretch =
		frame < 642
			? 330 * ease(frame, [631, 640], [0, 1], Easing.inOut(Easing.quad))
			: -46 * recoil(frame, 642, 3);
	// In the end, the mask comes at the camera and covers the words
	const lunge = 1 - fall(frame, CUTS.reveal, 9);
	const mask = (
		<div
			style={{
				position: 'absolute',
				inset: 0,
				transformOrigin: '540px 1580px',
				transform: `translateY(${900 * (1 - rise) + 10 * beat}px) scale(${1 + 0.03 * (1 - beat)})`,
			}}
		>
			<Mask
				x={540}
				y={1150 + (CLOSE.y - 1150) * lunge}
				width={740 + (CLOSE.width - 740) * lunge}
				color={colors.pink}
				glow={1 - beat}
			/>
		</div>
	);

	return (
		<div
			style={{position: 'absolute', inset: 0, backgroundColor: colors.yellow}}
		>
			<Rays x={540} y={1440} angle={frame * 0.8} color="#ffdf3d" count={24} />
			<Dots color="#e5ae00" from={1100} />
			{lunge === 0 ? mask : null}
			<Drawing style={null}>
				<Stamp
					frame={frame}
					at={CUTS.question}
					text={question[0]}
					box={{left: LEFT, top: 346, width: WIDTH, height: 152}}
					color={colors.ink}
					outline={null}
					from={1.5}
				/>
				<Stamp
					frame={frame}
					at={CUTS.question + 6}
					text={question[1]}
					box={{left: LEFT, top: 572, width: WIDTH, height: 206 + stretch}}
					color={colors.ink}
					outline={null}
					from={1.5}
				/>
				{frame < 640 ? null : (
					<g
						transform={`translate(540 970) rotate(-3) scale(${(1 + 1.4 * fall(frame, 642, 3)) * (1 + 0.025 * (1 - beat))}) translate(-540 -970)`}
					>
						<rect x={-90} y={826} width={1260} height={284} fill={colors.ink} />
						<Word
							text={question[2]}
							box={{left: 82, top: 880, width: 916, height: 196}}
							color={colors.yellow}
							outline={null}
							block={null}
							warp={null}
							pose={null}
						/>
					</g>
				)}
				{frame < 645 ? null : (
					<g
						transform={`translate(${-1300 * fall(frame, 650, 5)} 0) rotate(-3 540 1176)`}
					>
						<Ticker frame={f} />
					</g>
				)}
			</Drawing>
			{lunge === 0 ? null : mask}
		</div>
	);
};

const SPLIT = IMPACTS.mask;

// Where the mask breaks, from its upper edge down. Parts of its width.
const CRACK = [
	[0.02, -0.02],
	[-0.035, 0.12],
	[0.03, 0.26],
	[-0.02, 0.41],
	[0.045, 0.55],
	[-0.03, 0.7],
	[0.03, 0.86],
	[-0.025, 1.02],
	[0.02, 1.2],
].map(([x, y]) => [540 + x * CLOSE.width, CLOSE.y + y * CLOSE.width]);

const SLABS = [
	{at: 702, top: 404, height: 150, angle: -2},
	{at: 708, top: 632, height: 186, angle: 1.2},
];
const DETAILS = [
	{at: 714, top: 878, side: -1},
	{at: 717, top: 987, side: 1},
	{at: 720, top: 1096, side: -1},
] as const;

// Everything that comes down flattens the word behind the mask a bit more
const PRESSURE = [
	{at: 702, by: 54},
	{at: 708, by: 222},
	{at: 714, by: 118},
	{at: 717, by: 200},
];
const FLOOR = 1200;

// The mask breaks, and the one behind it has something to offer
export const Reveal: React.FC<{readonly frame: number}> = ({frame}) => {
	const {answer, offer, colors} = useContent();
	const age = frame - SPLIT;
	const strain = (frame - CUTS.reveal) / (SPLIT - CUTS.reveal);
	const tremble = (axis: string) =>
		(random(`${axis}-${frame}`) - 0.5) * 30 * strain;

	if (age < 0) {
		return (
			<div
				style={{position: 'absolute', inset: 0, backgroundColor: colors.ink}}
			>
				<Dots color={colors.pink} from={1050} />
				<Mask
					x={540 + tremble('x')}
					y={CLOSE.y + tremble('y') - 26 * recoil(frame, CUTS.reveal, 3)}
					width={CLOSE.width}
					color={colors.pink}
					glow={0.3 + 0.7 * strain}
				/>
				<Drawing style={null}>
					{[
						{color: colors.pink, width: 34},
						{color: 'white', width: 13},
					].map(({color, width}) => (
						<path
							key={color}
							d={`M${CRACK.map((point) => point.join(' ')).join('L')}`}
							fill="none"
							stroke={color}
							strokeWidth={width * strain}
							strokeLinejoin="bevel"
							pathLength={1}
							strokeDasharray={1}
							strokeDashoffset={
								1 - ease(frame, [675, 683], [0, 1], Easing.linear)
							}
						/>
					))}
					<Stamp
						frame={frame}
						at={CUTS.reveal + 2}
						text={answer[0]}
						box={{left: LEFT, top: 372, width: WIDTH, height: 184}}
						color="white"
						outline={colors.ink}
						from={1.2}
					/>
				</Drawing>
			</div>
		);
	}

	const beat = ((frame - CUTS.reveal) % BEAT) / BEAT;
	const roof = PRESSURE.reduce(
		(sum, {at, by}) => sum + by * (1 - fall(frame, at, 3)),
		FLOOR - PRESSURE.reduce((sum, {by}) => sum + by, 0),
	);
	const pop =
		1 - 0.45 * Math.exp(-age / 1.5) + 0.12 * recoil(frame, SPLIT + 3, 3);
	const reach = ease(frame, [746, 774], [0, 1], Easing.inOut(Easing.cubic));
	// While there is time to read, the two words take room from each other
	const fight =
		40 * (pulse(frame, 732) + pulse(frame, 756)) -
		52 * (pulse(frame, 744) + pulse(frame, 768));
	const slabs = [
		{...SLABS[0], height: SLABS[0].height + fight},
		{
			...SLABS[1],
			top: SLABS[1].top + fight,
			height: SLABS[1].height - fight,
		},
	];

	return (
		<div style={{position: 'absolute', inset: 0, backgroundColor: colors.pink}}>
			<Rays x={540} y={920} angle={frame * 0.8} color="#ff5c9f" count={20} />
			<Dots color="#d9216b" from={1100} />
			<Drawing style={null}>
				{age < 9 ? (
					<Burst
						x={540}
						y={910}
						radius={520 + 150 * age}
						spikes={15}
						seed={`mask-${Math.floor(age / 3)}`}
						color="white"
						outline={null}
					/>
				) : null}
				{frame < SLABS[0].at ? (
					<Word
						text={answer[0]}
						box={{left: LEFT, top: 372, width: WIDTH, height: 184}}
						color="white"
						outline={{color: colors.ink, width: 24}}
						block={{color: colors.ink, x: 12, y: 16}}
						warp={null}
						pose={null}
					/>
				) : null}
				{FLOOR - roof < 30 ? null : (
					<g
						transform={`translate(540 900) scale(${pop}) translate(-540 -900)`}
					>
						<Word
							text={answer[1]}
							box={{left: LEFT, top: roof, width: WIDTH, height: FLOOR - roof}}
							color={colors.yellow}
							outline={{color: colors.ink, width: 26}}
							block={{color: colors.ink, x: 16, y: 22}}
							warp={null}
							pose={null}
						/>
					</g>
				)}
			</Drawing>
			{/* The two halves fly out of the picture */}
			{age < 14
				? [-1, 1].map((side) => (
						<div
							key={side}
							style={{
								position: 'absolute',
								inset: 0,
								clipPath: `polygon(${[...CRACK, [540 + 900 * side, CRACK[8][1]], [540 + 900 * side, CRACK[0][1]]].map(([x, y]) => `${x}px ${y}px`).join(',')})`,
								transformOrigin: `${540 + 225 * side}px 1120px`,
								transform: `translate(${side * 82 * age}px, ${4.5 * age ** 2 - 30 * age}px) rotate(${side * 5 * age}deg)`,
							}}
						>
							<Cutout
								name="mask"
								x={540}
								y={CLOSE.y}
								width={CLOSE.width}
								anchor={[0.5, 0]}
								transform={null}
								style={null}
							/>
						</div>
					))
				: null}
			{frame < 746 ? null : (
				<Finger
					x={600}
					y={2100 - 560 * reach}
					angle={-6 + 6 * Math.sin(frame / 5)}
					scale={1.2}
					height={1}
					isBandaged
				/>
			)}
			<Drawing style={null}>
				{slabs.map(({at, top, height, angle}, index) =>
					frame < at - 5 ? null : (
						<g
							key={at}
							transform={`translate(540 ${top + height / 2 - 1500 * fall(frame, at, 5)}) rotate(${angle}) scale(${1 + 0.025 * (1 - beat)}) translate(-540 ${-top - height / 2})`}
						>
							<rect
								x={-90}
								y={top - 36}
								width={1260}
								height={height + 72}
								fill={colors.ink}
							/>
							<Word
								text={offer.words[index]}
								box={{left: 92, top, width: 896, height}}
								color={index === 0 ? 'white' : colors.yellow}
								outline={null}
								block={null}
								warp={null}
								pose={null}
							/>
						</g>
					),
				)}
				<g
					transform={`translate(540 1040) scale(${1 + 0.015 * (1 - beat)}) translate(-540 -1040)`}
				>
					{DETAILS.map(({at, top, side}, index) => (
						<Strip
							key={at}
							frame={frame}
							at={at}
							side={side}
							text={offer.details[index]}
							top={top}
							height={104}
							size={84}
							angle={0}
							color={colors.ink}
						/>
					))}
					{offer.note === null || frame < 718 ? null : (
						<text
							x={540}
							y={1238}
							textAnchor="middle"
							fontFamily={SANS}
							fontWeight={600}
							fontSize={33}
							fill={colors.ink}
						>
							{offer.note}
						</text>
					)}
				</g>
			</Drawing>
		</div>
	);
};
