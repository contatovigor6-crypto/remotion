import {fitText} from '@remotion/layout-utils';
import React from 'react';
import {Easing, Img, interpolate, random, staticFile} from 'remotion';
import {SANS, SERIF} from '../YearRecap/fonts';
import {INK, PAPER} from '../YearRecap/palette';
import {clamp} from '../YearRecap/parts';
import {useContent} from './content';
import type {PathPoint} from './Cursor';
import {Cursor} from './Cursor';
import {DISPLAY, GOTHIC, PIXEL, SCRIPT, SIGN} from './fonts';
import {CAP_HEIGHT, fitLetters, Letters} from './Letters';
import {BEAT, CUES, CUTS} from './timing';

// The headline stands on the horizon
const HORIZON = 1370;
const LINE_GAP = 38;

const PLAIN: React.CSSProperties = {
	position: 'absolute',
	left: 0,
	right: 0,
	textAlign: 'center',
	fontFamily: SANS,
	fontWeight: 480,
	fontSize: 78,
	lineHeight: '96px',
	letterSpacing: '-0.01em',
};

export const PlainPage: React.FC<{readonly text: string}> = ({text}) => (
	<div style={{position: 'absolute', inset: 0, backgroundColor: '#fff'}}>
		<div style={{...PLAIN, top: 872, color: '#111'}}>{text}</div>
	</div>
);

// What is being said, for everybody who watches without sound
const Subtitle: React.FC<{
	readonly frame: number;
	readonly layer: {
		readonly before: string;
		readonly name: string;
		readonly effect: string;
	};
	readonly cues: readonly number[];
	readonly color: string;
	readonly tagColor: string;
}> = ({frame, layer, cues, color, tagColor}) => {
	const words = [layer.before, layer.name, ...layer.effect.split(' ')];

	return (
		<div
			style={{
				position: 'absolute',
				left: 80,
				top: HORIZON + 62,
				display: 'flex',
				alignItems: 'baseline',
				whiteSpace: 'pre',
				fontFamily: SERIF,
				fontSize: 82,
				lineHeight: '92px',
				letterSpacing: '-0.015em',
				color,
			}}
		>
			{words.map((word, index) => (
				<span
					key={index}
					style={{
						opacity: frame < cues[Math.min(index, cues.length - 1)] ? 0 : 1,
						marginRight: 18,
						...(index === 1
							? {
									padding: '4px 26px 8px',
									borderRadius: 50,
									backgroundColor: tagColor,
									color: INK,
									fontFamily: SANS,
									fontWeight: 780,
									fontSize: 60,
									letterSpacing: '-0.02em',
								}
							: null),
					}}
				>
					{word}
				</span>
			))}
		</div>
	);
};

// The same sentence in seven tones of voice
const VOICES: readonly {
	readonly from: number;
	readonly family: string;
	readonly uppercase: boolean;
	readonly inverted: boolean;
	readonly rotate: number;
	readonly pointer: readonly [number, number];
}[] = [
	{
		from: 112,
		family: SERIF,
		uppercase: false,
		inverted: false,
		rotate: 0,
		pointer: [690, 1010],
	},
	{
		from: 117,
		family: GOTHIC,
		uppercase: false,
		inverted: false,
		rotate: 0,
		pointer: [710, 1250],
	},
	{
		from: 122,
		family: PIXEL,
		uppercase: false,
		inverted: true,
		rotate: 0,
		pointer: [620, 1330],
	},
	{
		from: 128,
		family: SCRIPT,
		uppercase: false,
		inverted: false,
		rotate: -9,
		pointer: [700, 1190],
	},
	{
		from: 133,
		family: SANS,
		uppercase: true,
		inverted: false,
		rotate: 0,
		pointer: [560, 1090],
	},
	{
		from: 139,
		family: SIGN,
		uppercase: true,
		inverted: false,
		rotate: 0,
		pointer: [700, 1290],
	},
	{
		from: 144,
		family: DISPLAY,
		uppercase: true,
		inverted: false,
		rotate: 0,
		pointer: [640, 1240],
	},
];

