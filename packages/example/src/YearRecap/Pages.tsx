import React from 'react';
import {Easing, interpolate, random} from 'remotion';
import {useContent} from './content';
import {MONO, SANS, SERIF} from './fonts';
import {INK, NIGHT, PAPER} from './palette';
import {clamp, Cutout, KeyWord, Note, Page, Phrase} from './parts';
import {Piece, useScene} from './scene';
import type {SceneId} from './timing';
import {BEAT, MONTHS} from './timing';

const rand = (seed: string, from: number, to: number) =>
	from + random(seed) * (to - from);

// Three short strokes that say "ring!", "pop!" or "ta-da!"
const Bang: React.FC<{
	readonly left: number;
	readonly top: number;
	readonly rotate: number;
	readonly color: string;
	readonly size: number;
}> = ({left, top, rotate, color, size}) => (
	<svg
		viewBox="0 0 60 60"
		width={size}
		height={size}
		style={{
			position: 'absolute',
			left,
			top,
			rotate: `${rotate}deg`,
			overflow: 'visible',
		}}
	>
		<path
			d="M8 40L2 8M30 34L34 0M50 42L70 16"
			stroke={color}
			strokeWidth={8}
			strokeLinecap="round"
			fill="none"
		/>
	</svg>
);

const Months: React.FC = () => {
	const {n} = useScene();
	const {texts, oldYear, secondaryColor} = useContent();
	const tornAt = (month: number) => 3 + month * 4;
	const circle = interpolate(n, [51, 58], [1, 0], clamp);

	return (
		<Page background={PAPER} color={INK} dotted>
			<div style={{position: 'absolute', inset: 0, zIndex: 1}}>
				<Piece index={2}>
					<div
						style={{
							position: 'absolute',
							left: 108,
							top: 118,
							width: 324,
							height: 392,
							borderRadius: 10,
							backgroundColor: INK,
							boxShadow: `14px 16px 0 ${secondaryColor}`,
						}}
					/>
					{MONTHS.map((month, index) => {
						const sinceTorn = n - tornAt(index);
						const isLast = index === MONTHS.length - 1;
						const flight = isLast
							? 0
							: interpolate(sinceTorn, [0, 15], [0, 1], clamp);
						const side = index % 2 === 0 ? 1 : -1;
						const isCovered = n < tornAt(index - 1) - 1 && index > 0;

						return flight === 1 || isCovered ? null : (
							<div
								key={month.name}
								style={{
									position: 'absolute',
									left: 108,
									top: 102,
									width: 324,
									height: 392,
									borderRadius: 10,
									overflow: 'hidden',
									zIndex: 20 - index + (flight > 0 ? 20 : 0),
									backgroundColor: month.color,
									boxShadow:
										flight > 0
											? '0 18px 30px rgba(12, 14, 32, .28)'
											: 'inset 0 -5px 0 rgba(12, 14, 32, .16)',
									transformOrigin: '50% 0%',
									translate: `${side * flight * rand(`x${index}`, 90, 470)}px ${
										-760 * flight + 620 * flight ** 2.2 * random(`y${index}`)
									}px`,
									rotate: `${side * flight * rand(`r${index}`, 25, 120)}deg`,
									scale: 1 - flight * 0.18,
									transform: `perspective(700px) rotateX(${Math.min(1, flight * 5) * 38}deg)`,
								}}
							>
								<div
									style={{
										height: 88,
										paddingTop: 30,
										boxSizing: 'border-box',
										backgroundColor: INK,
										color: PAPER,
										textAlign: 'center',
										fontFamily: SANS,
										fontWeight: 850,
										fontStretch: '92%',
										fontSize: 44,
										lineHeight: 1,
										letterSpacing: '-0.02em',
									}}
								>
									{month.long}
								</div>
								<div
									style={{
										textAlign: 'center',
										fontFamily: SANS,
										fontWeight: 900,
										fontStretch: '78%',
										fontSize: 280,
										lineHeight: '262px',
										letterSpacing: '-0.05em',
									}}
								>
									{month.days}
								</div>
								<div
									style={{
										position: 'absolute',
										left: 20,
										right: 20,
										bottom: 15,
										display: 'flex',
										justifyContent: 'space-between',
										fontFamily: MONO,
										fontWeight: 600,
										fontSize: 13,
									}}
								>
									<span>
										folha {String(index + 1).padStart(2, '0')} de{' '}
										{MONTHS.length}
									</span>
									<span>{oldYear}</span>
								</div>
							</div>
						);
					})}
					{[176, 270, 364].map((left) => (
						<div
							key={left}
							style={{
								position: 'absolute',
								zIndex: 50,
								left: left - 7,
								top: 86,
								width: 14,
								height: 42,
								borderRadius: 7,
								backgroundColor: INK,
								border: `2.5px solid ${PAPER}`,
							}}
						/>
					))}
					<svg
						viewBox="0 144 540 960"
						style={{position: 'absolute', inset: 0, zIndex: 51}}
					>
						<path
							d="M352 356C250 318 120 372 132 474C146 578 372 596 418 498C450 410 330 344 214 366"
							fill="none"
							stroke={PAPER}
							strokeWidth={10}
							strokeLinecap="round"
							pathLength={1}
							strokeDasharray="1 1"
							strokeDashoffset={circle}
							opacity={circle === 1 ? 0 : 1}
						/>
					</svg>
				</Piece>
			</div>
			<Piece index={0}>
				<Phrase
					text={texts.months.before}
					words="before"
					left={34}
					baseline={692}
					size={132}
					align="left"
				/>
			</Piece>
			<Piece index={1}>
				<KeyWord
					text={texts.months.key}
					left={30}
					baseline={868}
					width={468}
					stretch={62}
					color={INK}
					style={null}
				/>
			</Piece>
		</Page>
	);
};

