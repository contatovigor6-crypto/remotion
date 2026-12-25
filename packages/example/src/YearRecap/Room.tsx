import {noise2D} from '@remotion/noise';
import React from 'react';
import {Easing, interpolate, interpolateColors} from 'remotion';
import type {Pose} from './camera';
import {useContent} from './content';
import {Editor, EXPORT_START, getReelFrame, useSceneColors} from './Editor';
import {SANS, SERIF} from './fonts';
import {Exposures, Laptop, WIDE} from './Laptop';
import {PAPER} from './palette';
import {clamp} from './parts';
import {
	BEAT,
	getSceneIndex,
	REEL_START,
	REWIND_START,
	SCENES,
	VIDEO_DURATION,
} from './timing';

// Close to the page
const CLOSE: Pose = {
	position: [3.4, -20.2, 13.6],
	target: [5.75, 1.3, 12.75],
	roll: 1.2,
};

const getPose = (frame: number): Pose => {
	const close =
		interpolate(frame, [REWIND_START + 2, REWIND_START + 40], [0, 1], {
			...clamp,
			easing: Easing.bezier(0.7, 0, 0.15, 1),
		}) -
		interpolate(frame, [EXPORT_START - 18, EXPORT_START + 20], [0, 1], {
			...clamp,
			easing: Easing.bezier(0.6, 0, 0.15, 1),
		});
	const reelFrame = frame - REEL_START;
	const scene = SCENES[getSceneIndex(Math.max(0, reelFrame))];
	// Every new page gives the camera a little push, the new year a big one
	const sinceCut = reelFrame - scene.from;
	const push =
		reelFrame > 0
			? Math.exp(-sinceCut / 5) * (scene.id === 'newYear' ? 1.8 : 0.55) * close
			: 0;
	const drift = interpolate(
		frame,
		[0, REWIND_START, EXPORT_START, VIDEO_DURATION],
		[1, -1, 0.9, 0.2],
		clamp,
	);
	const shake = 1 + (scene.id === 'newYear' ? Math.exp(-sinceCut / 9) * 9 : 0);
	const sway = (seed: string, amount: number) =>
		noise2D(seed, frame / 46, 0) * amount * shake;
	const mix = (from: number, to: number) => from + (to - from) * close;

	return {
		position: [
			mix(WIDE.position[0] + drift * 1.3, CLOSE.position[0]) + sway('x', 0.32),
			mix(WIDE.position[1] - drift * 1.6, CLOSE.position[1]) +
				push * 1.1 +
				sway('y', 0.16),
			mix(WIDE.position[2] + drift * 0.6, CLOSE.position[2]) + sway('z', 0.26),
		],
		target: [
			mix(WIDE.target[0], CLOSE.target[0]) + sway('tx', 0.1),
			mix(WIDE.target[1], CLOSE.target[1]),
			mix(WIDE.target[2], CLOSE.target[2]) + sway('tz', 0.1),
		],
		roll: mix(WIDE.roll, CLOSE.roll) + sway('roll', 0.35),
	};
};

const Shot: React.FC<{
	readonly frame: number;
	readonly detail: number;
}> = ({frame, detail}) => {
	const {caption, callToAction, highlightColor} = useContent();
	const sceneColors = useSceneColors();

	// The page lights up the room in its own color
	const reelFrame = getReelFrame(frame);
	const sceneIndex = getSceneIndex(reelFrame);
	const pageLight = interpolateColors(
		reelFrame - SCENES[sceneIndex].from,
		[-1, 3],
		[
			sceneColors[SCENES[Math.max(0, sceneIndex - 1)].id],
			sceneColors[SCENES[sceneIndex].id],
		],
	);
	const firework =
		SCENES[sceneIndex].id === 'newYear'
			? 0.55 + 0.45 * Math.abs(Math.sin(frame / 4.2))
			: 1;

	// The caption leaves before the call to action comes in
	const captionProgress = interpolate(
		frame,
		[EXPORT_START - 6, EXPORT_START],
		[1, 0],
		clamp,
	);
	const callProgress = interpolate(
		frame,
		[EXPORT_START + 1, EXPORT_START + 11],
		[0, 1],
		{...clamp, easing: Easing.bezier(0.2, 1.3, 0.4, 1)},
	);
	const beat = 1 - ((frame - REEL_START + BEAT * 20) % BEAT) / BEAT;

	return (
		<Laptop
			pose={getPose(frame)}
			time={frame}
			detail={detail}
			screen={<Editor frame={frame} />}
			pageLight={{color: pageLight, opacity: 0.8 * firework}}
			shade={1}
		>
			{[
				{text: caption, progress: captionProgress, isCall: false},
				{text: callToAction, progress: callProgress, isCall: true},
			].map(({text, progress, isCall}) => {
				const [first, second] = text.split('\n');

				return progress === 0 ? null : (
					<div
						key={text}
						style={{
							position: 'absolute',
							left: 0,
							right: 0,
							top: 148,
							textAlign: 'center',
							color: PAPER,
							opacity: Math.min(1, progress),
							translate: `0px ${(1 - progress) * (isCall ? 40 : -40)}px`,
							scale: isCall ? 1 + beat ** 4 * 0.025 : 1,
							textShadow: '0 3px 22px rgba(4, 5, 13, .75)',
						}}
					>
						<div
							style={{
								fontFamily: SANS,
								fontWeight: 860,
								fontStretch: '92%',
								fontSize: 70,
								lineHeight: '78px',
								letterSpacing: '-0.025em',
							}}
						>
							{first}
						</div>
						<div
							style={{
								fontFamily: SERIF,
								fontSize: 74,
								lineHeight: '78px',
								letterSpacing: '-0.01em',
								color: highlightColor,
							}}
						>
							{second}
						</div>
					</div>
				);
			})}
		</Laptop>
	);
};

export const Room: React.FC<{readonly frame: number}> = ({frame}) => {
	// The camera only blurs while it flies to the page and back
	const isFlying =
		(frame > REWIND_START + 6 && frame < REEL_START + 24) ||
		(frame > EXPORT_START - 14 && frame < EXPORT_START + 16);

	return (
		<Exposures frame={frame} samples={isFlying ? 8 : 1}>
			{(time) => <Shot frame={time} detail={isFlying ? 1 : 2} />}
		</Exposures>
	);
};
