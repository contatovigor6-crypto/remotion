import React from 'react';
import {Easing, Img, interpolate, random, staticFile} from 'remotion';
import {MONO, SERIF} from '../YearRecap/fonts';
import {INK, PAPER} from '../YearRecap/palette';
import {clamp} from '../YearRecap/parts';
import {useContent} from './content';
import {DISPLAY} from './fonts';
import {CAP_HEIGHT, fitLetters, Letters} from './Letters';
import {AD_DURATION, BEAT} from './timing';

const Print: React.FC<{
	readonly name: string;
	readonly left: number;
	readonly top: number;
	readonly width: number;
	readonly style: React.CSSProperties | null;
}> = ({name, left, top, width, style}) => (
	<Img
		src={staticFile(`${name}.webp`)}
		style={{
			position: 'absolute',
			left,
			top,
			width,
			height: 'auto',
			maxWidth: 'none',
			...style,
		}}
	/>
);

// The second half of the slogan is stuck on top of the picture
const Tag: React.FC<{
	readonly text: string;
	readonly n: number;
	readonly delay: number;
	readonly left: number;
	readonly top: number;
	readonly rotate: number;
	readonly background: string;
	readonly color: string;
}> = ({text, n, delay, left, top, rotate, background, color}) => {
	const progress = interpolate(n - delay, [-1, 5], [0, 1], {
		...clamp,
		easing: Easing.bezier(0.25, 1.7, 0.45, 1),
	});

	return progress === 0 ? null : (
		<div
			style={{
				position: 'absolute',
				left,
				top,
				padding: '0 44px 26px 38px',
				borderRadius: 30,
				backgroundColor: background,
				color,
				fontFamily: SERIF,
				fontSize: 200,
				lineHeight: 1.06,
				letterSpacing: '-0.035em',
				whiteSpace: 'nowrap',
				boxShadow: '12px 16px 0 rgba(12, 14, 32, .3)',
				scale: 0.5 + progress * 0.5,
				rotate: `${rotate + (1 - progress) * 18}deg`,
			}}
		>
			{text}
		</div>
	);
};

type AdProps = {
	// Frames since the ad is on
	readonly n: number;
	readonly slogan: {readonly key: string; readonly rest: string};
};

const Barber: React.FC<AdProps> = ({n, slogan}) => {
	const {colors} = useContent();
	const strike = n - BEAT;
	const flash = strike >= 0 ? Math.exp(-strike / 2.2) : 0;
	const enter = 1 - Math.exp(-(n + 1) / 2.4);
	const snip = Math.abs(Math.cos((n / 8) * Math.PI)) * 17;

	return (
		<div
			style={{
				position: 'absolute',
				inset: 0,
				backgroundColor: colors.blue,
			}}
		>
			{[0, 1].map((side) => (
				<div
					key={side}
					style={{
						position: 'absolute',
						left: side === 0 ? 0 : 1080 - 92,
						top: 0,
						width: 92,
						height: 1920,
						backgroundImage: `repeating-linear-gradient(${side === 0 ? -38 : 38}deg, ${PAPER} 0 62px, ${colors.orange} 62px 124px, ${PAPER} 124px 186px, ${INK} 186px 248px)`,
						backgroundSize: '100% 315px',
						backgroundPosition: `0 ${-n * 9}px`,
					}}
				/>
			))}
			{flash > 0.02
				? [0, 1].map((side) => (
						<svg
							key={side}
							width={360}
							height={820}
							viewBox="0 0 360 820"
							style={{
								position: 'absolute',
								left: side === 0 ? 70 : 660,
								top: 120,
								overflow: 'visible',
								scale: side === 0 ? '1 1' : '-1 1',
							}}
						>
							<path
								d="M210 0L20 420H150L70 820L340 330H200L330 0Z"
								fill={PAPER}
								stroke={INK}
								strokeWidth={12}
								strokeLinejoin="round"
							/>
						</svg>
					))
				: null}
			<Letters
				text={slogan.key.toUpperCase()}
				left={110}
				width={860}
				ground={
					300 + fitLetters(slogan.key.toUpperCase(), 860).fontSize * CAP_HEIGHT
				}
				color={colors.yellow}
				legs={0}
				crouch={0}
				energy={0}
				beat={0}
				getPose={(index) => ({
					x: 0,
					y: strike >= 0 ? Math.sin(index * 3 + n * 2.2) * 22 * flash : 0,
					opacity: 1,
					scaleY: 1 + 0.45 * Math.exp(-n / 1.8),
				})}
			/>
			<Print
				name="scroll-stopper/zeus"
				left={110 + Math.sin(n * 2.6) * 12 * flash}
				top={620 + (1 - enter) * 500}
				width={860}
				style={{
					rotate: `${interpolate(n, [0, AD_DURATION], [-2.5, 2])}deg`,
					transformOrigin: '50% 100%',
					filter: `drop-shadow(0 0 0 ${INK}) brightness(${1 + flash * 0.25})`,
				}}
			/>
			{['a', 'b'].map((half) => (
				<Print
					key={half}
					name={`year-recap/scissor-${half}`}
					left={545}
					top={1130}
					width={640}
					style={{
						translate: `${(1 - enter) * 500}px 0px`,
						rotate: `${-62 + (half === 'a' ? snip : -snip)}deg`,
					}}
				/>
			))}
			<Tag
				text={slogan.rest}
				n={n}
				delay={6}
				left={420}
				top={560}
				rotate={-5}
				background={colors.orange}
				color={PAPER}
			/>
		</div>
	);
};

