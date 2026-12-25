import React from 'react';
import {SANS} from '../YearRecap/fonts';
import {fall} from './fx';
import type {Box} from './letters';
import {Word} from './letters';

// A word that drops onto the page at full speed
export const Stamp: React.FC<{
	readonly frame: number;
	readonly at: number;
	readonly text: string;
	readonly box: Box;
	readonly color: string;
	readonly outline: string | null;
	readonly from: number;
}> = ({frame, at, text, box, color, outline, from}) => {
	const x = box.left + box.width / 2;
	const y = box.top + box.height / 2;
	return frame < at - 2 ? null : (
		<g
			transform={`translate(${x} ${y}) scale(${1 + from * fall(frame, at, 3)}) translate(${-x} ${-y})`}
		>
			<Word
				text={text}
				box={box}
				color={color}
				outline={outline === null ? null : {color: outline, width: 24}}
				block={outline === null ? null : {color: outline, x: 12, y: 16}}
				warp={null}
				pose={null}
			/>
		</g>
	);
};

// Plain text on a white strip, which slides in from one side
export const Strip: React.FC<{
	readonly frame: number;
	readonly at: number;
	readonly side: -1 | 1;
	readonly text: string;
	readonly top: number;
	readonly height: number;
	readonly size: number;
	readonly angle: number;
	readonly color: string;
}> = ({frame, at, side, text, top, height, size, angle, color}) =>
	frame < at - 3 ? null : (
		<g
			transform={`translate(${side * 1300 * fall(frame, at, 4)} 0) rotate(${angle} 540 ${top + height / 2})`}
		>
			<rect x={-90} y={top} width={1260} height={height} fill="white" />
			<text
				x={540}
				y={top + height / 2 + 0.35 * size}
				textAnchor="middle"
				fontFamily={SANS}
				fontWeight={800}
				fontSize={size}
				fill={color}
			>
				{text}
			</text>
		</g>
	);