const PLANES = [
	{
		size: 200,
		delay: -16,
		tail: 4,
		points: [-120, 470, 150, 590, 250, 380, 690, 220],
	},
	{
		size: 150,
		delay: -8,
		tail: 0,
		points: [-120, 660, 110, 470, 260, 600, 690, 330],
	},
	{
		size: 230,
		delay: -3,
		tail: 6,
		points: [-160, 420, 160, 560, 330, 340, 720, 160],
	},
	{
		size: 640,
		delay: 3,
		tail: 5,
		points: [-380, 800, 60, 740, 250, 560, 830, 90],
	},
	{
		size: 170,
		delay: 9,
		tail: 1,
		points: [-130, 380, 140, 520, 300, 300, 700, 260],
	},
	{
		size: 290,
		delay: 15,
		tail: 2,
		points: [-180, 590, 130, 710, 300, 470, 740, 330],
	},
	{
		size: 160,
		delay: 20,
		tail: 9,
		points: [-130, 300, 160, 470, 320, 420, 700, 170],
	},
	{
		size: 420,
		delay: 25,
		tail: 7,
		points: [-260, 720, 60, 660, 260, 520, 790, 250],
	},
	{
		size: 200,
		delay: 31,
		tail: 11,
		points: [-150, 440, 130, 600, 280, 380, 710, 300],
	},
] as const;

const Flew: React.FC = () => {
	const {n} = useScene();
	const {texts, primaryColor, highlightColor, secondaryColor} = useContent();

	return (
		<Page background={primaryColor} color={PAPER} dotted={false}>
			{new Array(13).fill(true).map((_, index) => {
				const length = rand(`length${index}`, 60, 250);
				const speed = rand(`speed${index}`, 26, 54);

				return (
					<div
						key={index}
						style={{
							position: 'absolute',
							left:
								560 - ((rand(`left${index}`, 0, 900) + (n + 20) * speed) % 900),
							top: 215 + index * 41,
							width: length,
							height: 3.5,
							borderRadius: 2,
							backgroundColor: PAPER,
							opacity: 0.3,
						}}
					/>
				);
			})}
			<Piece index={0}>
				<Phrase
					text={texts.flew.before}
					words="before"
					left={34}
					baseline={168}
					size={116}
					align="left"
				/>
			</Piece>
			<Piece index={1}>
				<KeyWord
					text={texts.flew.key}
					left={30}
					baseline={862}
					width={468}
					stretch={62}
					color={highlightColor}
					style={{
						rotate: `${-4 + Math.sin(n / 5) * 1.4}deg`,
						transformOrigin: '0% 80%',
					}}
				/>
			</Piece>
			<Piece index={2}>
				{PLANES.map(({size, delay, tail, points}, index) => {
					const position = (t: number) =>
						[0, 1].map(
							(axis) =>
								(1 - t) ** 3 * points[axis] +
								3 * t * (1 - t) ** 2 * points[2 + axis] +
								3 * t ** 2 * (1 - t) * points[4 + axis] +
								t ** 3 * points[6 + axis],
						);
					const time = interpolate(n - delay, [0, 40], [0, 1], {
						...clamp,
						easing: Easing.bezier(0.3, 0.45, 0.6, 0.9),
					});
					const [x, y] = position(time);
					const [nextX, nextY] = position(time + 0.01);
					const angle = Math.atan2(nextY - y, nextX - x);
					const steps = Math.ceil(time * 36);

					return time === 0 ? null : (
						<React.Fragment key={delay}>
							<svg
								viewBox="0 0 540 960"
								style={{position: 'absolute', inset: 0, overflow: 'visible'}}
							>
								<polyline
									points={new Array(steps)
										.fill(true)
										.map((_, step) =>
											position(Math.max(0, time - 0.05) * (step / steps)).join(
												',',
											),
										)
										.join(' ')}
									fill="none"
									stroke={MONTHS[tail].color}
									strokeWidth={2 + size / 110}
									strokeLinecap="round"
									strokeDasharray={`1 ${7 + size / 38}`}
								/>
							</svg>
							{time === 1 ? null : (
								<Cutout
									name="plane"
									left={x - size * 0.6}
									top={y - size * 0.27}
									width={size}
									style={{
										rotate: `${(angle * 180) / Math.PI - 9}deg`,
										transformOrigin: '50% 38%',
										filter: `drop-shadow(${size / 40}px ${size / 26}px 0 rgba(12, 14, 32, .45))`,
										scale: index % 2 === 1 ? '1 0.86' : '1 1',
									}}
								/>
							)}
						</React.Fragment>
					);
				})}
			</Piece>
			<Note
				text={texts.flew.note}
				left={232}
				top={196}
				rotate={-4}
				delay={24}
				background={secondaryColor}
				color={INK}
			/>
		</Page>
	);
};

