import {noise2D} from '@remotion/noise';
import React from 'react';
import {
	Easing,
	interpolate,
	interpolateColors,
	random,
	staticFile,
} from 'remotion';
import type {Pose} from './camera';
import {
	CANVAS_HEIGHT,
	CANVAS_WIDTH,
	getHomography,
	getScreenPlane,
	getView,
	invert,
	KEYBOARD_PLANE,
	multiply,
	project,
	toMatrix3d,
} from './camera';
import {useContent} from './content';
import {
	Editor,
	EDITOR_HEIGHT,
	EDITOR_WIDTH,
	EXPORT_START,
	getReelFrame,
	useSceneColors,
} from './Editor';
import {SANS, SERIF} from './fonts';
import {PAPER} from './palette';
import {clamp} from './parts';
import {
	BEAT,
	getSceneIndex,
	MONTHS,
	REEL_START,
	REWIND_START,
	SCENES,
	VIDEO_DURATION,
} from './timing';

// The camera from which the images of the laptop were rendered
const WIDE: Pose = {
	position: [-12, -33.5, 21.5],
	target: [11.6, 1, 10.3],
	roll: 4,
};

// Close to the page
const CLOSE: Pose = {
	position: [3.4, -20.2, 13.6],
	target: [5.75, 1.3, 12.75],
	roll: 1.2,
};

// The images of the laptop are a bit larger than the canvas on every side
const OVERSCAN = 30;
const IMAGE_WIDTH = CANVAS_WIDTH + OVERSCAN * 2;
const IMAGE_HEIGHT = CANVAS_HEIGHT + OVERSCAN * 2;

const SCREEN_PLANE = getScreenPlane(EDITOR_WIDTH, EDITOR_HEIGHT);
const WIDE_VIEW = getView(WIDE);

// The hinge splits every image into two flat parts, which move on their own
const HINGE = [KEYBOARD_PLANE.origin, [34.46, 0, 0] as const].map((point) =>
	project(WIDE_VIEW, point),
);
const getHingeY = (x: number) =>
	OVERSCAN +
	HINGE[0].y +
	((x - OVERSCAN - HINGE[0].x) * (HINGE[1].y - HINGE[0].y)) /
		(HINGE[1].x - HINGE[0].x);

const PARTS = [
	{
		name: 'lid',
		plane: SCREEN_PLANE,
		clipPath: `polygon(0 0, 100% 0, 100% ${getHingeY(IMAGE_WIDTH) + 1}px, 0 ${getHingeY(0) + 1}px)`,
	},
	{
		name: 'keyboard',
		plane: KEYBOARD_PLANE,
		clipPath: `polygon(0 ${getHingeY(0)}px, 100% ${getHingeY(IMAGE_WIDTH)}px, 100% 100%, 0 100%)`,
	},
];

const LAPTOP_IMAGE = `url(${staticFile('year-recap/laptop.webp')})`;
const PAGE_LIGHT_IMAGE = `url(${staticFile('year-recap/laptop-page-light.webp')})`;
const EDITOR_LIGHT_IMAGE = `url(${staticFile('year-recap/laptop-editor-light.webp')})`;