const HAIR = [0, 1, 2, 3, 4, 5, 6, 7];

const Salon: React.FC<AdProps> = ({n, slogan}) => {
	const {colors} = useContent();
	const grow = interpolate(n, [-4, 12], [0, 1], {
		...clamp,
		easing: Easing.bezier(0.2, 0.7, 0.2, 1),
	});
	const plum = '#4b1054';
	const strands = HAIR.map((strand) => {
		// Every strand leaves the head at its own height and waves up and down
		const wave = (at: number) =>
			Math.sin(n / 5.5 - at * 2.1 + strand * 0.3) * 40 * at;

		return `M${300 + strand * 34} ${1010 - strand * 12}C${380 + strand * 40} ${720 + strand * 20} ${520 + strand * 30} ${700 + strand * 62 + wave(0.6)} ${690 + strand * 18} ${790 + strand * 60 + wave(1.1)}S${960} ${900 + strand * 62 + wave(1.7)} 1240 ${700 + strand * 66 + wave(2.3)}`;
	});

	return (
		<div style={{position: 'absolute', inset: 0, backgroundColor: colors.pink}}>
			<Letters
				text={slogan.key.toUpperCase()}
				left={60}
				width={960}
				ground={
					250 + fitLetters(slogan.key.toUpperCase(), 960).fontSize * CAP_HEIGHT
				}
				color={plum}
				legs={0}
				crouch={0}
				energy={0}
				beat={0}
				getPose={(index) => ({
					x: 0,
					y: Math.sin(n / 5 - index * 0.8) * 16,
					opacity: 1,
					scaleY: 1 + 0.35 * Math.exp(-n / 1.8),
				})}
			/>
			<svg
				width={1080}
				height={1920}
				style={{position: 'absolute', left: 0, top: 0}}
				fill="none"
				strokeLinecap="round"
			>
				{HAIR.map((strand) => (
					<path
						key={strand}
						d={strands[strand]}
						stroke={
							[colors.orange, plum, colors.yellow, plum, colors.blue][
								strand % 5
							]
						}
						strokeWidth={76}
						pathLength={1}
						strokeDasharray={`${grow} 2`}
					/>
				))}
				<path id="wave" d={strands[3]} />
				<text
					fontFamily={DISPLAY}
					fontSize={46}
					fill={PAPER}
					dy={16}
					letterSpacing={2}
					opacity={grow > 0.95 ? 1 : 0}
				>
					<textPath href="#wave" startOffset={60 + n * 5}>
						{`${slogan.key} ${slogan.rest} `.toUpperCase().repeat(4)}
					</textPath>
				</text>
			</svg>
			<Print
				name="scroll-stopper/goddess"
				left={-20}
				top={800}
				width={860}
				style={{
					rotate: `${-9 + Math.sin(n / 7) * 3}deg`,
					transformOrigin: '45% 100%',
					translate: `0px ${400 * Math.exp(-(n + 1) / 2.2)}px`,
				}}
			/>
			<Tag
				text={slogan.rest}
				n={n}
				delay={6}
				left={300}
				top={1330}
				rotate={5}
				background={plum}
				color={colors.pink}
			/>
		</div>
	);
};