const Villain: React.FC = () => {
	const {n} = useScene();
	const {texts, secondaryColor, highlightColor} = useContent();
	const entrance = interpolate(n, [-3, 6], [0, 1], {
		...clamp,
		easing: Easing.bezier(0.2, 1.3, 0.4, 1),
	});
	const ringing = n > 5 && n < 34;
	const shake = ringing ? (n % 2 === 0 ? 1 : -1) : 0;

	return (
		<Page background={NIGHT} color={PAPER} dotted={false}>
			<div
				style={{
					position: 'absolute',
					left: -480,
					top: -110,
					width: 1500,
					height: 1500,
					borderRadius: 750,
					rotate: `${n * 0.7}deg`,
					background:
						'repeating-conic-gradient(#20245c 0deg 9deg, transparent 9deg 18deg)',
				}}
			/>
			<Piece index={0}>
				<Phrase
					text={texts.villain.before}
					words="before"
					left={34}
					baseline={168}
					size={132}
					align="left"
				/>
			</Piece>
			<Piece index={1}>
				<KeyWord
					text={texts.villain.key}
					left={30}
					baseline={400}
					width={468}
					stretch={76}
					color={secondaryColor}
					style={null}
				/>
			</Piece>
			<Piece index={2}>
				<Cutout
					name="clock"
					left={-62}
					top={344 + (1 - entrance) * 620}
					width={660}
					style={{
						translate: `${shake * 5}px ${ringing ? -Math.abs(Math.sin(n * 1.9)) * 9 : 0}px`,
						rotate: `${shake * 2.6}deg`,
						transformOrigin: '50% 80%',
						filter: `drop-shadow(11px 11px 0 ${secondaryColor})`,
					}}
				/>
				{ringing && n % 4 < 3 ? (
					<>
						<Bang
							left={22}
							top={392}
							rotate={-52}
							color={highlightColor}
							size={62}
						/>
						<Bang
							left={424}
							top={392}
							rotate={48}
							color={highlightColor}
							size={62}
						/>
					</>
				) : null}
			</Piece>
			<Note
				text={texts.villain.note}
				left={262}
				top={854}
				rotate={-5}
				delay={14}
				background={highlightColor}
				color={INK}
			/>
		</Page>
	);
};

const Hero: React.FC = () => {
	const {n} = useScene();
	const {texts, primaryColor, secondaryColor, highlightColor} = useContent();
	const entrance = interpolate(n, [-2, 13], [0, 1], {
		...clamp,
		easing: Easing.bezier(0.15, 1.12, 0.35, 1),
	});
	const burst = interpolate(n, [2, 12], [0, 1], {
		...clamp,
		easing: Easing.bezier(0.2, 1.5, 0.4, 1),
	});
	const spikes = (outer: number, inner: number, count: number) =>
		new Array(count * 2)
			.fill(true)
			.map((_, index) => {
				const angle = (Math.PI * index) / count;
				const radius = index % 2 === 0 ? outer : inner;
				return `${Math.sin(angle) * radius},${Math.cos(angle) * radius}`;
			})
			.join(' ');

	return (
		<Page background={highlightColor} color={INK} dotted={false}>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					opacity: 0.85,
					backgroundImage: `radial-gradient(${secondaryColor} 4.6px, transparent 5.4px)`,
					backgroundSize: '19px 19px',
					maskImage: 'linear-gradient(to top, black 0%, transparent 52%)',
				}}
			/>
			<svg viewBox="-270 -640 540 960" style={{position: 'absolute', inset: 0}}>
				<g transform={`scale(${burst}) rotate(${n * 0.8 - 12})`}>
					<polygon points={spikes(330, 226, 15)} fill={INK} />
					<polygon points={spikes(312, 210, 15)} fill={PAPER} />
				</g>
			</svg>
			<Piece index={0}>
				<Phrase
					text={texts.hero.before}
					words="before"
					left={34}
					baseline={168}
					size={132}
					align="left"
				/>
			</Piece>
			<Piece index={1}>
				<KeyWord
					text={texts.hero.key}
					left={30}
					baseline={400}
					width={468}
					stretch={76}
					color={primaryColor}
					style={null}
				/>
			</Piece>
			<Piece index={2}>
				<div
					style={{
						position: 'absolute',
						inset: 0,
						translate: `${(1 - entrance) * -520}px ${
							(1 - entrance) * 420 + Math.sin(n / 4.5) * 8
						}px`,
						rotate: `${-9 + (1 - entrance) * -20 + Math.sin(n / 6) * 1.6}deg`,
						transformOrigin: '60% 66%',
					}}
				>
					<svg
						viewBox="0 0 540 960"
						style={{position: 'absolute', inset: 0, overflow: 'visible'}}
					>
						{[0, 1, 2].map((line) => (
							<path
								key={line}
								d={`M${new Array(17)
									.fill(true)
									.map((_, step) => {
										const x =
											332 +
											line * 47 +
											Math.sin(step * 0.5 - n * 0.4 + line * 0.9) * 8;
										return `${x} ${494 - step * (line === 1 ? 3.4 : 2.6)}`;
									})
									.join('L')}`}
								fill="none"
								stroke={INK}
								strokeWidth={10}
								strokeLinecap="round"
								strokeLinejoin="round"
							/>
						))}
					</svg>
					<Cutout
						name="mug"
						left={-132}
						top={420}
						width={650}
						style={{filter: `drop-shadow(10px 11px 0 ${primaryColor})`}}
					/>
				</div>
			</Piece>
			<Note
				text={texts.hero.note}
				left={42}
				top={828}
				rotate={-4}
				delay={14}
				background={INK}
				color={PAPER}
			/>
		</Page>
	);
};

const CUT_Y = 506;

