import React from 'react';
import {SANS} from './fonts';
import {INK, PAPER} from './palette';

// A multiplayer cursor with a name tag. (x, y) is the tip of the arrow.
export const Pointer: React.FC<{
	readonly label: string;
	readonly color: string;
	readonly x: number;
	readonly y: number;
	readonly scale: number;
	readonly opacity: number;
	// Attached to the name tag
	readonly children: React.ReactNode;
}> = ({label, color, x, y, scale, opacity, children}) => (
	<div
		style={{
			position: 'absolute',
			left: x,
			top: y,
			scale,
			transformOrigin: '0px 0px',
			opacity,
		}}
	>
		<svg
			width={30}
			height={34}
			viewBox="-3 -3 30 34"
			style={{
				position: 'absolute',
				left: -3,
				top: -3,
				overflow: 'visible',
				filter: 'drop-shadow(0 2px 3px rgba(0, 0, 0, .35))',
			}}
		>
			<path
				d="M1.5 1.5L22 10.5C23.6 11.2 23.5 13.4 21.9 13.9L14 16.6L10.4 24.4C9.7 26 7.4 25.8 7 24.1L0.4 3Z"
				fill={color}
				stroke={PAPER}
				strokeWidth={2.4}
				strokeLinejoin="round"
			/>
		</svg>
		<div
			style={{
				position: 'absolute',
				left: 18,
				top: 24,
				height: 27,
				padding: '0 12px',
				borderRadius: 14,
				backgroundColor: color,
				color: INK,
				fontFamily: SANS,
				fontWeight: 760,
				fontSize: 16.5,
				lineHeight: '25.5px',
				whiteSpace: 'nowrap',
				boxShadow: '0 3px 7px rgba(0, 0, 0, .3)',
			}}
		>
			{label}
			{children}
		</div>
	</div>
);