const Gym: React.FC<AdProps> = ({n, slogan}) => {
	const {colors} = useContent();
	const word = slogan.key.toUpperCase();
	const height = fitLetters(word, 820).fontSize * CAP_HEIGHT;
	const ground = 1590;
	const legs = 150;
	// The bar lands on the word, which goes down and lifts it on the second beat
	const land = 5;
	const squat = interpolate(
		n,
		[land, land + 3, BEAT - 4, BEAT + 3, BEAT + 6],
		[0, 1, 0.95, 0, 0.08],
		{...clamp, easing: Easing.bezier(0.3, 0, 0.3, 1)},
	);
	const shake =
		n > land + 2 && n < BEAT
			? Math.sin(n * 2.9) * 3
			: 2.5 * Math.exp(-Math.max(0, n - BEAT - 4) / 3);
	const top = ground - legs * (1 - 0.42 * squat) - height;
	const barY =
		n < land
			? interpolate(n, [-2, land], [-300, top], clamp)
			: top - 60 * Math.max(0, Math.sin(((n - BEAT - 2) / 9) * Math.PI));

	return (
		<div
			style={{position: 'absolute', inset: 0, backgroundColor: colors.yellow}}
		>
			{new Array(7).fill(true).map((_, row) => (
				<div
					key={row}
					style={{
						position: 'absolute',
						left: 0,
						right: 0,
						top: 190 + row * 190,
						height: 96,
						backgroundColor: '#ffb300',
						translate: `${(row % 2 === 0 ? 1 : -1) * (n * 6 - 100)}px 0px`,
						scale: '1.4 1',
					}}
				/>
			))}
			<Print
				name="scroll-stopper/cuirass"
				left={215}
				top={236}
				width={650}
				style={{
					scale: 1 + 0.12 * Math.exp(-n / 2) + 0.03 * (1 - squat),
					rotate: `${Math.sin(n / 6) * 2}deg`,
				}}
			/>
			<Letters
				text={word}
				left={130}
				width={820}
				ground={ground}
				color={INK}
				legs={legs}
				crouch={squat}
				energy={0}
				beat={0}
				getPose={(index) => ({
					x: Math.sin(n * 2.7 + index * 2) * (squat > 0.6 ? 4 : 0),
					y: 0,
					opacity: 1,
					scaleY: 1,
				})}
			/>
			<Print
				name="scroll-stopper/barbell"
				left={540 - 590}
				top={barY - 196}
				width={1180}
				// The bar is not level in the picture
				style={{rotate: `${shake - 3.2}deg`}}
			/>
			<Tag
				text={slogan.rest}
				n={n}
				delay={BEAT}
				left={190}
				top={640}
				rotate={-7}
				background={INK}
				color={colors.yellow}
			/>
		</div>
	);
};