const Cut: React.FC = () => {
	const {n, duration} = useScene();
	const {texts, primaryColor, secondaryColor} = useContent();
	// The scissors travel from the right edge to the left one
	const x = interpolate(n, [2, 33], [640, -430], {
		...clamp,
		easing: Easing.bezier(0.35, 0.1, 0.65, 0.95),
	});
	const opening = interpolate(x, [-200, 560], [1, 0], clamp);
	const fall = interpolate(n, [duration - 7, duration + 7], [0, 1], {
		...clamp,
		easing: Easing.bezier(0.6, 0, 0.9, 0.7),
	});
	const chop = Math.sin(n * 1.15) * 0.5 + 0.5;

	const sheet = (
		<Page background={PAPER} color={INK} dotted>
			<Piece index={0}>
				<Phrase
					text={texts.cut.before}
					words="before"
					left={34}
					baseline={168}
					size={132}
					align="left"
				/>
			</Piece>
			<Piece index={1}>
				<KeyWord
					text={texts.cut.key}
					left={30}
					baseline={560}
					width={468}
					stretch={64}
					color={primaryColor}
					style={null}
				/>
			</Piece>
			<svg viewBox="0 0 540 960" style={{position: 'absolute', inset: 0}}>
				<path
					d={`M-10 ${CUT_Y}H550`}
					stroke={INK}
					strokeWidth={4}
					strokeDasharray="15 11"
				/>
			</svg>
			<Note
				text={texts.cut.note}
				left={360}
				top={640}
				rotate={5}
				delay={12}
				background={secondaryColor}
				color={INK}
			/>
		</Page>
	);

	return (
		<>
			{[-1, 1].map((half) => (
				<div
					key={half}
					style={{
						position: 'absolute',
						inset: 0,
						clipPath:
							half === -1
								? `inset(-40px -40px ${960 - CUT_Y}px -40px)`
								: `inset(${CUT_Y}px -40px -40px -40px)`,
						transformOrigin: `${Math.max(-60, x)}px ${CUT_Y}px`,
						rotate: `${half * (opening * 6 + fall * 14)}deg`,
						translate: `${half * -fall * 60}px ${half * fall * 700}px`,
						filter: `drop-shadow(0 ${opening * 12}px 14px rgba(12, 14, 32, ${opening * 0.45}))`,
					}}
				>
					{sheet}
				</div>
			))}
			<Piece index={2}>
				{(['a', 'b'] as const).map((blade) => (
					<Cutout
						key={blade}
						name={`scissor-${blade}`}
						left={x - 40}
						top={CUT_Y - 215}
						width={430}
						style={{
							rotate: `${(blade === 'a' ? 1 : -1) * (chop * 21 - 2)}deg`,
							transformOrigin: '50% 50%',
							filter: `drop-shadow(6px 9px 0 ${secondaryColor})`,
						}}
					/>
				))}
			</Piece>
		</>
	);
};

const Present: React.FC = () => {
	const {n} = useScene();
	const {texts, secondaryColor, primaryColor} = useContent();
	const hop = Math.abs(Math.sin((Math.max(0, n - 4) / BEAT) * Math.PI));
	const landing = n < 4 ? 0 : (1 - hop) ** 5;
	const entrance = interpolate(n, [-2, 4], [1, 0], {
		...clamp,
		easing: Easing.in(Easing.quad),
	});

	return (
		<Page background={secondaryColor} color={INK} dotted={false}>
			<div
				style={{
					position: 'absolute',
					left: -480,
					top: -120,
					width: 1500,
					height: 1500,
					borderRadius: 750,
					opacity: 0.2,
					rotate: `${n * 0.5}deg`,
					background: `repeating-conic-gradient(${PAPER} 0deg 6deg, transparent 6deg 15deg)`,
				}}
			/>
			<Piece index={0}>
				<Phrase
					text={texts.present.before}
					words="before"
					left={34}
					baseline={168}
					size={132}
					align="left"
				/>
			</Piece>
			<Piece index={1}>
				<KeyWord
					text={texts.present.key}
					left={30}
					baseline={318}
					width={468}
					stretch={62}
					color={PAPER}
					style={null}
				/>
			</Piece>
			{new Array(90).fill(true).map((_, index) => {
				const time = n - 5 - rand(`delay${index}`, 0, 4);
				const speedX = rand(`speedX${index}`, -21, 21);
				const speedY = rand(`speedY${index}`, -52, -22);
				const size = rand(`size${index}`, 11, 25);

				return time < 0 ? null : (
					<div
						key={index}
						style={{
							position: 'absolute',
							left: 270 + speedX * time * 1.1 * 0.985 ** time,
							top: 610 + speedY * time * 0.97 ** time + 0.62 * time ** 2,
							width: size,
							height: size * rand(`ratio${index}`, 0.4, 1.7),
							borderRadius: index % 3 === 0 ? size : 2,
							backgroundColor: MONTHS[index % 12].color,
							rotate: `${time * rand(`spin${index}`, -30, 30)}deg`,
							transform: `rotateX(${time * 24 + index * 40}deg)`,
						}}
					/>
				);
			})}
			<Piece index={2}>
				<div
					style={{
						position: 'absolute',
						left: 130,
						top: 836,
						width: 290,
						height: 34,
						borderRadius: '50%',
						backgroundColor: INK,
						opacity: 0.55 - hop * 0.3,
						scale: 1 - hop * 0.25,
					}}
				/>
				<Cutout
					name="gift"
					left={-26}
					top={330 - hop * 74 - entrance * 700}
					width={600}
					style={{
						transformOrigin: '50% 86%',
						scale: `${1 + landing * 0.12} ${1 - landing * 0.15}`,
						rotate: `${(Math.floor(Math.max(0, n - 4) / BEAT) % 2 === 0 ? 1 : -1) * hop * 5}deg`,
						filter: `drop-shadow(12px 12px 0 ${primaryColor})`,
					}}
				/>
			</Piece>
			<Note
				text={texts.present.note}
				left={352}
				top={420}
				rotate={9}
				delay={13}
				background={PAPER}
				color={INK}
			/>
		</Page>
	);
};

// How each portrait sits in its window: width, left, top
const PORTRAITS = [
	[150, 0, 6],
	[158, -4, 6],
	[104, 24, 6],
	[140, 6, 16],
	[104, 24, 8],
	[106, 22, 6],
	[116, 18, 6],
	[158, -4, 6],
	[158, -6, 10],
	[118, 16, 4],
	[112, 20, 6],
	[106, 22, 4],
] as const;

