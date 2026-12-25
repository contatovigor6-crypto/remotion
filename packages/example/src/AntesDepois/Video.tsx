import {Video} from '@remotion/media';
import React from 'react';
import {
	AbsoluteFill,
	Freeze,
	interpolate,
	Sequence,
	staticFile,
	useCurrentFrame,
} from 'remotion';
import {MONO, SANS, SERIF} from '../YearRecap/fonts';
import {
	Clip,
	GOLD,
	INK,
	PAPER,
	ramp,
	RequestBar,
	Rise,
	Shade,
	SHADOW,
} from './parts';
import {BEAT, CUES, REQUESTS, SCENES} from './timing';

// The finished result comes first, with the question
const Hook: React.FC = () => (
	<AbsoluteFill>
		{[
			{name: 'art', at: 70, from: 0, length: 2 * BEAT},
			{name: 'espresso', at: 24, from: 2 * BEAT, length: BEAT},
			{name: 'beans', at: 24, from: 3 * BEAT, length: BEAT},
			{name: 'pour', at: 20, from: 4 * BEAT, length: 2 * BEAT},
		].map(({name, at, from, length}) => (
			<Sequence key={name} from={from} durationInFrames={length}>
				<Clip name={name} at={at} style={null} />
			</Sequence>
		))}
		<Shade from="top" height={960} strength={0.82} />
		{/* No entrance: it has to be readable on the very first frame */}
		<div
			style={{
				position: 'absolute',
				left: 65,
				right: 65,
				top: 318,
				textAlign: 'center',
				color: PAPER,
				fontFamily: SANS,
				fontSize: 84,
				fontWeight: 700,
				lineHeight: 1.1,
				letterSpacing: -1.5,
				textShadow: SHADOW,
			}}
		>
			Como cinco gravações
			<br />
			soltas viram um
			<br />
			vídeo assim?
		</div>
	</AbsoluteFill>
);

// The five source files, as they arrived: one large, four small
const TILES = [
	{name: 'espresso', left: 70, top: 506, width: 940, height: 529},
	{name: 'roast', left: 70, top: 1057, width: 459, height: 258},
	{name: 'beans', left: 551, top: 1057, width: 459, height: 258},
	{name: 'grind', left: 70, top: 1337, width: 459, height: 258},
	{name: 'pour', left: 551, top: 1337, width: 459, height: 258},
];

// Stays behind, out of focus, while the request bar is introduced
const Raw: React.FC = () => {
	const frame = useCurrentFrame();
	const behind = ramp(
		frame,
		SCENES.ask - SCENES.raw,
		SCENES.ask - SCENES.raw + 14,
	);

	return (
		<AbsoluteFill>
			<AbsoluteFill style={{opacity: 1 - behind}}>
				<Rise
					at={CUES.raw.sentence - SCENES.raw}
					top={300}
					style={{fontFamily: SERIF, fontSize: 80}}
				>
					Este é o material, como chegou.
				</Rise>
				<div
					style={{
						position: 'absolute',
						left: 0,
						right: 0,
						top: 416,
						display: 'flex',
						justifyContent: 'center',
						gap: 22,
						color: PAPER,
						fontFamily: SANS,
						fontSize: 42,
						fontWeight: 600,
					}}
				>
					{[
						{text: 'na horizontal', at: CUES.raw.horizontal},
						{text: 'sem corte', at: CUES.raw.noCut},
						{text: 'sem trilha', at: CUES.raw.noMusic},
					].map(({text, at}, i) => (
						<span
							key={text}
							style={{opacity: ramp(frame + SCENES.raw, at, at + 8)}}
						>
							{i === 0 ? null : (
								<span style={{color: GOLD, marginRight: 22}}>·</span>
							)}
							{text}
						</span>
					))}
				</div>
			</AbsoluteFill>
			<AbsoluteFill
				style={{opacity: 1 - 0.78 * behind, filter: `blur(${9 * behind}px)`}}
			>
				{TILES.map(({name, left, top, width, height}, i) => {
					const shown = ramp(frame, i * 4, i * 4 + 14);

					return (
						<div
							key={name}
							style={{
								position: 'absolute',
								left,
								top,
								width,
								height,
								borderRadius: 12,
								overflow: 'hidden',
								opacity: shown,
								translate: `0px ${(1 - shown) * 36}px`,
							}}
						>
							<Video
								src={staticFile(`antes-depois/media/${name}-wide.mp4`)}
								playbackRate={0.75}
								loop
								muted
								style={{width, height}}
							/>
							<div
								style={{
									position: 'absolute',
									left: 12,
									bottom: 12,
									padding: '4px 12px',
									borderRadius: 6,
									backgroundColor: 'rgba(12, 11, 10, 0.75)',
									color: PAPER,
									fontFamily: MONO,
									fontSize: 22,
								}}
							>
								gravação {i + 1}
							</div>
						</div>
					);
				})}
			</AbsoluteFill>
		</AbsoluteFill>
	);
};