const PetShop: React.FC<AdProps> = ({n, slogan}) => {
	const {colors} = useContent();
	const crown = interpolate(n, [5, BEAT], [0, 1], {
		...clamp,
		easing: Easing.in(Easing.quad),
	});
	const sinceCrown = Math.max(0, n - BEAT);
	const nod = n < BEAT ? 0 : Math.exp(-sinceCrown / 3) * 26;
	const catTop = 545 + nod + 500 * Math.exp(-(n + 1) / 2.2);

	return (
		<div
			style={{position: 'absolute', inset: 0, backgroundColor: colors.violet}}
		>
			<Letters
				text={slogan.key.toUpperCase()}
				left={60}
				width={960}
				ground={
					270 + fitLetters(slogan.key.toUpperCase(), 960).fontSize * CAP_HEIGHT
				}
				color={PAPER}
				legs={0}
				crouch={0}
				energy={0}
				beat={0}
				getPose={(index) => ({
					x: 0,
					// The letters float in the water
					y: Math.sin(n / 4.5 + index * 1.4) * 20,
					opacity: 1,
					scaleY: 1 + 0.4 * Math.exp(-n / 1.8),
				})}
			/>
			<Print
				name="scroll-stopper/cat"
				left={210}
				top={catTop}
				width={730}
				style={null}
			/>
			<svg
				width={260}
				height={190}
				viewBox="0 0 260 190"
				style={{
					position: 'absolute',
					left: 575,
					top: catTop - 46 - (1 - crown) * 900,
					rotate: `${6 + (1 - crown) * -70 + Math.sin(sinceCrown) * nod * 0.35}deg`,
					transformOrigin: '50% 100%',
					overflow: 'visible',
				}}
			>
				<path
					d="M22 176L6 44L78 104L130 14L182 104L254 44L238 176Z"
					fill={colors.yellow}
					stroke={INK}
					strokeWidth={11}
					strokeLinejoin="round"
				/>
				<path d="M20 150H240" stroke={INK} strokeWidth={9} />
				{[
					[6, 38, colors.pink],
					[130, 8, colors.orange],
					[254, 38, colors.pink],
				].map(([x, y, fill]) => (
					<circle
						key={x}
						cx={x}
						cy={y}
						r={18}
						fill={String(fill)}
						stroke={INK}
						strokeWidth={10}
					/>
				))}
			</svg>
			{new Array(22).fill(true).map((_, bubble) => {
				const size = 44 + random(`size${bubble}`) ** 2 * 170;
				const y =
					1900 -
					((random(`y${bubble}`) * 1700 + n * (9 + random(`v${bubble}`) * 12)) %
						1800);

				return (
					<div
						key={bubble}
						style={{
							position: 'absolute',
							left:
								random(`x${bubble}`) * 1080 -
								size / 2 +
								Math.sin(n / 5 + bubble) * 14,
							top: y,
							width: size,
							height: size,
							borderRadius: size,
							border: `${4 + size / 34}px solid rgba(255, 255, 255, .85)`,
							background:
								'radial-gradient(circle at 32% 28%, rgba(255, 255, 255, .95) 0 9%, rgba(255, 255, 255, .16) 10%, rgba(255, 255, 255, .04) 60%, rgba(255, 255, 255, .32) 100%)',
						}}
					/>
				);
			})}
			<svg
				width={1080}
				height={620}
				style={{
					position: 'absolute',
					left: 0,
					top: 1300 + 320 * Math.exp(-(n + 1) / 3),
				}}
			>
				{new Array(24).fill(true).map((_, puff) => {
					const x = ((puff * 173) % 1180) - 40;
					const radius = 92 + random(`puff${puff}`) * 62;

					return (
						<circle
							key={puff}
							cx={x}
							cy={
								330 +
								Math.floor(puff / 8) * 90 -
								Math.sin((x / 1080) * Math.PI) * -46 +
								Math.sin(n / 6 + puff) * 9
							}
							r={radius}
							fill={PAPER}
							stroke={INK}
							strokeWidth={puff < 8 ? 9 : 0}
						/>
					);
				})}
			</svg>
			<Tag
				text={slogan.rest}
				n={n}
				delay={6}
				left={120}
				top={1290}
				rotate={-4}
				background={colors.yellow}
				color={INK}
			/>
		</div>
	);
};

export const Optician: React.FC<
	AdProps & {
		// Leaves the glasses out
		readonly isNaked: boolean;
	}
