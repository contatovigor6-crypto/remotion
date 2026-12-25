import React from 'react';
import {PAPER} from './palette';
import {Pointer} from './Pointer';
import {MONTHS} from './timing';

// The cursor of a month wears a party hat
export const MonthCursor: React.FC<{
	readonly month: number;
	readonly x: number;
	readonly y: number;
	readonly scale: number;
	readonly opacity: number;
}> = ({month, x, y, scale, opacity}) => {
	const {name, color} = MONTHS[month];

	return (
		<Pointer
			label={name}
			color={color}
			x={x}
			y={y}
			scale={scale}
			opacity={opacity}
		>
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
		</Pointer>
	);
};