const Ask: React.FC = () => (
	<Rise
		at={10}
		top={640}
		style={{fontFamily: SERIF, fontSize: 96, lineHeight: 1.12}}
	>
		Para editar, você escreve
		<br />o que quer, em português.
	</Rise>
);

// The horizontal picture, the upright window in it, and the move into that window
const Reframe: React.FC = () => {
	const frame = useCurrentFrame();
	const typed = REQUESTS.reframe.to - SCENES.reframe;
	const zoom = ramp(frame, typed - 10, typed + 22);
	// Left edge of the window in media/espresso-full.mp4, which is 3640 × 1920
	const windowLeft = 1443;
	const wide = 1080 / 3640;
	const scale = wide ** (1 - zoom);
	const centerX = interpolate(zoom, [0, 1], [(windowLeft + 540) * wide, 540]);
	const centerY = interpolate(zoom, [0, 1], [430 + 960 * wide, 960]);
	const hasWindow = ramp(frame, 6, 16);
	const labels = 1 - ramp(frame, typed - 10, typed);

	return (
		<AbsoluteFill style={{backgroundColor: INK}}>
			<Clip
				name="espresso-full"
				at={0}
				style={{
					left: centerX - (windowLeft + 540) * scale,
					top: centerY - 960 * scale,
					width: 3640 * scale,
					height: 1920 * scale,
					opacity: ramp(frame, 0, 8),
				}}
			/>
			<div
				style={{
					position: 'absolute',
					left: centerX - 540 * scale,
					top: centerY - 960 * scale,
					width: 1080 * scale,
					height: 1920 * scale,
					outline: `3px solid ${GOLD}`,
					boxShadow: '0 0 0 4000px rgba(12, 11, 10, 0.68)',
					opacity: hasWindow * (1 - ramp(frame, typed + 12, typed + 22)),
				}}
			/>
			<div
				style={{
					position: 'absolute',
					left: 0,
					right: 0,
					top: 356,
					textAlign: 'center',
					color: PAPER,
					fontFamily: MONO,
					fontSize: 32,
					letterSpacing: 4,
					opacity: hasWindow * labels,
				}}
			>
				16:9 → <span style={{color: GOLD}}>9:16</span>
			</div>
		</AbsoluteFill>
	);
};

const Rhythm: React.FC = () => {
	const frame = useCurrentFrame();
	const cuts = ['beans-raw', 'grind-raw', 'pour-raw'];

	return (
		<AbsoluteFill>
			{cuts.map((name, i) => (
				<Sequence key={name} from={i * BEAT} durationInFrames={BEAT}>
					<Clip name={name} at={32} style={null} />
				</Sequence>
			))}
			<Shade from="bottom" height={1100} strength={0.6} />
			{cuts.map((name, i) => (
				<div
					key={name}
					style={{
						position: 'absolute',
						left: 65 + i * 320,
						top: 1008,
						width: 310,
						height: 28,
						borderRadius: 6,
						backgroundColor:
							Math.floor(frame / BEAT) === i
								? GOLD
								: 'rgba(244, 239, 230, 0.35)',
					}}
				/>
			))}
			<div
				style={{
					position: 'absolute',
					left: 65 + (950 * frame) / (cuts.length * BEAT),
					top: 996,
					width: 4,
					height: 52,
					backgroundColor: PAPER,
				}}
			/>
		</AbsoluteFill>
	);
};

