import React from 'react';
import {Easing, random} from 'remotion';
import {useContent} from './content';
import {Cutout, Finger} from './Cutouts';
import {Ordinary, Page, REST, Start, swipe} from './Dare';
import {Burst, Cracks, Dots, ease, fall, pulse, Rays, recoil} from './fx';
import {Drawing, Word} from './letters';
import {Claim} from './Machine';
import {AD_REST} from './Pain';
import {Stamp, Strip} from './Stamp';
import {BEAT, CUTS, IMPACTS, VIDEO_DURATION} from './timing';

const LEFT = 75;
const WIDTH = 930;

const CAUGHT = IMPACTS.escape;
const GROUND = 1196;

// The hand tries to sneak away on two fingers
export const Escape: React.FC<{readonly frame: number}> = ({frame}) => {
	const {escape, colors} = useContent();
	const f = frame - CUTS.escape;
	const age = frame - CAUGHT;
	const step = Math.floor(f / 2);
	const x = 190 + 32 * f;
	const y = 930;
	const fight = 110 * pulse(frame, CAUGHT + BEAT);

	return (
		<div style={{position: 'absolute', inset: 0, backgroundColor: colors.ink}}>
			{age < 0 ? (
				<div
					style={{
						position: 'absolute',
						inset: 0,
						backgroundColor: colors.yellow,
						clipPath: `circle(${306 + 8 * random(`light-${step}`)}px at ${x}px ${y}px)`,
					}}
				>
					<div
						style={{
							position: 'absolute',
							left: 0,
							right: 0,
							top: GROUND - 14,
							height: 400,
							backgroundColor: '#d9a700',
						}}
					/>
					<Cutout
						name={`walk-${step % 4}`}
						x={x}
						y={GROUND - 655 - (step % 2) * 8}
						width={700}
						anchor={[0.53, 0]}
						transform={null}
						style={null}
					/>
				</div>
			) : (
				<>
					<Rays
						x={540}
						y={920}
						angle={frame * 0.7}
						color="#23232b"
						count={18}
					/>
					<Drawing style={null}>
						<Cracks
							x={540}
							y={940}
							reach={ease(age, [0, 3], [420, 1300], Easing.out(Easing.quad))}
							seed="escape"
							color="#66666f"
							weight={11}
						/>
					</Drawing>
				</>
			)}
			<Drawing style={null}>
				<Stamp
					frame={frame}
					at={CUTS.escape + 1}
					text={escape[0]}
					box={{left: LEFT, top: 478, width: WIDTH, height: 158 + fight}}
					color="white"
					outline={null}
					from={0.8}
				/>
				{frame < CAUGHT - 4 ? null : (
					<g
						transform={`translate(0 ${-1400 * fall(frame, CAUGHT, 5) - 24 * recoil(frame, CAUGHT, 3)})`}
					>
						<Word
							text={escape[1]}
							box={{
								left: LEFT,
								top: 700 + fight,
								width: WIDTH,
								height: 500 - fight,
							}}
							color={colors.yellow}
							outline={{color: colors.ink, width: 24}}
							block={{color: '#8a7200', x: 14, y: 18}}
							warp={null}
							pose={null}
						/>
					</g>
				)}
			</Drawing>
		</div>
	);
};

export const Nudge: React.FC<{readonly frame: number}> = ({frame}) => {
	const {nudge, colors} = useContent();
	const f = frame - CUTS.nudge;
	const reach = ease(f, [1, 9], [0, 1], Easing.out(Easing.cubic));
	const tremble = (random(`sore-${Math.floor(frame / 2)}`) - 0.5) * 12;

	return (
		<div style={{position: 'absolute', inset: 0, backgroundColor: colors.blue}}>
			<Dots color="#0a1fc4" from={900} />
			<Finger
				x={600 + tremble}
				y={1540 - 200 * reach}
				angle={-6 + 5 * Math.sin(f / 5)}
				scale={1.2}
				height={1}
				isBandaged
			/>
			<Drawing style={null}>
				{nudge.map((text, index) => (
					<Stamp
						key={text}
						frame={frame}
						at={CUTS.nudge + [0, 9, 18][index]}
						text={text}
						box={{
							left: LEFT,
							top: [446, 688, 980][index],
							width: WIDTH,
							height: [186, 212, 250][index],
						}}
						color={index === 1 ? colors.yellow : 'white'}
						outline={colors.ink}
						from={1.1}
					/>
				))}
			</Drawing>
		</div>
	);
};

const TAPS = [0, 1, 2, 3, 4, 5].map((beat) => CUTS.button + beat * BEAT);
const TAP_COLORS = [
	'yellow',
	'cyan',
	'yellow',
	'pink',
	'green',
	'yellow',
] as const;

