import React from 'react';
import {random, staticFile} from 'remotion';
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
import {MONTHS} from './timing';

// What is on the screen is laid out at this size
export const SCREEN_WIDTH = 1728;
export const SCREEN_HEIGHT = 1080;

// The camera from which the images of the laptop were rendered
export const WIDE: Pose = {
	position: [-12, -33.5, 21.5],
	target: [11.6, 1, 10.3],
	roll: 4,
};

// The images of the laptop are a bit larger than the canvas on every side
const OVERSCAN = 30;
const IMAGE_WIDTH = CANVAS_WIDTH + OVERSCAN * 2;
const IMAGE_HEIGHT = CANVAS_HEIGHT + OVERSCAN * 2;

export const SCREEN_PLANE = getScreenPlane(SCREEN_WIDTH, SCREEN_HEIGHT);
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

// The laptop in the dark room, with live content on its screen
export const Laptop: React.FC<{
	readonly pose: Pose;
	// In frames. The party lights twinkle with it.
	readonly time: number;
	// The screen is laid out this much larger than it is, so that the text stays
	// sharp in a close-up
	readonly detail: number;
	readonly screen: React.ReactNode;
	// The page on the screen lights up the room in its own color
	readonly pageLight: {readonly color: string; readonly opacity: number};
	// Opacity of the dark edges, which make a caption readable
	readonly shade: number;
	readonly children: React.ReactNode;
}> = ({pose, time, detail, screen, pageLight, shade, children}) => {
	const view = getView(pose);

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
				const twinkle = 0.62 + 0.38 * Math.sin(time / 9 + phase);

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
					color: pageLight.color,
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
							opacity: key === 'page-light' ? pageLight.opacity : 1,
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
					width: SCREEN_WIDTH * detail,
					height: SCREEN_HEIGHT * detail,
					transformOrigin: '0 0',
					transform: toMatrix3d(
						multiply(getHomography(view, SCREEN_PLANE), [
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
						width: SCREEN_WIDTH,
						height: SCREEN_HEIGHT,
						zoom: detail,
					}}
				>
					{screen}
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
					opacity: shade,
				}}
			/>

			{children}
		</div>
	);
};

const SHUTTER = 0.5;

// Motion blur: every layer is weighted so that the stack is the average of all
// samples
export const Exposures: React.FC<{
	readonly frame: number;
	readonly samples: number;
	readonly children: (time: number) => React.ReactNode;
}> = ({frame, samples, children}) =>
	new Array(samples).fill(true).map((_, sample) => (
		<div
			key={sample}
			style={{position: 'absolute', inset: 0, opacity: 1 / (sample + 1)}}
		>
			{children(
				samples === 1
					? frame
					: frame + ((sample + 0.5) / samples - 0.5) * SHUTTER,
			)}
		</div>
	));