// Three strings of party lights hang behind the laptop, far out of focus
const LIGHTS = [0, 1, 2].flatMap((string) =>
	new Array(17).fill(true).map((_, index) => {
		const x = -95 + index * 14 + random(`lightX${string}${index}`) * 5;
		const sag = ((index % 8) - 4) ** 2 * 0.9;

		return {
			key: `${string}-${index}`,
			point: [
				x,
				78 + string * 34,
				26 + string * 25 + sag + random(`lightZ${string}${index}`) * 3,
			] as const,
			radius: 1.9 + random(`lightR${string}${index}`) * 1.3,
			color:
				index % 4 === 3
					? MONTHS[(index * 5 + string) % 12].color
					: ['#FFB65C', '#FFC978', '#FF9D45'][(index + string) % 3],
			phase: random(`lightP${string}${index}`) * 20,
		};
	}),
);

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
	// The editor is laid out this much larger than it is, so that the text stays
	// sharp in the close-up
	readonly detail: number;
}> = ({frame, detail}) => {
	const {caption, callToAction, highlightColor} = useContent();
	const sceneColors = useSceneColors();
	const view = getView(getPose(frame));
	const editorMatrix = getHomography(view, SCREEN_PLANE);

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
		<div
			style={{
				position: 'absolute',
				inset: 0,
				overflow: 'hidden',
				background:
					'radial-gradient(120% 60% at 70% 22%, #2a1d33 0%, #131226 45%, #080915 100%)',
			}}
		>
			{LIGHTS.map(({key, point, radius, color, phase}) => {
				const {x, y, scale} = project(view, point);
				const size = radius * scale * 2;
				const twinkle = 0.62 + 0.38 * Math.sin(frame / 9 + phase);

				return x < -size || x > CANVAS_WIDTH + size || y < -size ? null : (
					<div
						key={key}
						style={{
							position: 'absolute',
							left: x - size / 2,
							top: y - size / 2,
							width: size,
							height: size,
							borderRadius: size,
							opacity: 0.62 * twinkle,
							background: `radial-gradient(circle, ${color}88 0%, ${color}99 58%, ${color}ee 66%, ${color}00 71%)`,
							mixBlendMode: 'screen',
						}}
					/>
				);
			})}

			{[
				{key: 'laptop', image: LAPTOP_IMAGE, isLight: false, color: ''},
				{
					key: 'editor-light',
					image: EDITOR_LIGHT_IMAGE,
					isLight: true,
					color: null,
				},
				{
					key: 'page-light',
					image: PAGE_LIGHT_IMAGE,
					isLight: true,
					color: pageLight,
				},
			].flatMap(({key, image, isLight, color}) =>
				PARTS.map(({name, plane, clipPath}) => (
					<div
						key={`${key}-${name}`}
						style={{
							position: 'absolute',
							left: 0,
							top: 0,
							width: IMAGE_WIDTH,
							height: IMAGE_HEIGHT,
							clipPath,
							transformOrigin: '0 0',
							transform: toMatrix3d(
								multiply(
									multiply(
										getHomography(view, plane),
										invert(getHomography(WIDE_VIEW, plane)),
									),
									[1, 0, -OVERSCAN, 0, 1, -OVERSCAN, 0, 0, 1],
								),
							),
							mixBlendMode: isLight ? 'screen' : 'normal',
							opacity: key === 'page-light' ? 0.8 * firework : 1,
							...(color
								? {
										backgroundColor: color,
										maskImage: image,
										maskSize: '100% 100%',
									}
								: {
										backgroundImage: image,
										backgroundSize: '100% 100%',
									}),
						}}
					/>
				)),
			)}

			<div
				style={{
					position: 'absolute',
					left: 0,
					top: 0,
					width: EDITOR_WIDTH * detail,
					height: EDITOR_HEIGHT * detail,
					transformOrigin: '0 0',
					transform: toMatrix3d(
						multiply(editorMatrix, [
							1 / detail,
							0,
							0,
							0,
							1 / detail,
							0,
							0,
							0,
							1,
						]),
					),
				}}
			>
				<div
					style={{
						position: 'relative',
						width: EDITOR_WIDTH,
						height: EDITOR_HEIGHT,
						zoom: detail,
					}}
				>
					<Editor frame={frame} />
					<div
						style={{
							position: 'absolute',
							inset: 0,
							background:
								'linear-gradient(112deg, rgba(255, 214, 170, .1) 0%, rgba(255, 214, 170, .02) 26%, transparent 40%, rgba(150, 170, 255, .05) 72%, rgba(150, 170, 255, .1) 100%)',
						}}
					/>
				</div>
			</div>

			<div
				style={{
					position: 'absolute',
					inset: 0,
					background:
						'linear-gradient(rgba(8, 9, 21, .86) 0%, rgba(8, 9, 21, .55) 13%, transparent 21%), radial-gradient(90% 74% at 50% 52%, transparent 62%, rgba(4, 5, 13, .62) 100%)',
				}}
			/>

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
		</div>
	);
};

// The camera only blurs while it flies to the page and back
const BLUR_SAMPLES = 8;
const SHUTTER = 0.5;

export const Room: React.FC<{readonly frame: number}> = ({frame}) => {
	const isFlying =
		(frame > REWIND_START + 6 && frame < REEL_START + 24) ||
		(frame > EXPORT_START - 14 && frame < EXPORT_START + 16);
	const samples = isFlying ? BLUR_SAMPLES : 1;

	// Every layer is weighted so that the stack is the average of all samples
	return new Array(samples).fill(true).map((_, sample) => (
		<div
			key={sample}
			style={{position: 'absolute', inset: 0, opacity: 1 / (sample + 1)}}
		>
			<Shot
				frame={
					isFlying ? frame + ((sample + 0.5) / samples - 0.5) * SHUTTER : frame
				}
				detail={isFlying ? 1 : 2}
			/>
		</div>
	));
};