const VoicePage: React.FC<{readonly voice: (typeof VOICES)[number]}> = ({
	voice,
}) => {
	const {still} = useContent();
	const {family, uppercase, inverted, rotate} = voice;
	const lines = uppercase ? still.map((line) => line.toUpperCase()) : still;
	const color = inverted ? '#fff' : '#0b0b10';

	return (
		<div
			style={{
				position: 'absolute',
				inset: 0,
				overflow: 'hidden',
				backgroundColor: inverted ? '#0b0b10' : '#fff',
				color,
				fontFamily: family,
				whiteSpace: 'nowrap',
			}}
		>
			{family === SERIF ? (
				// Whispers
				<div
					style={{
						position: 'absolute',
						left: 330,
						top: 930,
						fontSize: 58,
						lineHeight: 1,
					}}
				>
					{lines.join(' ')}
				</div>
			) : family === SANS ? (
				// Can't stop talking
				new Array(17).fill(true).map((_, row) => (
					<div
						key={row}
						style={{
							position: 'absolute',
							left: -((row * 397) % 900),
							top: row * 116 - 20,
							fontWeight: 900,
							fontStretch: '125%',
							fontSize: 118,
							lineHeight: 1,
							letterSpacing: '-0.03em',
							color: row === 8 ? color : 'transparent',
							WebkitTextStroke: row === 8 ? undefined : `2.5px ${color}`,
						}}
					>
						{new Array(3).fill(lines.join(' ')).join(' ')}
					</div>
				))
			) : family === DISPLAY ? (
				// Shouts
				<div
					style={{
						position: 'absolute',
						left: 540,
						top: 960,
						translate: '-50% -50%',
						rotate: '-90deg',
						fontSize: fitText({
							text: lines[1],
							withinWidth: 2060,
							fontFamily: family,
						}).fontSize,
						lineHeight: 1,
					}}
				>
					{lines[1]}
				</div>
			) : (
				<div
					style={{
						position: 'absolute',
						left: 70,
						right: 70,
						top: 960,
						translate: '0px -50%',
						rotate: `${rotate}deg`,
					}}
				>
					{lines.map((line) => (
						<div
							key={line}
							style={{
								fontSize: Math.min(
									430,
									fitText({
										text: line,
										withinWidth: 930,
										fontFamily: family,
									}).fontSize,
								),
								lineHeight: family === SCRIPT ? 1.24 : 0.98,
							}}
						>
							{line}
						</div>
					))}
				</div>
			)}
		</div>
	);
};

const Headline: React.FC<{
	readonly color: string;
	readonly legs: number;
	readonly energy: number;
	readonly beat: number;
	// The letters talk: from 0 (closed mouth) to 1
	readonly voice: number;
	readonly voiceTime: number;
	readonly children: ((ground: number) => React.ReactNode) | null;
}> = ({color, legs, energy, beat, voice, voiceTime, children}) => {
	const {still} = useContent();
	const lines = still.map((line) => line.toUpperCase());
	const heights = lines.map(
		(line) => fitLetters(line, 920).fontSize * CAP_HEIGHT,
	);
	const grounds = [
		HORIZON - heights[2] - heights[1] - (LINE_GAP + legs) * 2,
		HORIZON - heights[2] - LINE_GAP - legs,
		HORIZON,
	];

	return (
		<>
			{lines.map((line, row) => (
				<Letters
					key={line}
					text={line}
					left={80}
					width={920}
					ground={grounds[row]}
					color={color}
					legs={row === 0 ? 0 : legs}
					crouch={0}
					energy={energy * (row === 0 ? 0.7 : 1)}
					beat={beat + row * 0.5}
					getPose={(index) => ({
						x: 0,
						y: 0,
						opacity: 1,
						scaleY:
							1 -
							voice *
								0.5 *
								Math.abs(Math.sin(voiceTime * 0.62 + index * 1.7 + row * 2.3)),
					})}
				/>
			))}
			{children?.(grounds[1])}
		</>
	);
};

type Mood = 'day' | 'dusk' | 'night';

const MOODS: readonly {readonly from: number; readonly mood: Mood}[] = [
	{from: 175, mood: 'day'},
	{from: 191, mood: 'dusk'},
	{from: 205, mood: 'night'},
	{from: CUTS.motion, mood: 'day'},
];

const TEXT_COLORS: Record<Mood, string> = {
	day: INK,
	dusk: '#35104a',
	night: '#a9b7ff',
};

