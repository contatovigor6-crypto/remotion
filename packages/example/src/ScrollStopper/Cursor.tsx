import React from 'react';
import {Easing, interpolate} from 'remotion';
import {clamp} from '../YearRecap/parts';
import {Pointer} from '../YearRecap/Pointer';

const POINTER_SCALE = 3.1;

export type PathPoint = readonly [frame: number, x: number, y: number];

// Follows a path and presses the button on the way
export const Cursor: React.FC<{
	readonly frame: number;
	readonly label: string;
	readonly color: string;
	readonly path: readonly PathPoint[];
	readonly clicks: readonly number[];
}> = ({frame, label, color, path, clicks}) => {
	if (frame < path[0][0] || frame > path[path.length - 1][0]) {
		return null;
	}

	const [x, y] = [1, 2].map((axis) =>
		interpolate(
			frame,
			path.map((point) => point[0]),
			path.map((point) => point[axis]),
			{...clamp, easing: Easing.bezier(0.5, 0, 0.2, 1)},
		),
	);
	const sinceClick = Math.min(
		...clicks.map((click) => (frame < click ? 99 : frame - click)),
	);

	return (
		<>
			{sinceClick < 12 ? (
				<div
					style={{
						position: 'absolute',
						left: x - 80,
						top: y - 80,
						width: 160,
						height: 160,
						borderRadius: 80,
						border: `9px solid ${color}`,
						scale: 0.3 + 1.1 * (1 - Math.exp(-sinceClick / 3.5)),
						opacity: 1 - sinceClick / 12,
					}}
				/>
			) : null}
			<Pointer
				label={label}
				color={color}
				x={x}
				y={y}
				scale={POINTER_SCALE * (1 - 0.2 * Math.exp(-sinceClick / 2))}
				opacity={1}
			>
				{null}
			</Pointer>
		</>
	);
};