const WINDOW = {width: 148, height: 143, gap: 10, left: 34, top: 228};

const People: React.FC = () => {
	const {n} = useScene();
	const {texts, people, highlightColor, secondaryColor} = useContent();
	// At the end the camera dives into the last window
	const dive = interpolate(n, [94, 122], [0, 1], {
		...clamp,
		easing: Easing.bezier(0.6, 0, 0.2, 1),
	});
	const scale = 1 + dive * 2.7;
	const last = {
		x: WINDOW.left + 2 * (WINDOW.width + WINDOW.gap) + WINDOW.width / 2,
		y: WINDOW.top + 3 * (WINDOW.height + WINDOW.gap) + WINDOW.height / 2,
	};

	return (
		<Page background={PAPER} color={INK} dotted>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					backgroundColor: PAPER,
					transformOrigin: '0 0',
					transform: `translate(${last.x + (270 - last.x) * dive}px, ${
						last.y + (400 - last.y) * dive
					}px) scale(${scale}) translate(${-last.x}px, ${-last.y}px)`,
				}}
			>
				<div
					style={{
						position: 'absolute',
						inset: 0,
						opacity: 0.2,
						backgroundImage: `radial-gradient(${INK} 1.1px, transparent 1.6px)`,
						backgroundSize: '18px 18px',
						backgroundPosition: '3px 5px',
					}}
				/>
				<Piece index={0}>
					<Phrase
						text={texts.people.before}
						words="before"
						left={34}
						baseline={118}
						size={76}
						align="left"
					/>
				</Piece>
				<Piece index={1}>
					<KeyWord
						text={texts.people.key}
						left={218}
						baseline={196}
						width={280}
						stretch={76}
						color={secondaryColor}
						style={null}
					/>
				</Piece>
				<Piece index={2}>
					{MONTHS.map((month, index) => {
						const column = index % 3;
						const row = Math.floor(index / 3);
						const open = interpolate(
							n - 15 - index * 5 - (index === 11 ? 6 : 0),
							[0, 9],
							[0, 1],
							{...clamp, easing: Easing.bezier(0.3, 1.25, 0.5, 1)},
						);
						const [width, left, top] = PORTRAITS[index];

						return (
							<div
								key={month.name}
								style={{
									position: 'absolute',
									left: WINDOW.left + column * (WINDOW.width + WINDOW.gap),
									top: WINDOW.top + row * (WINDOW.height + WINDOW.gap),
									width: WINDOW.width,
									height: WINDOW.height,
									zIndex: open > 0 && open < 1 ? 2 : 1,
								}}
							>
								<div
									style={{
										position: 'absolute',
										inset: 0,
										overflow: 'hidden',
										borderRadius: 7,
										backgroundColor: month.color,
										boxShadow: 'inset 0 0 0 2.5px rgba(12, 14, 32, .85)',
									}}
								>
									<div
										style={{
											position: 'absolute',
											inset: 0,
											translate: `0px ${(1 - Math.min(1, open)) * 60}px`,
										}}
									>
										<Cutout
											name={`portrait-${String(index + 1).padStart(2, '0')}`}
											left={left}
											top={top}
											width={width}
											style={null}
										/>
									</div>
									<div
										style={{
											position: 'absolute',
											left: 7,
											bottom: 7,
											padding: '3px 8px 4px',
											borderRadius: 4,
											backgroundColor: index === 11 ? highlightColor : INK,
											color: index === 11 ? INK : PAPER,
											fontFamily: SANS,
											fontWeight: 760,
											fontStretch: '88%',
											fontSize: 15.5,
											lineHeight: 1,
											scale: interpolate(open, [0.5, 1], [0, 1], clamp),
											transformOrigin: '0% 100%',
										}}
									>
										{people[index]}
									</div>
								</div>
								<div
									style={{
										position: 'absolute',
										inset: 0,
										borderRadius: 7,
										boxSizing: 'border-box',
										border: `2.5px dashed ${INK}`,
										backgroundColor: open > 0.62 ? '#D8CDBA' : '#FBF6EC',
										transformOrigin: '0% 50%',
										transform: `perspective(620px) rotateY(${-open * 128}deg)`,
										opacity: interpolate(open, [0.9, 1], [1, 0], clamp),
									}}
								>
									{open > 0.62 ? null : (
										<>
											<div
												style={{
													position: 'absolute',
													left: 12,
													top: 8,
													fontFamily: SANS,
													fontWeight: 900,
													fontStretch: '72%',
													fontSize: 74,
													lineHeight: 1,
													letterSpacing: '-0.05em',
												}}
											>
												{index + 1}
											</div>
											<div
												style={{
													position: 'absolute',
													right: 11,
													bottom: 8,
													fontFamily: SERIF,
													fontSize: 31,
													lineHeight: 1,
												}}
											>
												{month.name}
											</div>
										</>
									)}
								</div>
							</div>
						);
					})}
				</Piece>
				<Phrase
					text={texts.people.after}
					words="after"
					left={34}
					baseline={888}
					size={50}
					align="left"
				/>
			</div>
		</Page>
	);
};