const Warm: React.FC = () => {
	const frame = useCurrentFrame();
	const typed = REQUESTS.warm.to - SCENES.warm;
	const wipe = ramp(frame, typed - 10, typed + 16);
	const edge = (1 - wipe) * 1080;

	return (
		<AbsoluteFill>
			<Clip name="pour-raw" at={50} style={null} />
			<AbsoluteFill style={{clipPath: `inset(0 0 0 ${edge}px)`}}>
				<Clip name="pour" at={50} style={null} />
			</AbsoluteFill>
			<div
				style={{
					position: 'absolute',
					left: edge - 2,
					top: 0,
					width: 4,
					height: 1920,
					backgroundColor: GOLD,
					opacity: wipe > 0 && wipe < 0.985 ? 1 : 0,
				}}
			/>
			<Shade from="top" height={620} strength={0.6} />
			{[
				{
					label: 'ANTES',
					side: 'left',
					color: PAPER,
					opacity: edge > 300 ? 1 : 0,
				},
				{
					label: 'DEPOIS',
					side: 'right',
					color: GOLD,
					opacity: edge < 760 ? 1 : 0,
				},
			].map(({label, side, color, opacity}) => (
				<div
					key={label}
					style={{
						position: 'absolute',
						[side]: 90,
						top: 332,
						color,
						opacity,
						fontFamily: MONO,
						fontSize: 36,
						letterSpacing: 5,
						textShadow: SHADOW,
					}}
				>
					{label}
				</div>
			))}
		</AbsoluteFill>
	);
};

const TitleCard: React.FC<{readonly at: number}> = ({at}) => {
	const frame = useCurrentFrame();

	return (
		<>
			<Shade
				from="top"
				height={820}
				strength={0.72 * ramp(frame, at, at + 12)}
			/>
			<Rise
				at={at}
				top={318}
				style={{fontFamily: SERIF, fontSize: 132, lineHeight: 1}}
			>
				Da torra à xícara
			</Rise>
			<div
				style={{
					position: 'absolute',
					left: 540 - 70 * ramp(frame, at + 6, at + 24),
					top: 478,
					width: 140 * ramp(frame, at + 6, at + 24),
					height: 4,
					backgroundColor: GOLD,
				}}
			/>
		</>
	);
};

const Title: React.FC = () => (
	<AbsoluteFill>
		<Clip name="art" at={45} style={null} />
		<TitleCard at={REQUESTS.title.to - SCENES.title - 12} />
	</AbsoluteFill>
);

// The edit that the four requests add up to
const Done: React.FC = () => (
	<AbsoluteFill>
		{[
			{name: 'roast', at: 80},
			{name: 'beans', at: 80},
			{name: 'grind', at: 90},
			{name: 'espresso', at: 70},
			{name: 'pour', at: 95},
		].map(({name, at}, i) => (
			<Sequence key={name} from={i * BEAT} durationInFrames={BEAT}>
				<Clip name={name} at={at} style={null} />
			</Sequence>
		))}
		<Sequence from={5 * BEAT} durationInFrames={2 * BEAT}>
			<Clip name="art" at={100} style={null} />
			<TitleCard at={0} />
		</Sequence>
		<Shade from="bottom" height={1100} strength={0.66} />
		<Rise
			at={CUES.done - SCENES.done}
			top={1054}
			// A soft shadow of its own: the milk behind this line is almost white
			style={{
				fontFamily: SERIF,
				fontSize: 88,
				padding: '56px 0',
				background:
					'radial-gradient(closest-side, rgba(12, 11, 10, 0.72), rgba(12, 11, 10, 0))',
			}}
		>
			E o Claude faz a edição.
		</Rise>
	</AbsoluteFill>
);

// The last frame of the result, held behind the offer and put out of focus so that
// the words lead. It starts as dark as the scene before it, so that nothing flashes.
const Backdrop: React.FC = () => {
	const frame = useCurrentFrame();
	const settle = ramp(frame, 0, 18);

	return (
		<AbsoluteFill style={{overflow: 'hidden'}}>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					filter: `blur(${14 * settle}px)`,
					scale: String(1 + 0.08 * settle + frame / 4000),
				}}
			>
				<Freeze frame={0}>
					<Clip name="art" at={135} style={null} />
				</Freeze>
			</div>
			<AbsoluteFill
				style={{backgroundColor: INK, opacity: 0.4 + 0.34 * settle}}
			/>
		</AbsoluteFill>
	);
};