> = ({n, slogan, isNaked}) => {
	const {colors} = useContent();
	const fall = interpolate(n, [4, BEAT], [0, 1], {
		...clamp,
		easing: Easing.in(Easing.cubic),
	});
	const since = Math.max(0, n - BEAT);
	const isSharp = n >= BEAT;
	const bounce = isSharp ? -Math.exp(-since / 2.4) * 34 : 0;
	const word = slogan.key.toUpperCase();
	const size = fitLetters(word, 900).fontSize;

	return (
		<div
			style={{
				position: 'absolute',
				inset: 0,
				overflow: 'hidden',
				backgroundColor: colors.mint,
			}}
		>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					filter: isSharp ? undefined : 'blur(22px)',
				}}
			>
				<Letters
					text={word}
					left={90}
					width={900}
					ground={236 + size * CAP_HEIGHT}
					color={INK}
					legs={0}
					crouch={0}
					energy={0}
					beat={0}
					getPose={null}
				/>
				<Print
					name="scroll-stopper/emperor"
					left={130}
					top={760}
					width={820}
					style={{
						translate: `0px ${isSharp ? Math.exp(-since / 2.5) * 16 : 0}px`,
					}}
				/>
				<div
					style={{
						position: 'absolute',
						left: 0,
						right: 0,
						top: 250 + size * CAP_HEIGHT,
						textAlign: 'center',
						fontFamily: SERIF,
						fontSize: 176,
						lineHeight: 1,
						letterSpacing: '-0.03em',
						color: INK,
						textShadow: `0 0 0 ${INK}`,
					}}
				>
					{slogan.rest}
				</div>
			</div>
			{isNaked ? null : (
				<svg
					width={700}
					height={300}
					viewBox="0 0 700 300"
					style={{
						position: 'absolute',
						left: 192,
						top: 1062 - (1 - fall) * 1500 + bounce,
						rotate: `${(1 - fall) * -80 + (isSharp ? Math.sin(since * 1.3) * Math.exp(-since / 4) * 7 : 0)}deg`,
						overflow: 'visible',
					}}
				>
					<path
						d="M8 104L-52 84M692 104L752 84"
						stroke={INK}
						strokeWidth={30}
						strokeLinecap="round"
					/>
					{[150, 550].map((x) => (
						<g key={x}>
							<circle
								cx={x}
								cy={130}
								r={132}
								fill="rgba(255, 255, 255, .2)"
								stroke={INK}
								strokeWidth={34}
							/>
							<path
								d={`M${x - 72} 128A76 76 0 0 1 ${x - 8} 58`}
								fill="none"
								stroke="#fff"
								strokeWidth={15}
								strokeLinecap="round"
							/>
						</g>
					))}
					<path
						d="M284 118Q350 66 416 118"
						fill="none"
						stroke={INK}
						strokeWidth={30}
					/>
				</svg>
			)}
			{isSharp && since < 9
				? new Array(14).fill(true).map((_, ray) => (
						<div
							key={ray}
							style={{
								position: 'absolute',
								left: 540,
								top: 1190,
								width: 110,
								height: 16,
								borderRadius: 8,
								backgroundColor: PAPER,
								transformOrigin: '0 50%',
								transform: `rotate(${(ray / 14) * 360 + 6}deg) translateX(${380 + since * 46}px) scaleX(${1 - since / 9})`,
							}}
						/>
					))
				: null}
		</div>
	);
};

const ADS = [Barber, Salon, Gym, PetShop, Optician];

// `n` counts the frames since the ad is on
export const Ad: React.FC<{readonly index: number; readonly n: number}> = ({
	index,
	n,
}) => {
	const {ads, exampleLabel} = useContent();
	const Picture = ADS[index];

	return (
		<div style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					scale: 1 + 0.07 * Math.exp(-n / 1.8),
				}}
			>
				<Picture n={n} slogan={ads[index]} isNaked={false} />
			</div>
			<div
				style={{
					position: 'absolute',
					left: 90,
					top: 152,
					padding: '10px 26px 12px',
					borderRadius: 40,
					backgroundColor: INK,
					color: PAPER,
					fontFamily: MONO,
					fontWeight: 600,
					fontSize: 34,
					lineHeight: '45px',
				}}
			>
				{exampleLabel}: {ads[index].business}
			</div>
		</div>
	);
};