const Breathe: React.FC = () => {
	const {n, duration} = useScene();
	const {texts, primaryColor, highlightColor} = useContent();
	const breath = interpolate(n, [0, duration], [0, 1], {
		...clamp,
		easing: Easing.inOut(Easing.sin),
	});

	return (
		<Page
			background={`linear-gradient(${NIGHT} 35%, ${primaryColor} 118%)`}
			color={PAPER}
			dotted={false}
		>
			{new Array(46).fill(true).map((_, index) => (
				<div
					key={index}
					style={{
						position: 'absolute',
						left: rand(`starX${index}`, 6, 530),
						top: rand(`starY${index}`, 30, 700),
						width: index % 7 === 0 ? 5 : 3,
						height: index % 7 === 0 ? 5 : 3,
						borderRadius: 3,
						backgroundColor: PAPER,
						opacity: 0.45 + 0.45 * Math.sin(n / 7 + index * 2.1),
					}}
				/>
			))}
			<Piece index={2}>
				<Cutout
					name="moon"
					left={-38}
					top={92}
					width={616}
					style={{
						scale: 1 - breath * 0.07,
						rotate: `${breath * -5}deg`,
						filter: `drop-shadow(0 0 ${26 + breath * 22}px rgba(240, 232, 218, .38))`,
					}}
				/>
			</Piece>
			<svg viewBox="0 0 540 960" style={{position: 'absolute', inset: 0}}>
				{new Array(6).fill(true).map((_, line) => (
					<path
						key={line}
						d={`M-10 ${846 + line * 17}${new Array(29)
							.fill(true)
							.map((__, step) => {
								const x = step * 20;
								return `L${x} ${
									846 +
									line * 17 +
									Math.sin(x / (52 + line * 9) + n / (9 + line) + line * 1.9) *
										(6 + line)
								}`;
							})
							.join('')}`}
						fill="none"
						stroke={line === 0 ? highlightColor : PAPER}
						strokeWidth={line === 0 ? 3.4 : 2.2}
						opacity={line === 0 ? 1 : 0.55 - line * 0.05}
					/>
				))}
			</svg>
			<Piece index={0}>
				<Phrase
					text={texts.breathe.before}
					words="before"
					left={0}
					baseline={716}
					size={58}
					align="center"
				/>
			</Piece>
			<Piece index={1}>
				<div
					style={{
						position: 'absolute',
						left: 0,
						right: 0,
						top: 702,
						textAlign: 'center',
						fontFamily: SERIF,
						fontSize: 158,
						lineHeight: 1,
						whiteSpace: 'nowrap',
						letterSpacing: `${-0.045 + breath * 0.03}em`,
						textShadow: '0 4px 26px rgba(12, 14, 32, .9)',
						opacity: interpolate(n, [11, 20], [0, 1], clamp),
						translate: `0px ${interpolate(n, [11, 24], [26, 0], {
							...clamp,
							easing: Easing.out(Easing.cubic),
						})}px`,
					}}
				>
					{texts.breathe.key}
				</div>
			</Piece>
		</Page>
	);
};

// A page that swings up around the spiral
export const getTurnStyle = (turn: number): React.CSSProperties => ({
	transformOrigin: '50% 0%',
	transform: `perspective(3600px) rotateX(${turn * 98}deg)`,
	visibility: turn >= 1 ? 'hidden' : 'visible',
});

const Countdown: React.FC = () => {
	const {n} = useScene();
	const {primaryColor, secondaryColor, highlightColor} = useContent();
	const pressure = interpolate(n, [44, 60], [0, 1], clamp);
	const shake = pressure * (Math.floor(n) % 2 === 0 ? 1 : -1);

	return (
		<>
			<Page background={NIGHT} color={PAPER} dotted={false}>
				<div
					style={{
						position: 'absolute',
						left: -480,
						top: -270,
						width: 1500,
						height: 1500,
						borderRadius: 750,
						scale: 1.6 - pressure * 0.5,
						background: `repeating-conic-gradient(from ${n * 3}deg, ${secondaryColor} 0deg 5deg, transparent 5deg 15deg)`,
						maskImage: `radial-gradient(circle, transparent ${
							46 - pressure * 26
						}%, black ${50 - pressure * 22}%)`,
					}}
				/>
				<Cutout
					name="bottle"
					left={121 - pressure * 26}
					top={86 - pressure * 76}
					width={298 + pressure * 52}
					style={{
						rotate: `${shake * 5}deg`,
						translate: `${shake * 7}px ${shake * -4}px`,
						transformOrigin: '50% 90%',
						filter: `drop-shadow(10px 10px 0 ${highlightColor})`,
					}}
				/>
			</Page>
			{[
				{
					digit: 1,
					background: primaryColor,
					color: PAPER,
					disc: highlightColor,
				},
				{digit: 2, background: highlightColor, color: INK, disc: PAPER},
				{
					digit: 3,
					background: secondaryColor,
					color: PAPER,
					disc: INK,
				},
			].map(({digit, background, color, disc}) => {
				const start = (3 - digit) * BEAT;
				const time = n - start;
				const pop = interpolate(time, [-1, 6], [0, 1], {
					...clamp,
					easing: Easing.bezier(0.2, 1.4, 0.4, 1),
				});

				return time > BEAT + 4 || time < -4 ? null : (
					<div
						key={digit}
						style={{
							position: 'absolute',
							inset: 0,
							...getTurnStyle(
								interpolate(time, [BEAT - 3, BEAT + 3], [0, 1], {
									...clamp,
									easing: Easing.in(Easing.quad),
								}),
							),
						}}
					>
						<Page background={background} color={color} dotted={false}>
							<div
								style={{
									position: 'absolute',
									left: 270 - 262,
									top: 480 - 262,
									width: 524,
									height: 524,
									borderRadius: 262,
									background: `conic-gradient(${disc} ${interpolate(
										time,
										[0, BEAT],
										[0, 360],
										clamp,
									)}deg, transparent 0deg)`,
								}}
							/>
							<Piece index={0}>
								<div
									style={{
										position: 'absolute',
										left: 0,
										width: 540,
										top: 480 - 470,
										textAlign: 'center',
										fontFamily: SANS,
										fontWeight: 900,
										fontStretch: '100%',
										fontSize: 840,
										lineHeight: '940px',
										scale: `${0.72 + pop * 0.28} ${0.2 + pop * 0.8}`,
										translate: '-10px 0px',
									}}
								>
									{digit}
								</div>
							</Piece>
						</Page>
					</div>
				);
			})}
		</>
	);
};