// Points at the real button, which the app shows below the video
export const Button: React.FC<{readonly frame: number}> = ({frame}) => {
	const {callToAction, colors} = useContent();
	const f = frame - CUTS.button;
	const tap = TAPS.filter((at) => frame >= at).at(-1) ?? TAPS[0];
	const age = frame - tap;
	const background = colors[TAP_COLORS[TAPS.indexOf(tap)]];
	const next = tap + BEAT;
	// Up and down on every beat
	const up =
		tap === TAPS.at(-1) && age > 6
			? 1
			: Math.min(
					ease(frame, [tap + 2, tap + 6], [0, 1], Easing.out(Easing.quad)),
					fall(frame, next, 4),
				);
	const enter = fall(frame, CUTS.button, 1);
	const slabs = [
		{at: CUTS.button + 1, top: 408, height: 202},
		{at: CUTS.button + 12, top: 694, height: 296},
	];

	return (
		<div style={{position: 'absolute', inset: 0, backgroundColor: background}}>
			<Dots color="rgba(0, 0, 0, 0.16)" from={900} />
			<Drawing style={null}>
				{/* Arrows run down on both sides */}
				{[0, 1, 2, 3, 4].flatMap((index) => {
					const y = 1240 + ((index * 150 + f * 12.5) % 750);
					return [190, 890].map((x) => (
						<path
							key={`${x}-${index}`}
							d={`M${x - 105} ${y}l105 74l105 -74v58l-105 74l-105 -74z`}
							fill={colors.ink}
						/>
					));
				})}
				<Burst
					x={540}
					y={1590}
					radius={230 + 150 * Math.exp(-age / 2.4)}
					spikes={13}
					seed={`tap-${tap}`}
					color="white"
					outline={colors.ink}
				/>
			</Drawing>
			<Cutout
				name="finger-bandaged"
				x={545}
				y={1590 - 120 * up - 900 * enter}
				width={640 * 1.02}
				anchor={[0.225, 0.004]}
				transform={`rotate(${187 + 3 * up}deg)`}
				style={null}
			/>
			<Drawing style={null}>
				{slabs.map(({at, top, height}, index) => {
					const slide = (index === 0 ? -1 : 1) * 1200 * fall(frame, at, 4);
					const pump = 1 + 0.035 * Math.exp(-age / 2.2);
					return (
						<g
							key={at}
							transform={`translate(${540 + slide} ${top + height / 2}) rotate(${index === 0 ? -2.5 : 1.5}) scale(${pump}) translate(-540 ${-top - height / 2})`}
						>
							<rect
								x={-90}
								y={top - 36}
								width={1260}
								height={height + 72}
								fill={colors.ink}
							/>
							<Word
								text={callToAction.words[index]}
								box={{left: 92, top, width: 896, height}}
								color={index === 0 ? 'white' : colors.yellow}
								outline={null}
								block={null}
								warp={null}
								pose={null}
							/>
						</g>
					);
				})}
				{callToAction.details === null ? null : (
					<Strip
						frame={frame}
						at={CUTS.button + 24}
						side={1}
						text={callToAction.details}
						top={1066}
						height={126}
						size={68}
						angle={-1.5}
						color={colors.ink}
					/>
				)}
			</Drawing>
		</div>
	);
};

const SWIPES_AT = CUTS.or + 8;

// One last try to skip, and the video starts all over again
export const Or: React.FC<{readonly frame: number}> = ({frame}) => {
	const {opening, or, pain, colors} = useContent();
	const gone = swipe(frame, SWIPES_AT, VIDEO_DURATION - SWIPES_AT);
	const reach = ease(
		frame,
		[CUTS.or + 1, SWIPES_AT],
		[0, 1],
		Easing.out(Easing.cubic),
	);
	const leave = ease(
		frame,
		[SWIPES_AT + 7, VIDEO_DURATION - 1],
		[0, 1],
		Easing.inOut(Easing.quad),
	);
	// The finger ends up where the openings start with it, or out of sight
	const end = {
		pain: AD_REST,
		dare: REST,
		machine: {x: 860, y: 2300, angle: 14},
	}[opening];

	return (
		<>
			<Page background={colors.ink} offset={-gone}>
				<Drawing style={null}>
					<Stamp
						frame={frame}
						at={CUTS.or + 3}
						text={or}
						box={{left: 200, top: 640, width: 680, height: 380}}
						color="white"
						outline={null}
						from={0.7}
					/>
				</Drawing>
			</Page>
			{opening === 'pain' ? (
				<Page background="#e3e4e8" offset={1 - gone}>
					<Ordinary text={pain.yourVideo} />
				</Page>
			) : null}
			{opening === 'dare' ? (
				<Page background={colors.yellow} offset={1 - gone}>
					<Start frame={0} />
				</Page>
			) : null}
			{opening === 'machine' ? (
				<Page background={colors.ink} offset={1 - gone}>
					<Claim frame={0} />
				</Page>
			) : null}
			<Finger
				x={(680 - 60 * gone) * (1 - leave) + end.x * leave}
				y={(2100 - 700 * reach - 640 * gone) * (1 - leave) + end.y * leave}
				angle={(6 - 14 * gone) * (1 - leave) + end.angle * leave}
				scale={1.12}
				height={1}
				isBandaged={false}
			/>
		</>
	);
};
