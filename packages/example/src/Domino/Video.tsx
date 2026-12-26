import React from 'react';
import {
	AbsoluteFill,
	Easing,
	Freeze,
	interpolate,
	useCurrentFrame,
} from 'remotion';
import {Block, INK, IVORY, RED, Shot} from './parts';
import {BEAT, CUES, DURATION, PHRASES, REQUEST, SHOTS} from './timing';
import {MONA} from './type';

const NAMES = Object.keys(SHOTS) as (keyof typeof SHOTS)[];

// The request that closes the gap, written letter by letter while the narration says so.
// Only type and a caret: it is not the interface of any product.
const Request: React.FC = () => {
	const frame = useCurrentFrame();
	const [from, to] = [CUES.type - 10, CUES.rewind + 6];

	if (frame < from || frame >= to) {
		return null;
	}

	const typed = Math.floor(
		interpolate(frame, [CUES.type, CUES.typed], [0, REQUEST.length], {
			extrapolateLeft: 'clamp',
			extrapolateRight: 'clamp',
		}),
	);
	const isTyping = frame >= CUES.type && frame < CUES.typed;
	const isCaretVisible = isTyping || Math.floor((frame - from) / 8) % 2 === 0;

	return (
		<div
			style={{
				position: 'absolute',
				left: 70,
				width: 940,
				top: 284,
				color: IVORY,
				fontFamily: MONA,
			}}
		>
			<div style={{fontSize: 52, fontWeight: 800, fontStretch: '125%'}}>
				HOJE VOCÊ EDITA ESCREVENDO
			</div>
			<div
				style={{
					marginTop: 22,
					fontSize: 94,
					fontWeight: 650,
					lineHeight: 1.1,
					letterSpacing: -1.5,
				}}
			>
				{REQUEST.slice(0, typed)}
				<span
					style={{
						display: 'inline-block',
						width: 9,
						height: 86,
						marginRight: -9,
						verticalAlign: -13,
						backgroundColor: RED,
						visibility: isCaretVisible ? 'visible' : 'hidden',
					}}
				/>
				{/* Keeps the lines from moving while the text grows */}
				<span style={{visibility: 'hidden'}}>{REQUEST.slice(typed)}</span>
			</div>
		</div>
	);
};

// The last slab stays. Under its words an arrow points to where the button of the ad is,
// and it nods with the music.
const Call: React.FC = () => {
	const frame = useCurrentFrame();
	const appears = CUES.toque + 20;

	if (frame < appears) {
		return null;
	}

	const height = interpolate(frame, [appears, appears + 9], [0, 330], {
		easing: Easing.out(Easing.cubic),
		extrapolateRight: 'clamp',
	});
	const nod = interpolate(frame % BEAT, [0, 3, BEAT], [0, 26, 0], {
		easing: Easing.out(Easing.quad),
	});

	return (
		<>
			<div
				style={{
					position: 'absolute',
					left: 70,
					right: 70,
					top: 962,
					textAlign: 'center',
					color: INK,
					fontFamily: MONA,
					fontSize: 31,
					fontWeight: 500,
				}}
			>
				Conteúdo independente, sem vínculo com a Anthropic
			</div>
			<svg
				viewBox="0 0 300 400"
				style={{
					position: 'absolute',
					left: 390,
					top: 1050,
					width: 300,
					height: 400,
					translate: `0px ${frame > appears + 12 ? nod : 0}px`,
				}}
			>
				<path
					d={`M108 0H192V${Math.max(0, height - 150)}H290L150 ${height}L10 ${Math.max(0, height - 150)}H108Z`}
					fill={RED}
				/>
			</svg>
		</>
	);
};

// Everything that is on the screen
const Film: React.FC = () => {
	const frame = useCurrentFrame();
	// Nothing moves on the last slab any more, so the camera comes a little closer. The
	// first line hardly moves up, so that the app does not cover it.
	const closer = interpolate(frame, [CUES.toque + 32, DURATION], [1, 1.04], {
		extrapolateLeft: 'clamp',
	});

	return (
		<AbsoluteFill
			style={{
				backgroundColor: INK,
				scale: String(closer),
				transformOrigin: '50% 18%',
			}}
		>
			{NAMES.map((name, i) => (
				<Shot
					key={name}
					name={name}
					from={SHOTS[name] * BEAT}
					to={i + 1 < NAMES.length ? SHOTS[NAMES[i + 1]] * BEAT : DURATION}
				/>
			))}
			{PHRASES.map((phrase) => (
				<Block key={phrase.from} phrase={phrase} />
			))}
			<Request />
			<Call />
		</AbsoluteFill>
	);
};

const SWIPE_FRAMES = 9;

// "...and the person leaves": the whole picture is swiped away, like a viewer would do it.
// What follows is the same place with the light turned off.
export const DominoVideo: React.FC = () => {
	const frame = useCurrentFrame();
	const moved = interpolate(
		frame,
		[CUES.swipe, CUES.swipe + SWIPE_FRAMES],
		[0, 100],
		{easing: Easing.inOut(Easing.cubic)},
	);

	if (moved <= 0 || moved >= 100) {
		return <Film />;
	}

	return (
		<AbsoluteFill>
			<AbsoluteFill style={{translate: `0% ${-moved}%`}}>
				<Freeze frame={CUES.swipe}>
					<Film />
				</Freeze>
			</AbsoluteFill>
			<AbsoluteFill style={{translate: `0% ${100 - moved}%`}}>
				<Freeze frame={CUES.swipe + SWIPE_FRAMES}>
					<Film />
				</Freeze>
			</AbsoluteFill>
		</AbsoluteFill>
	);
};