const FIREWORKS = [
	{x: 118, y: 250, radius: 170, delay: 1},
	{x: 428, y: 170, radius: 150, delay: 7},
	{x: 300, y: 560, radius: 230, delay: 12},
	{x: 90, y: 700, radius: 160, delay: 22},
	{x: 440, y: 420, radius: 190, delay: 31},
	{x: 200, y: 160, radius: 180, delay: 42},
	{x: 420, y: 720, radius: 170, delay: 50},
	{x: 110, y: 420, radius: 200, delay: 60},
	{x: 380, y: 240, radius: 200, delay: 69},
] as const;

const NewYear: React.FC = () => {
	const {n} = useScene();
	const {texts, oldYear, highlightColor, secondaryColor} = useContent();
	const digits = texts.newYear.key.split('');
	const roll = interpolate(n, [41, 50], [0, 1], {
		...clamp,
		easing: Easing.bezier(0.3, 1.4, 0.4, 1),
	});
	const pop = interpolate(n, [0, 9], [0, 1], {
		...clamp,
		easing: Easing.bezier(0.1, 0.9, 0.3, 1),
	});

	const fireworks = (layer: 0 | 1) => (
		<svg viewBox="0 0 540 960" style={{position: 'absolute', inset: 0}}>
			{FIREWORKS.map(({x, y, radius, delay}, index) => {
				const time = interpolate(n - delay, [0, 24], [0, 1], clamp);
				const outer = radius * (1 - (1 - time) ** 3);
				const inner = radius * interpolate(time, [0.15, 1], [0, 0.95], clamp);
				const color = MONTHS[(index * 5 + 4) % 12].color;

				return time === 0 || time === 1 || index % 2 !== layer ? null : (
					<g key={delay} transform={`translate(${x} ${y})`}>
						{new Array(18).fill(true).map((_, ray) => {
							const angle = (ray / 18) * Math.PI * 2 + index;
							const reach = ray % 2 === 0 ? 1 : 0.68;
							const drop = time ** 2 * 34;

							return (
								<React.Fragment key={ray}>
									<path
										d={`M${Math.cos(angle) * inner * reach} ${
											Math.sin(angle) * inner * reach + drop * 0.6
										}L${Math.cos(angle) * outer * reach} ${
											Math.sin(angle) * outer * reach + drop
										}`}
										stroke={ray % 2 === 0 ? color : PAPER}
										strokeWidth={9 * (1 - time * 0.75)}
										strokeLinecap="round"
									/>
									<circle
										cx={Math.cos(angle) * outer * reach}
										cy={Math.sin(angle) * outer * reach + drop}
										r={9 * (1 - time)}
										fill={color}
									/>
								</React.Fragment>
							);
						})}
					</g>
				);
			})}
		</svg>
	);

	return (
		<Page background={NIGHT} color={PAPER} dotted={false}>
			{fireworks(0)}
			<Piece index={0}>
				<Phrase
					text={texts.newYear.before}
					words="before"
					left={34}
					baseline={166}
					size={132}
					align="left"
				/>
			</Piece>
			<Piece index={1}>
				{digits.map((digit, index) => {
					const entrance = interpolate(n - 9 - index * 3, [0, 9], [0, 1], {
						...clamp,
						easing: Easing.bezier(0.2, 1.4, 0.4, 1),
					});
					const changes = oldYear[index] !== digit;

					return (
						<div
							key={index}
							style={{
								position: 'absolute',
								left: 26 + (index % 2) * 236,
								top: 196 + Math.floor(index / 2) * 322,
								width: 240,
								height: 326,
								overflow: 'hidden',
								fontFamily: SANS,
								fontWeight: 900,
								fontStretch: '88%',
								fontSize: 446,
								lineHeight: '326px',
								textAlign: 'center',
								color: index < 2 ? PAPER : highlightColor,
								translate: `0px ${(1 - entrance) * 60}px`,
								scale: `1 ${entrance}`,
								transformOrigin: '50% 100%',
							}}
						>
							{changes ? (
								<div style={{translate: `0px ${(roll - 1) * 326}px`}}>
									<div style={{color: secondaryColor}}>{digit}</div>
									<div>{oldYear[index]}</div>
								</div>
							) : (
								digit
							)}
						</div>
					);
				})}
			</Piece>
			{fireworks(1)}
			{new Array(70).fill(true).map((_, index) => {
				const time = n - rand(`start${index}`, 0, 26);
				const angle = rand(`angle${index}`, -1.95, -0.85);
				const speed = rand(`speed${index}`, 20, 47);

				return time < 0 ? null : (
					<div
						key={index}
						style={{
							position: 'absolute',
							left: 322 + Math.cos(angle) * speed * time * 0.96 ** time,
							top:
								452 +
								Math.sin(angle) * speed * time * 0.95 ** time +
								0.55 * time ** 2,
							width: rand(`size${index}`, 6, 15),
							height: rand(`size${index}`, 6, 15),
							borderRadius: 9,
							backgroundColor:
								index % 3 === 0 ? MONTHS[index % 12].color : PAPER,
						}}
					/>
				);
			})}
			<Piece index={2}>
				<Cutout
					name="bottle"
					left={158}
					top={424}
					width={206}
					style={{
						rotate: `${3 + pop * 7 + Math.sin(n / 3) * 1.5}deg`,
						transformOrigin: '50% 95%',
						translate: `0px ${(1 - pop) * 90}px`,
						filter: `drop-shadow(9px 9px 0 ${secondaryColor})`,
					}}
				/>
			</Piece>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					backgroundColor: PAPER,
					opacity: interpolate(n, [0, 4], [0.9, 0], clamp),
				}}
			/>
		</Page>
	);
};

