import {measureText} from '@remotion/layout-utils';
import React from 'react';
import {INK, PAPER} from '../YearRecap/palette';
import {DISPLAY} from './fonts';

// Measures of the font, for a font size of 1
export const CAP_HEIGHT = 0.859;
const BASELINE = 0.9236;
const TRACKING = 0.014;

// Where the legs grow out of a letter, as a part of its width
const HIPS: Record<string, readonly [number, number]> = {
	A: [0.15, 0.85],
	B: [0.24, 0.72],
	E: [0.22, 0.72],
	F: [0.16, 0.36],
	H: [0.22, 0.78],
	M: [0.14, 0.86],
	N: [0.22, 0.78],
	P: [0.17, 0.39],
	R: [0.22, 0.8],
	T: [0.41, 0.59],
	V: [0.43, 0.57],
	X: [0.17, 0.83],
	Y: [0.42, 0.58],
};

export const fitLetters = (text: string, width: number) => {
	const advances = text.split('').map(
		(letter) =>
			measureText({
				text: letter,
				fontFamily: DISPLAY,
				fontSize: 100,
				fontWeight: '400',
				letterSpacing: '0px',
			}).width / 100,
	);
	const total =
		advances.reduce((sum, advance) => sum + advance, 0) +
		TRACKING * (advances.length - 1);

	return {advances, fontSize: width / total};
};

type LetterPose = {
	readonly x: number;
	readonly y: number;
	readonly scaleY: number;
	readonly opacity: number;
};

// A line of big letters. Once they have legs, they can dance.
export const Letters: React.FC<{
	readonly text: string;
	readonly left: number;
	readonly width: number;
	// Where the letters stand: on their feet, or on the baseline without legs
	readonly ground: number;
	readonly color: string;
	// Length in pixels. 0 for no legs.
	readonly legs: number;
	// From 0 (upright) to 1 (deep squat)
	readonly crouch: number;
	// How wildly they dance, from 0 to 1, and to which beat
	readonly energy: number;
	readonly beat: number;
	readonly getPose: ((index: number) => LetterPose) | null;
}> = ({
	text,
	left,
	width,
	ground,
	color,
	legs,
	crouch,
	energy,
	beat,
	getPose,
}) => {
	const {advances, fontSize} = fitLetters(text, width);
	// The letters are down on the beat and up in between
	const bounce = Math.abs(Math.sin(Math.PI * beat));
	const bend = Math.max(crouch, energy * (1 - bounce));

	return text.split('').map((letter, index) => {
		const x =
			left +
			advances
				.slice(0, index)
				.reduce((sum, advance) => sum + (advance + TRACKING) * fontSize, 0);
		const letterWidth = advances[index] * fontSize;
		const pose = getPose?.(index) ?? {x: 0, y: 0, scaleY: 1, opacity: 1};

		if (letter === ' ' || pose.opacity === 0) {
			return null;
		}

		// Neighbors sway in opposite directions, and every third letter jumps
		const sway = Math.sin(Math.PI * (beat + (index % 2))) * energy;
		const hop =
			index % 3 === Math.floor(beat) % 3
				? bounce * energy * (legs * 0.6 + 14)
				: 0;
		const angle = (sway * 6 * Math.PI) / 180;
		const center = letterWidth / 2;
		const floor = ground + pose.y;
		const baseline = floor - legs * (1 - 0.42 * bend) - hop;
		const squash = energy * (1 - bounce) ** 4 * 0.09;

		return (
			<div
				key={index}
				style={{
					position: 'absolute',
					left: x + pose.x,
					top: 0,
					opacity: pose.opacity,
				}}
			>
				{legs > 1 && letter !== '.' ? (
					<svg
						width={1}
						height={1}
						style={{position: 'absolute', overflow: 'visible'}}
					>
						{(HIPS[letter.normalize('NFD')[0]] ?? [0.3, 0.7]).map(
							(part, side) => {
								const direction = side === 0 ? -1 : 1;
								const kick = Math.max(0, direction * sway);
								const offset = part * letterWidth - center;
								const hipX = center + offset * Math.cos(angle);
								const hipY =
									baseline + offset * Math.sin(angle) - fontSize * 0.03;
								const footX =
									part * letterWidth + direction * legs * (0.1 + 0.5 * kick);
								const footY = floor - hop - legs * 0.4 * kick;
								const ankleY = footY - legs * 0.16;
								// Both halves of the leg are equally long
								const reach = Math.hypot(footX - hipX, ankleY - hipY);
								const knee = Math.sqrt(
									Math.max(0, (legs * 0.56) ** 2 - (reach / 2) ** 2),
								);
								const kneeX = direction * knee * ((ankleY - hipY) / reach) * 2;
								const kneeY = -direction * knee * ((footX - hipX) / reach) * 2;

								return (
									<g key={part}>
										<path
											d={`M${hipX} ${hipY}Q${(hipX + footX) / 2 + kneeX} ${(hipY + ankleY) / 2 + kneeY} ${footX} ${ankleY}`}
											fill="none"
											stroke={color}
											strokeWidth={fontSize * 0.05}
											strokeLinecap="round"
										/>
										<path
											d="M-13 -21L9 -22C10 -13 17 -13 27 -10C36 -7 38 -2 37 4H-14C-16 -6 -15 -13 -13 -21Z"
											fill={PAPER}
											stroke={INK}
											strokeWidth={5}
											strokeLinejoin="round"
											transform={`translate(${footX} ${footY - legs * 0.045}) rotate(${-direction * kick * 24}) scale(${(direction * legs) / 88} ${legs / 88})`}
										/>
									</g>
								);
							},
						)}
					</svg>
				) : null}
				<div
					style={{
						position: 'absolute',
						left: 0,
						top: baseline - fontSize * BASELINE,
						fontFamily: DISPLAY,
						fontSize,
						lineHeight: 1,
						whiteSpace: 'pre',
						color,
						transformOrigin: `50% ${BASELINE * 100}%`,
						transform: `rotate(${angle}rad) scale(${1 + squash * 0.7}, ${pose.scaleY * (1 - squash)})`,
					}}
				>
					{letter}
				</div>
			</div>
		);
	});
};
