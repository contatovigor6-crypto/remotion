import React from 'react';
import {SANS} from './fonts';
import {INK, PAPER} from './palette';
import {MONTHS} from './timing';

// A multiplayer cursor with a party hat. (x, y) is the tip of the arrow.
export const MonthCursor: React.FC<{
	readonly month: number;
	readonly x: number;
	readonly y: number;
	readonly scale: number;
	readonly opacity: number;
}> = ({month, x, y, scale, opacity}) => {
	const {name, color} = MONTHS[month];

	return (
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
				{name}
				<svg
					width={20}
					height={25}
					viewBox="0 0 40 50"
					style={{
						position: 'absolute',
						right: -4,
						top: -18,
						rotate: '18deg',
						overflow: 'visible',
					}}
				>
					<path d="M20 5L36 46C28 51 12 51 4 46Z" fill={PAPER} />
					<path
						d="M14.6 19L27 26.5L29 32L11.5 27ZM8.3 35L33 40.5L35 45L5.5 42Z"
						fill={color}
					/>
					<circle cx={20} cy={5} r={5.5} fill={color} stroke={PAPER} />
				</svg>
			</div>
		</div>
	);
};
