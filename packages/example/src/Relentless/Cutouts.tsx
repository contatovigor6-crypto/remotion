import React from 'react';
import {Img, staticFile} from 'remotion';

export const Cutout: React.FC<{
	readonly name: string;
	// The corner or the point given by the anchor, in pixels
	readonly x: number;
	readonly y: number;
	readonly width: number;
	// Which part of the picture lies on that point and is the center of all turns
	readonly anchor: readonly [number, number];
	readonly transform: string | null;
	readonly style: React.CSSProperties | null;
}> = ({name, x, y, width, anchor, transform, style}) => (
	<Img
		src={staticFile(`relentless/${name}.webp`)}
		style={{
			position: 'absolute',
			left: x,
			top: y,
			width,
			height: 'auto',
			maxWidth: 'none',
			transformOrigin: `${anchor[0] * 100}% ${anchor[1] * 100}%`,
			transform: `translate(${-anchor[0] * 100}%, ${-anchor[1] * 100}%) ${transform ?? ''}`,
			...style,
		}}
	/>
);

const FINGERTIP = [0.225, 0.004] as const;

// The finger of whoever is watching. The point is where it touches the screen.
export const Finger: React.FC<{
	readonly x: number;
	readonly y: number;
	readonly angle: number;
	readonly scale: number;
	// 1 for unharmed, less for squashed
	readonly height: number;
	readonly isBandaged: boolean;
}> = ({x, y, angle, scale, height, isBandaged}) => (
	<Cutout
		name={isBandaged ? 'finger-bandaged' : 'finger'}
		x={x}
		y={y}
		width={640 * scale}
		anchor={FINGERTIP}
		transform={`rotate(${angle}deg) scale(${1 + (1 - height) * 0.5}, ${height})`}
		style={null}
	/>
);

// Comes down from above. The point is where the spikes hit.
export const Fist: React.FC<{
	readonly x: number;
	readonly y: number;
	readonly angle: number;
	readonly scale: number;
}> = ({x, y, angle, scale}) => (
	<Cutout
		name="fist-down"
		x={x}
		y={y}
		width={600 * scale}
		anchor={[0.55, 0.985]}
		transform={`rotate(${angle}deg)`}
		style={null}
	/>
);

// A light burns behind the holes of the mask. All parts of its width.
const HOLES = [
	{x: 0.311, y: 0.48, width: 0.15, height: 0.15},
	{x: 0.736, y: 0.485, width: 0.145, height: 0.145},
	{x: 0.509, y: 0.909, width: 0.47, height: 0.12},
];

// The point is the middle of its upper edge
export const Mask: React.FC<{
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly color: string;
	// How bright the light is, from 0 to 1
	readonly glow: number;
}> = ({x, y, width, color, glow}) => (
	<>
		{HOLES.map((hole) => (
			<div
				key={hole.x}
				style={{
					position: 'absolute',
					left: x + (hole.x - hole.width / 2 - 0.5) * width,
					top: y + (hole.y - hole.height / 2) * width,
					width: hole.width * width,
					height: hole.height * width,
					background: `radial-gradient(closest-side, white ${26 * glow}%, ${color} ${40 + 40 * glow}%, #0b0b0d 100%)`,
				}}
			/>
		))}
		<Cutout
			name="mask"
			x={x}
			y={y}
			width={width}
			anchor={[0.5, 0]}
			transform={null}
			style={null}
		/>
	</>
);