const Offer: React.FC = () => (
	<>
		<Rise
			at={CUES.offer.first - SCENES.offer}
			top={560}
			style={{fontSize: 80, fontWeight: 600, lineHeight: 1.16}}
		>
			Eu ensino você
			<br />a editar vídeos
		</Rise>
		<Rise
			at={CUES.offer.professional - SCENES.offer}
			top={772}
			style={{fontFamily: SERIF, fontSize: 110, color: GOLD}}
		>
			de forma profissional,
		</Rise>
		<Rise
			at={CUES.offer.claude - SCENES.offer}
			top={922}
			style={{fontSize: 80, fontWeight: 600}}
		>
			com o Claude.
		</Rise>
	</>
);

const Call: React.FC = () => {
	const frame = useCurrentFrame();

	return (
		<>
			<Rise
				at={CUES.call - SCENES.call}
				top={600}
				style={{fontSize: 94, fontWeight: 700, lineHeight: 1.14}}
			>
				Toque no botão
				<br />e me chame
				<br />
				no WhatsApp.
			</Rise>
			{[0, 1, 2].map((i) => (
				<svg
					key={i}
					width="90"
					height="40"
					viewBox="0 0 90 40"
					style={{
						position: 'absolute',
						left: 495,
						top: 990 + i * 46,
						opacity:
							ramp(frame, 18, 30) *
							(0.35 + 0.65 * Math.max(0, Math.sin((frame - i * 6) / 7))),
					}}
				>
					<path
						d="M6 6 L45 32 L84 6"
						fill="none"
						stroke={GOLD}
						strokeWidth="7"
						strokeLinecap="round"
						strokeLinejoin="round"
					/>
				</svg>
			))}
		</>
	);
};

// One bar for all four requests, from the moment it is introduced until the result plays
const Requests: React.FC = () => {
	const frame = useCurrentFrame();
	const request =
		frame >= SCENES.title
			? REQUESTS.title
			: frame >= SCENES.warm
				? REQUESTS.warm
				: frame >= SCENES.rhythm
					? REQUESTS.rhythm
					: frame >= SCENES.reframe
						? REQUESTS.reframe
						: null;
	const shown = ramp(frame, SCENES.ask + 12, SCENES.ask + 28);
	const left = ramp(frame, SCENES.done, SCENES.done + 12);

	return (
		<AbsoluteFill
			style={{
				opacity: shown * (1 - left),
				translate: `0px ${(1 - shown) * 60 + left * 60}px`,
			}}
		>
			<RequestBar request={request} />
		</AbsoluteFill>
	);
};

const scene = (from: number, to: number) => ({
	from,
	durationInFrames: to - from,
});

export const AntesDepoisVideo: React.FC = () => (
	<AbsoluteFill style={{backgroundColor: INK}}>
		<Sequence {...scene(SCENES.hook, SCENES.raw)}>
			<Hook />
		</Sequence>
		<Sequence {...scene(SCENES.raw, SCENES.reframe)}>
			<Raw />
		</Sequence>
		<Sequence {...scene(SCENES.ask, SCENES.reframe)}>
			<Ask />
		</Sequence>
		<Sequence {...scene(SCENES.reframe, SCENES.rhythm)}>
			<Reframe />
		</Sequence>
		<Sequence {...scene(SCENES.rhythm, SCENES.warm)}>
			<Rhythm />
		</Sequence>
		<Sequence {...scene(SCENES.warm, SCENES.title)}>
			<Warm />
		</Sequence>
		<Sequence {...scene(SCENES.title, SCENES.done)}>
			<Title />
		</Sequence>
		<Sequence {...scene(SCENES.done, SCENES.offer)}>
			<Done />
		</Sequence>
		<Sequence from={SCENES.offer}>
			<Backdrop />
		</Sequence>
		<Sequence {...scene(SCENES.offer, SCENES.call)}>
			<Offer />
		</Sequence>
		<Sequence from={SCENES.call}>
			<Call />
		</Sequence>
		<Sequence from={SCENES.offer}>
			<Rise
				at={20}
				top={1196}
				style={{
					fontSize: 32,
					fontWeight: 400,
					color: 'rgba(244, 239, 230, 0.86)',
				}}
			>
				Conteúdo independente, sem vínculo com a Anthropic.
			</Rise>
		</Sequence>
		<Requests />
	</AbsoluteFill>
);