const Cloud: React.FC<{
	readonly x: number;
	readonly y: number;
	readonly scale: number;
}> = ({x, y, scale}) => (
	<svg
		width={300}
		height={130}
		viewBox="0 0 300 130"
		style={{
			position: 'absolute',
			left: x,
			top: y,
			scale,
			transformOrigin: '0 0',
		}}
	>
		<path
			d="M52 128A44 44 0 0 1 50 40A62 62 0 0 1 164 26A50 50 0 0 1 244 58A35 35 0 0 1 250 128Z"
			fill={PAPER}
		/>
	</svg>
);

// The colors decide what time it is. Nothing moves before `life` goes up.
const Landscape: React.FC<{
	readonly mood: Mood;
	readonly life: number;
	readonly beat: number;
}> = ({mood, life, beat}) => {
	const {colors} = useContent();

	return (
		<div
			style={{
				position: 'absolute',
				inset: 0,
				overflow: 'hidden',
				backgroundColor:
					mood === 'day'
						? colors.yellow
						: mood === 'dusk'
							? '#ff6b8f'
							: '#121a5c',
			}}
		>
			{mood === 'day' ? (
				<>
					<svg
						width={2400}
						height={2400}
						viewBox="-1200 -1200 2400 2400"
						style={{
							position: 'absolute',
							left: 780 - 1200,
							top: 470 - 1200,
							rotate: `${beat * 11.25}deg`,
							opacity: life,
						}}
					>
						{new Array(16).fill(true).map((_, ray) => {
							const angle = (ray / 16) * Math.PI * 2;
							const spread = Math.PI / 32;

							return (
								<path
									key={ray}
									d={`M0 0L${Math.cos(angle - spread) * 1700} ${Math.sin(angle - spread) * 1700}L${Math.cos(angle + spread) * 1700} ${Math.sin(angle + spread) * 1700}Z`}
									fill="#ffb200"
								/>
							);
						})}
					</svg>
					<div
						style={{
							position: 'absolute',
							left: 780 - 250,
							top: 470 - 250,
							width: 500,
							height: 500,
							borderRadius: 250,
							backgroundColor: colors.orange,
							scale: 1 + 0.07 * life * Math.abs(Math.cos(Math.PI * beat)),
						}}
					/>
				</>
			) : mood === 'dusk' ? (
				<>
					<div
						style={{
							position: 'absolute',
							left: 540 - 470,
							top: HORIZON - 540,
							width: 940,
							height: 940,
							borderRadius: 470,
							backgroundColor: colors.yellow,
						}}
					/>
					{[0, 1, 2, 3, 4].map((stripe) => (
						<div
							key={stripe}
							style={{
								position: 'absolute',
								left: 0,
								right: 0,
								top: HORIZON - 60 - stripe * 76,
								height: 34 - stripe * 6,
								backgroundColor: '#ff6b8f',
							}}
						/>
					))}
				</>
			) : (
				<>
					{new Array(46).fill(true).map((_, star) => (
						<div
							key={star}
							style={{
								position: 'absolute',
								left: random(`starX${star}`) * 1080,
								top: random(`starY${star}`) * 1300,
								width: 5 + random(`starR${star}`) * 8,
								aspectRatio: 1,
								borderRadius: 9,
								backgroundColor: PAPER,
								opacity: 0.35 + random(`starO${star}`) * 0.6,
							}}
						/>
					))}
					<Img
						src={staticFile('year-recap/moon.webp')}
						style={{position: 'absolute', left: 520, top: 170, width: 520}}
					/>
				</>
			)}
			<svg
				width={1080}
				height={1920}
				style={{position: 'absolute', left: 0, top: 0}}
			>
				{mood === 'dusk' ? null : (
					<path
						d={`M0 ${HORIZON - 120}Q300 ${HORIZON - 260} 620 ${HORIZON - 90}T1080 ${HORIZON - 170}V1920H0Z`}
						fill={mood === 'day' ? '#ffa51f' : '#0d1447'}
					/>
				)}
				<path
					d={`M0 ${HORIZON - 6}H1080V1920H0Z`}
					fill={
						mood === 'day'
							? colors.orange
							: mood === 'dusk'
								? '#35104a'
								: '#070b2e'
					}
				/>
				{mood === 'dusk'
					? [
							[330, 214, 420],
							[500, 276, 330],
							[380, 338, 180],
							[470, 400, 260],
						].map(([x, y, width]) => (
							<rect
								key={y}
								x={x}
								y={HORIZON + y}
								width={width}
								height={12}
								rx={6}
								fill={colors.yellow}
								opacity={0.75}
							/>
						))
					: null}
			</svg>
			{life > 0 ? (
				<>
					<Cloud
						x={1080 - ((beat + 9) * 92 + 200) * life}
						y={226}
						scale={0.9}
					/>
					<Cloud
						x={1300 - ((beat + 9) * 64 + 100) * life}
						y={560}
						scale={0.62}
					/>
				</>
			) : null}
		</div>
	);
};

