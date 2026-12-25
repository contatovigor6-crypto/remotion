import React from 'react';
import {Easing, interpolate, random} from 'remotion';
import {SANS, SERIF} from '../YearRecap/fonts';
import {INK, PAPER} from '../YearRecap/palette';
import {clamp} from '../YearRecap/parts';
import {Ad} from './Ads';
import {useContent} from './content';
import {Cursor} from './Cursor';
import {Scene} from './Lesson';
import {CAP_HEIGHT, fitLetters, Letters} from './Letters';
import {BEAT, CUES, CUTS} from './timing';
import {Win} from './Win';

const CARD = {width: 432, height: 768, gap: 30};
const ROWS = 4;
const LOOP = BEAT * 4;

// Every video of this video, at once
const Wall: React.FC<{readonly frame: number}> = ({frame}) => {
	const n = frame - CUTS.offer;
	const pitch = CARD.height + CARD.gap;

	return (
		<div
			style={{
				position: 'absolute',
				left: 540 - (CARD.width * 3 + CARD.gap * 2) / 2,
				top: 960 - (pitch * (ROWS - 1)) / 2,
				rotate: '-8deg',
				scale: 1.04 + 0.4 * Math.exp(-n / 3),
			}}
		>
			{[0, 1, 2].map((column) =>
				new Array(ROWS).fill(true).map((_, row) => {
					// The columns move against each other, and start over at the end
					const travel = (column === 1 ? -1 : 1) * (n * 3.4 + 40) + row * pitch;
					const height = pitch * ROWS;
					const top = (((travel % height) + height) % height) - pitch;
					const card = column * ROWS + row;
					const picture = (column * 3 + row * 2) % 7;
					// On every beat, some of them begin again
					const time = (n + 8 + (card % 4) * BEAT) % LOOP;

					return top > pitch * (ROWS - 1) - 40 ? null : (
						<div
							key={card}
							style={{
								position: 'absolute',
								left: column * (CARD.width + CARD.gap),
								top,
								width: CARD.width,
								height: CARD.height,
								borderRadius: 34,
								overflow: 'hidden',
							}}
						>
							<div
								style={{
									position: 'relative',
									width: 1080,
									height: 1920,
									zoom: CARD.width / 1080,
								}}
							>
								{picture === 5 ? (
									<Win frame={CUTS.drop + BEAT + time} />
								) : picture === 6 ? (
									<Scene frame={CUTS.motion + 12 + (time % 40)} />
								) : (
									<Ad
										index={picture}
										// Out of focus is nothing for a wall
										n={picture === 4 ? Math.max(BEAT, time) : time}
									/>
								)}
							</div>
						</div>
					);
				}),
			)}
		</div>
	);
};

const BAR = {left: 100, top: 1262, width: 880, height: 238};

