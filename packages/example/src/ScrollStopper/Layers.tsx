import React from 'react';
import {Easing, interpolate, random} from 'remotion';
import {MONO} from '../YearRecap/fonts';
import {INK, NIGHT, PAPER} from '../YearRecap/palette';
import {clamp} from '../YearRecap/parts';
import {Pointer} from '../YearRecap/Pointer';
import {Ad, Optician} from './Ads';
import {useContent} from './content';
import {CAP_HEIGHT, fitLetters, Letters} from './Letters';
import {AD_DURATION, BEAT, CUES, CUTS} from './timing';

const PERSPECTIVE = 2800;

// Between two layers, in the pixels of a layer
const GAP = 380;

const COLLAPSE = CUTS.callback - 18;

const WORD_SIZE = 178;

const Sheet: React.FC<{
	readonly tint: string;
	readonly children: React.ReactNode;
}> = ({tint, children}) => (
	<div
		style={{
			position: 'absolute',
			inset: 0,
			borderRadius: 48,
			border: `9px solid ${tint}`,
			backgroundColor: `${tint}2e`,
		}}
	>
		{children}
	</div>
);

// The last ad comes apart into everything it is made of
export const Layers: React.FC<{readonly frame: number}> = ({frame}) => {
	const {colors, ads, ingredients} = useContent();
	const ad = ads[4];
	const beat = (frame - CUTS.drop) / BEAT;
	const open =
		interpolate(frame, [CUTS.layers, CUTS.layers + 16], [0, 1], {
			...clamp,
			easing: Easing.bezier(0.3, 0, 0.15, 1),
		}) -
		interpolate(frame, [COLLAPSE + 4, CUTS.callback - 3], [0, 1], {
			...clamp,
			easing: Easing.bezier(0.6, 0, 0.3, 1),
		});
	// The camera pulls back as the pile grows
	const pile = interpolate(
		frame,
		[CUTS.layers + 12, CUES.layers[4] + 8],
		[0, 1],
		{...clamp, easing: Easing.bezier(0.4, 0, 0.4, 1)},
	);
	const turn = interpolate(frame, [CUTS.layers, CUTS.callback], [-47, -27]);
	const tiltX = 57 * open;
	const tiltZ = turn * open;
	const scale = 1 - (0.46 + 0.125 * pile) * open;
	const center = {x: 540, y: 960 + (20 + 130 * pile) * open};

	// Every layer moves to its place when its name is spoken
	const heights = ingredients.map((_, index) => {
		const progress =
			interpolate(
				frame,
				[CUES.layers[index] - 3, CUES.layers[index] + 9],
				[0, 1],
				{...clamp, easing: Easing.bezier(0.25, 1.35, 0.4, 1)},
			) -
			interpolate(frame, [COLLAPSE, COLLAPSE + 9], [0, 1], {
				...clamp,
				easing: Easing.bezier(0.6, 0, 0.9, 0.5),
			});

		// ... with a hop
		const hop = Math.sin(
			Math.PI * interpolate(frame - CUES.layers[index], [0, 11], [0, 1], clamp),
		);

		return progress * (index - 1) * GAP + hop * 90;
	});

	// The same math as in CSS, to pin the name tags onto the layers
	const pin = (x: number, y: number, z: number) => {
		const [a, b] = [(tiltZ * Math.PI) / 180, (tiltX * Math.PI) / 180];
		const turnedX = (x * Math.cos(a) - y * Math.sin(a)) * scale;
		const turnedY = (x * Math.sin(a) + y * Math.cos(a)) * scale;
		const depth = turnedY * Math.sin(b) + z * scale * Math.cos(b);
		const zoom = PERSPECTIVE / (PERSPECTIVE - depth);

		return {
			x: center.x + turnedX * zoom,
			y: center.y + (turnedY * Math.cos(b) - z * scale * Math.sin(b)) * zoom,
		};
	};

	const spoken = CUES.layers.filter((cue) => frame >= cue).length - 1;
	const word = ingredients[Math.max(0, spoken)].toUpperCase();
	const tints = [PAPER, colors.mint, colors.yellow, colors.orange, colors.pink];
	const loop = ((frame - CUES.layers[2]) / BEAT / 2) % 1;
	const step = Math.floor(beat * 4) % 8;

	const layers = [
		<div
			key="script"
			style={{
				position: 'absolute',
				inset: 0,
				borderRadius: 48,
				backgroundColor: PAPER,
				color: INK,
				padding: '120px 90px',
				boxSizing: 'border-box',
				fontFamily: MONO,
				fontWeight: 600,
				fontSize: 84,
				lineHeight: 1.45,
			}}
		>
			{[ad.business, `${ad.key} ${ad.rest}`].map((line) => (
				<div key={line} style={{textTransform: 'uppercase', fontWeight: 800}}>
					{line}
				</div>
			))}
			{[0.9, 0.7, 0.95, 0, 0.8, 0.96, 0.5, 0, 0.92, 0.66].map((width, row) => (
				<div
					key={row}
					style={{
						width: `${width * 100 * interpolate(frame - CUES.layers[0] - row * 3, [0, 6], [0, 1], clamp)}%`,
						height: 34,
						marginTop: 64,
						borderRadius: 17,
						backgroundColor: INK,
						opacity: 0.22,
					}}
				/>
			))}
		</div>,
		<div
			key="design"
			style={{
				position: 'absolute',
				inset: 0,
				borderRadius: 48 * open,
				overflow: 'hidden',
			}}
		>
			<Optician
				n={AD_DURATION}
				slogan={ad}
				isNaked={frame >= CUES.layers[2] && frame < COLLAPSE + 9}
			/>
		</div>,
		<Sheet key="animation" tint={colors.yellow}>
			<svg
				width={1062}
				height={1902}
				viewBox="0 0 1062 1902"
				fill="none"
				style={{position: 'absolute', left: 0, top: 0}}
			>
				<path
					d="M880 120C300 220 880 640 530 1190"
					stroke={colors.yellow}
					strokeWidth={14}
					strokeDasharray="34 30"
				/>
				{[0, 0.33, 0.66, 1].map((at, index) => {
					const [x, y] = [
						[880, 120],
						[650, 420],
						[690, 770],
						[530, 1190],
					][index];

					return (
						<g key={at}>
							<g
								transform={`translate(${x} ${y}) rotate(${(1 - at) * -70})`}
								stroke={PAPER}
								strokeWidth={26}
								opacity={Math.abs(loop * 1.6 - at) < 0.24 || at === 1 ? 1 : 0.3}
							>
								<circle cx={-190} r={124} />
								<circle cx={190} r={124} />
								<path d="M-66 -14Q0 -60 66 -14" />
							</g>
							<rect
								x={x - 30}
								y={y - 30}
								width={60}
								height={60}
								fill={colors.yellow}
								transform={`rotate(45 ${x} ${y})`}
							/>
						</g>
					);
				})}
			</svg>
		</Sheet>,
		<Sheet key="voice" tint={colors.orange}>
			{new Array(21).fill(true).map((_, bar) => {
				const size =
					0.16 +
					0.84 *
						Math.abs(
							Math.sin(bar * 1.9 + Math.floor(frame / 2) * 0.9) *
								Math.sin((bar / 20) * Math.PI),
						);

				return (
					<div
						key={bar}
						style={{
							position: 'absolute',
							left: 66 + bar * 45,
							top: 950 - 560 * size,
							width: 26,
							height: 1120 * size,
							borderRadius: 13,
							backgroundColor: PAPER,
						}}
					/>
				);
			})}
		</Sheet>,
		<Sheet key="music" tint={colors.pink}>
			{new Array(8 * 5).fill(true).map((_, pad) => {
				const [column, row] = [pad % 8, Math.floor(pad / 8)];
				const isOn =
					[
						[0, 2, 4, 6],
						[2, 6],
						[1, 3, 5, 7],
						[0, 3, 6],
						[0, 1, 4, 5],
					][row].includes(column) || random(`pad${pad}`) > 0.92;

				return (
					<div
						key={pad}
						style={{
							position: 'absolute',
							left: 70 + row * 188,
							top: 90 + column * 216,
							width: 160,
							height: 180,
							borderRadius: 30,
							backgroundColor: isOn
								? column === step
									? PAPER
									: colors.pink
								: 'rgba(255, 255, 255, .14)',
							scale: isOn && column === step ? 1.12 : 1,
						}}
					/>
				);
			})}
		</Sheet>,
	];

	return open <= 0 ? (
		<Ad index={4} n={AD_DURATION - 1} />
	) : (
		<div
			style={{
				position: 'absolute',
				inset: 0,
				overflow: 'hidden',
				background: `radial-gradient(90% 60% at 50% 54%, #2a2f7a 0%, #161a45 46%, ${NIGHT} 100%)`,
			}}
		>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					perspective: PERSPECTIVE,
					perspectiveOrigin: `${center.x}px ${center.y}px`,
				}}
			>
				<div
					style={{
						position: 'absolute',
						left: center.x - 540,
						top: center.y - 960,
						width: 1080,
						height: 1920,
						transformStyle: 'preserve-3d',
						transform: `rotateX(${tiltX}deg) rotateZ(${tiltZ}deg) scale3d(${scale}, ${scale}, ${scale})`,
					}}
				>
					{layers.map((layer, index) =>
						index !== 1 && frame < CUES.layers[index] - 3 ? null : (
							<div
								key={index}
								style={{
									position: 'absolute',
									inset: 0,
									transform: `translateZ(${heights[index]}px)`,
									opacity:
										index === 1
											? 1
											: interpolate(
													frame,
													[COLLAPSE + 6, COLLAPSE + 11],
													[1, 0],
													clamp,
												),
								}}
							>
								{layer}
							</div>
						),
					)}
				</div>
			</div>

			{spoken < 0 || frame > COLLAPSE + 5 ? null : (
				<Letters
					text={word}
					left={80}
					width={(920 * WORD_SIZE) / fitLetters(word, 920).fontSize}
					ground={236 + WORD_SIZE * CAP_HEIGHT}
					color={tints[spoken]}
					legs={0}
					crouch={0}
					energy={0}
					beat={0}
					getPose={() => ({
						x: 0,
						y: 0,
						opacity: 1,
						scaleY: 1 + 0.5 * Math.exp((CUES.layers[spoken] - frame) / 1.7),
					})}
				/>
			)}
			{ingredients.map((name, index) => {
				const since = frame - CUES.layers[index];
				// The edge which no other layer covers
				const {x, y} = pin(-520, 950, heights[index]);

				return since < 0 || frame > COLLAPSE + 5 ? null : (
					<Pointer
						key={name}
						label={name}
						color={tints[index]}
						x={x}
						y={y - 12}
						scale={
							3.2 *
							interpolate(since, [0, 6], [0.4, 1], {
								...clamp,
								easing: Easing.bezier(0.25, 1.7, 0.45, 1),
							})
						}
						opacity={1}
					>
						{null}
					</Pointer>
				);
			})}
		</div>
	);
};