const getMood = (frame: number) =>
	MOODS.reduce(
		(current, entry) => (frame >= entry.from ? entry : current),
		MOODS[0],
	);

// Everything between the typography and the freeze
export const Scene: React.FC<{readonly frame: number}> = ({frame}) => {
	const {colors, sticker, color, motion, typography} = useContent();
	const {mood, from} = getMood(frame);
	const isColored = frame >= MOODS[0].from;
	const beat = (frame - CUTS.drop) / BEAT;
	const life = interpolate(
		frame,
		[CUES.motion[1], CUES.motion[1] + 9],
		[0, 1],
		{...clamp, easing: Easing.bezier(0.3, 1.5, 0.5, 1)},
	);
	const isAlive = frame >= CUES.motion[1];
	const slam = Math.exp(
		-Math.max(0, frame - (isColored ? from : CUES.type[4])) / 1.6,
	);
	const slap = interpolate(
		frame,
		[CUES.motion[3], CUES.motion[3] + 5],
		[0, 1],
		{...clamp, easing: Easing.bezier(0.3, 1.8, 0.5, 1)},
	);
	const sinceSlap = frame - CUES.motion[3];
	const planeProgress = interpolate(
		frame,
		[CUES.motion[1] + 2, CUTS.sound + 14],
		[0, 1],
		clamp,
	);

	return (
		<div
			style={{
				position: 'absolute',
				inset: 0,
				overflow: 'hidden',
				backgroundColor: '#fff',
			}}
		>
			{isColored ? <Landscape mood={mood} life={life} beat={beat} /> : null}
			<div
				style={{
					position: 'absolute',
					inset: 0,
					scale: 1 + slam * (isColored ? 0.035 : 0.2),
					transformOrigin: `540px ${HORIZON}px`,
				}}
			>
				<Headline
					color={isColored ? TEXT_COLORS[mood] : '#0b0b10'}
					legs={life * 104}
					energy={isAlive ? Math.min(1, life) * 0.9 : 0}
					beat={beat}
					voice={
						isColored
							? 0
							: interpolate(
									frame,
									[CUES.type[4], CUES.type[4] + 3, CUES.type[4] + 11, 167],
									[0, 1, 0.8, 0],
									clamp,
								)
					}
					voiceTime={frame}
				>
					{(ground) =>
						slap === 0 ? null : (
							<div
								style={{
									position: 'absolute',
									left: 96,
									top: ground - 132,
									padding: '6px 34px 12px',
									border: `10px solid ${PAPER}`,
									borderRadius: 26,
									backgroundColor: colors.pink,
									color: INK,
									fontFamily: DISPLAY,
									fontSize: 138,
									lineHeight: 1.12,
									whiteSpace: 'nowrap',
									boxShadow: '10px 14px 0 rgba(22, 23, 42, .28)',
									scale: 1.9 - slap * 0.9,
									opacity: Math.min(1, slap * 3),
									rotate: `${-8 + Math.sin(Math.PI * beat) * 3}deg`,
								}}
							>
								{sticker.toUpperCase()}
							</div>
						)
					}
				</Headline>
			</div>

			{planeProgress > 0 ? (
				<>
					<svg
						width={1080}
						height={700}
						style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}
					>
						<path
							d="M-140 640C140 560 180 330 420 330S760 420 1230 120"
							fill="none"
							stroke={INK}
							strokeWidth={7}
							strokeLinecap="round"
							strokeDasharray="4 26"
							pathLength={1000}
							mask="url(#trail)"
						/>
						<mask id="trail" maskUnits="userSpaceOnUse" x={-200} width={1500}>
							<path
								d="M-140 640C140 560 180 330 420 330S760 420 1230 120"
								fill="none"
								stroke="#fff"
								strokeWidth={30}
								pathLength={1}
								strokeDasharray={`${planeProgress} 2`}
							/>
						</mask>
					</svg>
					<Img
						src={staticFile('year-recap/plane.webp')}
						style={{
							position: 'absolute',
							left: 0,
							top: 0,
							width: 330,
							marginLeft: -165,
							marginTop: -115,
							offsetPath:
								'path("M-140 640C140 560 180 330 420 330S760 420 1230 120")',
							offsetDistance: `${planeProgress * 100}%`,
							offsetRotate: 'auto 12deg',
						}}
					/>
				</>
			) : null}

			{sinceSlap > 0
				? new Array(26).fill(true).map((_, piece) => {
						const angle =
							-Math.PI / 2 + (random(`a${piece}`) - 0.5) * Math.PI * 1.7;
						const speed = 16 + random(`s${piece}`) * 26;
						const size = 22 + random(`r${piece}`) * 34;
						const drag = (1 - Math.exp(-sinceSlap * 0.07)) / 0.07;

						return (
							<div
								key={piece}
								style={{
									position: 'absolute',
									left: 300 + Math.cos(angle) * speed * drag,
									top:
										HORIZON -
										430 +
										Math.sin(angle) * speed * drag +
										0.42 * sinceSlap ** 2,
									width: size,
									height: piece % 3 === 1 ? size * 0.42 : size,
									borderRadius: piece % 3 === 0 ? size : 4,
									backgroundColor: [
										colors.blue,
										colors.pink,
										colors.mint,
										colors.violet,
										PAPER,
									][piece % 5],
									rotate: `${sinceSlap * (random(`w${piece}`) - 0.5) * 40}deg`,
								}}
							/>
						);
					})
				: null}

			{isColored ? (
				frame < CUTS.motion ? (
					<Subtitle
						frame={frame}
						layer={color}
						cues={CUES.color}
						color={PAPER}
						tagColor={colors.mint}
					/>
				) : (
					<Subtitle
						frame={frame}
						layer={motion}
						cues={CUES.motion}
						color={PAPER}
						tagColor={colors.violet}
					/>
				)
			) : (
				<Subtitle
					frame={frame}
					layer={typography}
					cues={CUES.type}
					color="#0b0b10"
					tagColor={colors.pink}
				/>
			)}
		</div>
	);
};