export const Offer: React.FC<{readonly frame: number}> = ({frame}) => {
	const {offer, callToAction, keyword, signature, win, colors} = useContent();
	const beat = (frame - CUTS.drop) / BEAT;
	const word = keyword.toUpperCase();
	const lines = offer.map((line) => line.toUpperCase());
	// The space that every line takes, including the accents on its capitals
	const heights = lines.map((line, row) => {
		const {fontSize} = fitLetters(line, 920);
		const hasAccent = /[\u0300-\u0308]/.test(line.normalize('NFD'));

		return (
			fontSize * CAP_HEIGHT +
			(row === 0 ? 0 : 40 + (hasAccent ? fontSize * 0.17 : 0))
		);
	});
	const shade = interpolate(
		frame,
		[CUES.offer[0] - 5, CUES.offer[0] + 5],
		[0, 1],
		clamp,
	);
	const rise = interpolate(frame, [CUES.comment - 10, CUES.comment], [0, 1], {
		...clamp,
		easing: Easing.bezier(0.2, 1.4, 0.4, 1),
	});
	const invite = interpolate(
		frame,
		[CUES.comment - 1, CUES.comment + 5],
		[0, 1],
		{...clamp, easing: Easing.bezier(0.25, 1.7, 0.45, 1)},
	);
	const sinceSend = frame - CUES.send;
	const isSent = sinceSend >= 0;
	const press = isSent ? Math.exp(-sinceSend / 2.5) : 0;
	// The letters take as much room as they need, up to the button
	const wordWidth = Math.min(520, 104 * word.length);
	const isTyping =
		frame >= CUES.keyword - 8 && frame < CUES.keyword + word.length * 3;

	return (
		<div
			style={{
				position: 'absolute',
				inset: 0,
				overflow: 'hidden',
				backgroundColor: INK,
			}}
		>
			<Wall frame={frame} />
			<div
				style={{
					position: 'absolute',
					inset: 0,
					background:
						'linear-gradient(rgba(13, 14, 32, .95) 0%, rgba(13, 14, 32, .9) 32%, rgba(13, 14, 32, 0) 42%, rgba(13, 14, 32, 0) 62%, rgba(13, 14, 32, .55) 80%, rgba(13, 14, 32, .8) 100%)',
					opacity: shade,
				}}
			/>
			{lines.map((line, row) => (
				<Letters
					key={line}
					text={line}
					left={80}
					width={920}
					ground={heights
						.slice(0, row + 1)
						.reduce((sum, height) => sum + height, 236)}
					color={row === lines.length - 1 ? colors.yellow : PAPER}
					legs={0}
					crouch={0}
					energy={0}
					beat={0}
					getPose={(index) => {
						const progress = interpolate(
							frame -
								CUES.offer[row === 0 ? 0 : row === lines.length - 1 ? 2 : 1] -
								index * 0.8,
							[-1, 6],
							[0, 1],
							{...clamp, easing: Easing.bezier(0.2, 1.5, 0.4, 1)},
						);

						return {
							x: 0,
							y: 0,
							opacity: progress === 0 ? 0 : 1,
							scaleY: Math.max(0.05, progress),
						};
					}}
				/>
			))}

			{rise === 0 ? null : (
				<div
					style={{
						position: 'absolute',
						inset: 0,
						translate: `0px ${(1 - rise) * 760}px`,
						scale: 1 - press * 0.035,
						transformOrigin: `540px ${BAR.top + BAR.height / 2}px`,
					}}
				>
					<div
						style={{
							position: 'absolute',
							...BAR,
							borderRadius: BAR.height / 2,
							backgroundColor: isSent ? colors.yellow : PAPER,
							boxShadow: '0 26px 70px rgba(4, 5, 13, .6)',
						}}
					/>
					<div
						style={{
							position: 'absolute',
							left: BAR.left + 40,
							top: BAR.top - 200,
							padding: '0 40px 22px 34px',
							borderRadius: 30,
							backgroundColor: colors.orange,
							color: PAPER,
							fontFamily: SERIF,
							fontSize: 154,
							lineHeight: 1.06,
							letterSpacing: '-0.035em',
							rotate: `${-5 + (1 - invite) * 16}deg`,
							scale: invite === 0 ? 0 : 0.4 + invite * 0.6,
							transformOrigin: '10% 100%',
							boxShadow: '10px 14px 0 rgba(12, 14, 32, .35)',
						}}
					>
						{callToAction}
					</div>
					<Letters
						text={word}
						left={BAR.left + 74}
						width={wordWidth}
						ground={BAR.top + BAR.height - 24}
						color={isSent ? INK : colors.blue}
						legs={46}
						crouch={0}
						energy={0.8}
						beat={beat * (frame < CUES.keyword + 14 ? 2 : 1)}
						getPose={(index) => {
							// One letter after the other runs in from the right
							const start = CUES.keyword - 10 + index * 3;
							const run = interpolate(frame, [start, start + 11], [0, 1], {
								...clamp,
								easing: Easing.bezier(0.2, 0.6, 0.3, 1),
							});
							const wave = sinceSend - index * 1.5;

							return {
								x: (1 - run) * 900,
								y:
									-Math.sin(run * Math.PI) * 70 -
									(wave > 0
										? Math.max(0, Math.sin(wave / 3.4)) *
											Math.exp(-wave / 10) *
											170
										: 0),
								opacity: run === 0 ? 0 : 1,
								scaleY: 1,
							};
						}}
					/>
					{isSent || isTyping || Math.floor(beat * 2) % 2 === 1 ? null : (
						<div
							style={{
								position: 'absolute',
								left: BAR.left + 82 + (frame < CUES.keyword ? 0 : wordWidth),
								top: BAR.top + 48,
								width: 9,
								height: BAR.height - 96,
								borderRadius: 5,
								backgroundColor: INK,
							}}
						/>
					)}
					<div
						style={{
							position: 'absolute',
							left: BAR.left + BAR.width - 156 - 38,
							top: BAR.top + (BAR.height - 156) / 2,
							width: 156,
							height: 156,
							borderRadius: 78,
							backgroundColor: isSent ? INK : colors.blue,
							scale: 1 - press * 0.22,
						}}
					>
						<svg
							width={156}
							height={156}
							viewBox="0 0 168 168"
							fill="none"
							stroke={isSent ? colors.yellow : PAPER}
							strokeWidth={17}
							strokeLinecap="round"
							strokeLinejoin="round"
						>
							<path
								d={
									isSent
										? 'M50 88L74 112L120 60'
										: 'M84 120V50M54 78L84 48L114 78'
								}
							/>
						</svg>
					</div>
				</div>
			)}

			{sinceSend > 0
				? new Array(60).fill(true).map((_, piece) => {
						const angle =
							-Math.PI / 2 + (random(`ca${piece}`) - 0.5) * Math.PI * 1.15;
						const speed = 26 + random(`cs${piece}`) * 50;
						const drag = (1 - Math.exp(-sinceSend * 0.075)) / 0.075;
						const size = 20 + random(`cr${piece}`) * 30;

						return (
							<div
								key={piece}
								style={{
									position: 'absolute',
									left:
										540 +
										(random(`cx${piece}`) - 0.5) * 760 +
										Math.cos(angle) * speed * drag,
									top:
										1300 +
										Math.sin(angle) * speed * drag +
										0.36 * sinceSend ** 2,
									width: size,
									height: piece % 3 === 1 ? size * 0.42 : size,
									borderRadius: piece % 3 === 0 ? size : 4,
									backgroundColor: Object.values(colors)[piece % 6],
									transform: `rotate(${sinceSend * (random(`cw${piece}`) - 0.5) * 34}deg) scaleX(${Math.cos(sinceSend * 0.3 + piece)})`,
								}}
							/>
						);
					})
				: null}

			{signature === null ? null : (
				<div
					style={{
						position: 'absolute',
						left: 0,
						right: 0,
						top: BAR.top + BAR.height + 36,
						textAlign: 'center',
						fontFamily: SANS,
						fontWeight: 780,
						fontSize: 50,
						color: PAPER,
						opacity: rise,
					}}
				>
					{signature}
				</div>
			)}
			<Cursor
				frame={frame}
				label={win.key}
				color={colors.pink}
				path={[
					[CUES.send - 22, 1240, 1860],
					[CUES.send - 3, 846, 1396],
					[CUES.send + 6, 846, 1396],
					[CUES.send + 26, 730, 1590],
					[CUES.send + 80, 730, 1590],
				]}
				clicks={[CUES.send]}
			/>
		</div>
	);
};