const GUESTS = [
	{portrait: '02', width: 188, left: -20, top: 726, hat: [90, 8, -14]},
	{portrait: '07', width: 128, left: 108, top: 716, hat: [66, 0, -4]},
	{portrait: '12', width: 134, left: 212, top: 690, hat: [66, 2, 4]},
	{portrait: '11', width: 140, left: 316, top: 716, hat: [66, 2, 6]},
	{portrait: '01', width: 178, left: 396, top: 728, hat: [104, 8, 14]},
] as const;

const Outro: React.FC = () => {
	const {n} = useScene();
	const {texts, comment, primaryColor, secondaryColor, highlightColor} =
		useContent();
	const typed = comment.slice(
		0,
		Math.floor(interpolate(n, [34, 82], [0, comment.length], clamp)),
	);

	return (
		<Page background={primaryColor} color={PAPER} dotted={false}>
			<div
				style={{
					position: 'absolute',
					left: -230,
					top: 560,
					width: 1000,
					height: 1000,
					borderRadius: 500,
					backgroundColor: highlightColor,
					scale: interpolate(n, [-2, 12], [0.4, 1], {
						...clamp,
						easing: Easing.bezier(0.2, 1.2, 0.4, 1),
					}),
				}}
			/>
			<Piece index={0}>
				<Phrase
					text={texts.outro.before}
					words="before"
					left={34}
					baseline={146}
					size={96}
					align="left"
				/>
			</Piece>
			<Piece index={1}>
				<KeyWord
					text={texts.outro.key}
					left={30}
					baseline={288}
					width={468}
					stretch={62}
					color={highlightColor}
					style={null}
				/>
			</Piece>
			<Phrase
				text={texts.outro.after}
				words="after"
				left={34}
				baseline={402}
				size={84}
				align="left"
			/>
			<Piece index={2}>
				<div
					style={{
						position: 'absolute',
						left: 30,
						top: 452,
						width: 468,
						height: 92,
						boxSizing: 'border-box',
						borderRadius: 46,
						backgroundColor: PAPER,
						color: INK,
						boxShadow: `8px 9px 0 ${INK}`,
						fontFamily: SANS,
						fontWeight: 720,
						fontStretch: '84%',
						fontSize: 28,
						lineHeight: '92px',
						paddingLeft: 90,
						whiteSpace: 'nowrap',
						scale: interpolate(n, [22, 30], [0, 1], {
							...clamp,
							easing: Easing.bezier(0.2, 1.4, 0.4, 1),
						}),
					}}
				>
					<div
						style={{
							position: 'absolute',
							left: 16,
							top: 16,
							width: 60,
							height: 60,
							borderRadius: 30,
							backgroundColor: secondaryColor,
							fontSize: 38,
							lineHeight: '56px',
							textAlign: 'center',
						}}
					>
						@
					</div>
					{typed}
					<span
						style={{
							display: 'inline-block',
							width: 3.5,
							height: 34,
							marginLeft: 3,
							translate: '0px 7px',
							backgroundColor: secondaryColor,
							opacity: n % 16 < 10 ? 1 : 0,
						}}
					/>
				</div>
			</Piece>
			{GUESTS.map(({portrait, width, left, top, hat}, index) => {
				const rise = interpolate(n - 4 - index * 3, [0, 12], [0, 1], {
					...clamp,
					easing: Easing.bezier(0.2, 1.3, 0.4, 1),
				});
				const [hatLeft, hatTop, hatRotate] = hat;
				const bounce = Math.abs(
					Math.sin(((n + index * BEAT) / (BEAT * 2)) * Math.PI),
				);

				return (
					<div
						key={portrait}
						style={{
							position: 'absolute',
							left,
							top: top + (1 - rise) * 330 - bounce * 16,
							rotate: `${(index % 2 === 0 ? 1 : -1) * bounce * 3}deg`,
							transformOrigin: `${width / 2}px 200px`,
						}}
					>
						<Cutout
							name={`portrait-${portrait}`}
							left={0}
							top={0}
							width={width}
							style={null}
						/>
						<svg
							viewBox="0 0 60 80"
							width={62}
							height={82}
							style={{
								position: 'absolute',
								left: hatLeft - 31,
								top: hatTop - 62,
								rotate: `${hatRotate}deg`,
								transformOrigin: '50% 90%',
								overflow: 'visible',
							}}
						>
							<path
								d="M30 6L56 74C42 81 18 81 4 74Z"
								fill={MONTHS[(index * 5 + 1) % 12].color}
								stroke={INK}
								strokeWidth={3}
								strokeLinejoin="round"
							/>
							<path
								d="M20.5 31L41 42L45 51L16 41ZM11 56L49 64L52 72L8 66Z"
								fill={PAPER}
							/>
							<circle
								cx={30}
								cy={5}
								r={8}
								fill={PAPER}
								stroke={INK}
								strokeWidth={3}
							/>
						</svg>
					</div>
				);
			})}
		</Page>
	);
};

export const PAGES: Record<SceneId, React.FC> = {
	months: Months,
	flew: Flew,
	villain: Villain,
	hero: Hero,
	cut: Cut,
	present: Present,
	people: People,
	breathe: Breathe,
	countdown: Countdown,
	newYear: NewYear,
	outro: Outro,
};