// How far the page is scrolled away. The typography pulls it back.
const getScroll = (frame: number) =>
	interpolate(frame, [57, 85], [0, 1310], {
		...clamp,
		easing: Easing.bezier(0.35, 0, 0.12, 1),
	}) *
	(1 -
		interpolate(frame, [92, 104], [0, 1], {
			...clamp,
			easing: Easing.bezier(0.5, 0, 0.35, 1.12),
		}));

// The first still text, the four layers, and the moment before the drop
export const Lesson: React.FC<{readonly frame: number}> = ({frame}) => {
	const {colors, still, scrolledPast, typography, color, motion, sound} =
		useContent();
	const scroll = getScroll(frame);
	const voice = VOICES.filter(
		({from}) => frame >= from && frame < CUES.type[4],
	).pop();
	const isMuted = frame < CUES.click + 1;
	const press = interpolate(
		frame,
		[CUES.click - 1, CUES.click + 1, CUES.click + 4, CUTS.drop],
		[0, 1, 0, -1.4],
		clamp,
	);

	return (
		<div
			style={{
				position: 'absolute',
				inset: 0,
				overflow: 'hidden',
				backgroundColor: INK,
			}}
		>
			{frame < VOICES[0].from ? (
				<>
					<div
						style={{
							position: 'absolute',
							inset: 0,
							translate: `0px ${-scroll}px`,
						}}
					>
						<PlainPage text={still.join(' ')} />
					</div>
					<div
						style={{
							...PLAIN,
							top: 1920 - scroll + 500,
							color: PAPER,
							whiteSpace: 'pre',
						}}
					>
						{scrolledPast.split(' ').map((word, index) => (
							<span
								key={index}
								style={{opacity: frame < CUES.scroll[index] ? 0 : 1}}
							>
								{word}{' '}
							</span>
						))}
					</div>
					<div
						style={{
							position: 'absolute',
							left: 770,
							top: 1500 - Math.min(scroll, 980),
							width: 130,
							height: 130,
							borderRadius: 65,
							backgroundColor: 'rgba(120, 122, 140, .5)',
							border: '6px solid rgba(255, 255, 255, .75)',
							opacity: interpolate(
								frame,
								[CUTS.scroll, CUTS.scroll + 3, 74, 80],
								[0, 1, 1, 0],
								clamp,
							),
							scale: interpolate(
								frame,
								[CUTS.scroll, CUTS.scroll + 3, 74, 80],
								[1.5, 1, 1, 1.5],
								clamp,
							),
						}}
					/>
				</>
			) : voice ? (
				<VoicePage voice={voice} />
			) : (
				<div
					style={{
						position: 'absolute',
						inset: 0,
						// Without sound, there is no life either
						filter:
							frame < CUTS.sound ? undefined : 'grayscale(1) brightness(.6)',
						scale: interpolate(
							frame,
							[CUTS.sound, CUTS.drop],
							[1, 1.07],
							clamp,
						),
						transformOrigin: `540px ${HORIZON}px`,
					}}
				>
					<Scene frame={Math.min(frame, CUTS.sound)} />
				</div>
			)}

			{frame < CUTS.sound ? null : (
				<>
					<div
						style={{
							position: 'absolute',
							left: 0,
							right: 0,
							top: HORIZON + 14,
							bottom: 0,
							backgroundColor: INK,
						}}
					/>
					<Subtitle
						frame={frame}
						layer={sound}
						cues={CUES.sound}
						color={PAPER}
						tagColor={colors.pink}
					/>
					<svg
						width={340}
						height={340}
						viewBox="-170 -170 340 340"
						style={{
							position: 'absolute',
							left: 540 - 170,
							top: 880 - 170,
							overflow: 'visible',
							scale:
								interpolate(frame, [CUES.sound[2] - 6, CUES.sound[2]], [0, 1], {
									...clamp,
									easing: Easing.bezier(0.3, 1.6, 0.5, 1),
								}) *
								(1 - press * 0.16),
						}}
					>
						<circle
							r={168}
							fill={isMuted ? PAPER : colors.pink}
							stroke={INK}
							strokeWidth={10}
						/>
						<g
							transform={isMuted ? 'translate(-14 0)' : 'translate(-22 0)'}
							fill="none"
							stroke={INK}
							strokeWidth={17}
							strokeLinecap="round"
							strokeLinejoin="round"
						>
							<path d="M-84 -30H-48L2 -74V74L-48 30H-84Z" fill={INK} />
							<path
								d={
									isMuted
										? 'M42 -34L110 34M110 -34L42 34'
										: 'M40 -36A52 52 0 0 1 40 36M72 -68A98 98 0 0 1 72 68'
								}
							/>
						</g>
					</svg>
				</>
			)}

			<Cursor
				frame={frame}
				label={typography.name}
				color={colors.pink}
				path={[
					[83, 1240, 1560],
					[91, 560, 1920 - getScroll(91) - 26],
					[97, 580, 1920 - getScroll(97) - 26],
					[104, 620, 1180],
					[110, 620, 985],
					...VOICES.map(
						({from, pointer}): PathPoint => [from + 1, pointer[0], pointer[1]],
					),
					[CUES.type[4] + 2, 660, 300],
					[166, 680, 286],
					[CUTS.color + 2, 1300, 200],
				]}
				clicks={[92, 110, ...VOICES.map(({from}) => from), CUES.type[4]]}
			/>
			<Cursor
				frame={frame}
				label={color.name}
				color={colors.mint}
				path={[
					[165, 1240, 760],
					[174, 820, 520],
					[186, 800, 560],
					[191, 640, 1000],
					[200, 660, 980],
					[205, 760, 440],
					[214, 780, 470],
					[222, 1260, 200],
				]}
				clicks={[175, 191, 205]}
			/>
			<Cursor
				frame={frame}
				label={motion.name}
				color={colors.violet}
				path={[
					[212, -330, 1590],
					[222, 150, 1220],
					[234, 90, 1260],
					[246, 400, 1020],
					[254, 590, 1030],
					[CUTS.sound - 1, 610, 1050],
				]}
				clicks={[223, 247]}
			/>
			<Cursor
				frame={frame}
				label={sound.name}
				color={colors.orange}
				path={[
					[282, 1240, 1500],
					[303, 610, 950],
					[312, 610, 950],
					[CUTS.drop, 640, 990],
				]}
				clicks={[CUES.click]}
			/>
		</div>
	);
};
