import {noise2D} from '@remotion/noise';
import React from 'react';
import {Easing, interpolate} from 'remotion';
import type {Pose} from '../YearRecap/camera';
import {getFacingPose} from '../YearRecap/camera';
import {SANS, SERIF} from '../YearRecap/fonts';
import {Exposures, Laptop, SCREEN_PLANE} from '../YearRecap/Laptop';
import {INK, PAPER} from '../YearRecap/palette';
import {clamp} from '../YearRecap/parts';
import {Pointer} from '../YearRecap/Pointer';
import {useContent} from './content';
import {CAP_HEIGHT, fitLetters, Letters} from './Letters';
import {Screen, STAGE} from './Screen';
import {BEAT, CUES, CUTS} from './timing';
import {Win} from './Win';

// The page fills the picture
const FULL = getFacingPose(SCREEN_PLANE, STAGE);

const DESK: Pose = {
	position: [-9.5, -32, 20.2],
	target: [10.8, 1, 11.9],
	roll: 3.4,
};

const getPose = (frame: number): Pose => {
	const away =
		interpolate(frame, [CUTS.desk, CUTS.desk + 34], [0, 1], {
			...clamp,
			easing: Easing.bezier(0.45, 0, 0.1, 1),
		}) -
		interpolate(frame, [CUTS.ads - 28, CUTS.ads], [0, 1], {
			...clamp,
			easing: Easing.bezier(0.6, 0, 0.7, 0.9),
		});
	const drift = interpolate(frame, [CUTS.desk, CUTS.ads], [-1, 1]);
	const sway = (seed: string, amount: number) =>
		noise2D(seed, frame / 46, 0) * amount * away;
	const mix = (from: number, to: number) => from + (to - from) * away;

	return {
		position: [
			mix(FULL.position[0], DESK.position[0] + drift * 1.4) + sway('x', 0.3),
			mix(FULL.position[1], DESK.position[1] + drift * 1.2) + sway('y', 0.2),
			mix(FULL.position[2], DESK.position[2]) + sway('z', 0.25),
		],
		target: [
			mix(FULL.target[0], DESK.target[0]),
			mix(FULL.target[1], DESK.target[1]),
			mix(FULL.target[2], DESK.target[2]),
		],
		roll: mix(FULL.roll, DESK.roll) + sway('roll', 0.4),
	};
};

// The same page in one brand after the other
const BrandPage: React.FC<{readonly frame: number}> = ({frame}) => {
	const {colors, yourBrand} = useContent();
	const look = Math.floor((frame - CUES.desk[4]) / 8);
	const [background, text, shape] = [
		[colors.orange, PAPER, colors.yellow],
		[colors.mint, INK, colors.blue],
		[colors.blue, colors.yellow, colors.pink],
		[colors.pink, '#4b1054', colors.orange],
		[INK, colors.mint, colors.violet],
		[colors.yellow, colors.blue, colors.orange],
	][((look % 6) + 6) % 6];
	const lines = yourBrand.map((line) => line.toUpperCase());
	const heights = lines.map(
		(line) => fitLetters(line, 860).fontSize * CAP_HEIGHT,
	);
	const since = (frame - CUES.desk[4]) % 8;

	return (
		<div
			style={{
				position: 'absolute',
				inset: 0,
				overflow: 'hidden',
				backgroundColor: background,
			}}
		>
			<div
				style={{
					position: 'absolute',
					left: [560, -240, 420, -160, 300, 640][((look % 6) + 6) % 6],
					top: [60, 120, 1080, 1180, -200, 1200][((look % 6) + 6) % 6],
					width: 820,
					height: 820,
					borderRadius: look % 2 === 0 ? 410 : 60,
					rotate: `${look * 24}deg`,
					backgroundColor: shape,
				}}
			/>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					scale: 1 + 0.05 * Math.exp(-since / 1.5),
				}}
			>
				{lines.map((line, row) => (
					<Letters
						key={line}
						text={line}
						left={110}
						width={860}
						ground={
							960 -
							(heights.reduce((sum, height) => sum + height, 0) + 76) / 2 +
							heights
								.slice(0, row + 1)
								.reduce((sum, height) => sum + height, 0) +
							row * 38
						}
						color={text}
						legs={0}
						crouch={0}
						energy={0}
						beat={0}
						getPose={null}
					/>
				))}
			</div>
			<div
				style={{
					position: 'absolute',
					inset: '250px 56px',
					border: `10px dashed ${text}`,
					borderRadius: 50,
				}}
			/>
		</div>
	);
};

const Shot: React.FC<{readonly frame: number; readonly detail: number}> = ({
	frame,
	detail,
}) => {
	const {colors, typography, color, motion, sound} = useContent();
	// All exposures of a frame show the same page
	const page = Math.round(frame);
	const beat = (page - CUTS.drop) / BEAT;
	const isBranded = page >= CUES.desk[4];
	const pageLight = isBranded
		? [
				colors.orange,
				colors.mint,
				colors.blue,
				colors.pink,
				colors.violet,
				colors.yellow,
			][Math.floor((page - CUES.desk[4]) / 8) % 6]
		: [colors.orange, colors.blue, colors.yellow, colors.pink][
				Math.floor(beat) % 4
			];
	const team = [
		{label: typography.name, tag: colors.pink, x: 470, y: 330},
		{label: color.name, tag: colors.mint, x: 520, y: 560},
		{label: motion.name, tag: colors.violet, x: 380, y: 760},
		{label: sound.name, tag: colors.orange, x: 500, y: 930},
	];

	return (
		<Laptop
			pose={getPose(frame)}
			time={frame}
			detail={detail}
			pageLight={{color: pageLight, opacity: 0.8}}
			shade={interpolate(
				frame,
				[CUTS.desk, CUTS.desk + 22, CUTS.ads - 18, CUTS.ads - 2],
				[0, 1, 1, 0],
				clamp,
			)}
			screen={
				<Screen
					frame={frame}
					fileName="sua_marca.mp4"
					page={isBranded ? <BrandPage frame={page} /> : <Win frame={page} />}
				>
					{team.map(({label, tag, x, y}, index) => {
						const arrive = interpolate(
							frame,
							[CUTS.desk + 14 + index * 4, CUTS.desk + 30 + index * 4],
							[0, 1],
							{...clamp, easing: Easing.bezier(0.2, 0.8, 0.2, 1)},
						);
						const leave = interpolate(
							frame,
							[CUTS.ads - 26, CUTS.ads - 12],
							[0, 1],
							{
								...clamp,
								easing: Easing.bezier(0.5, 0, 0.9, 0.5),
							},
						);

						return arrive === 0 ? null : (
							<Pointer
								key={label}
								label={label}
								color={tag}
								x={
									x +
									(1 - arrive + leave) * 900 +
									Math.sin(beat * 1.9 + index * 2) * 26
								}
								y={y + Math.cos(beat * 1.6 + index * 1.7) * 30}
								scale={2.3}
								opacity={1}
							>
								{null}
							</Pointer>
						);
					})}
				</Screen>
			}
		>
			{null}
		</Laptop>
	);
};

const Caption: React.FC<{readonly frame: number}> = ({frame}) => {
	const {imagine, colors} = useContent();
	const [first, second] = imagine.split('\n');
	const leave = interpolate(frame, [CUTS.ads - 24, CUTS.ads - 14], [0, 1], {
		...clamp,
		easing: Easing.bezier(0.5, 0, 0.9, 0.5),
	});

	return (
		<div
			style={{
				position: 'absolute',
				left: 0,
				right: 0,
				top: 176,
				textAlign: 'center',
				color: PAPER,
				opacity: 1 - leave,
				translate: `0px ${leave * -60}px`,
				textShadow: '0 3px 22px rgba(4, 5, 13, .75)',
			}}
		>
			{[first, second].map((line, row) => {
				const words = line.split(' ');
				const cues =
					row === 0
						? [CUES.desk[0], CUES.desk[1]]
						: [CUES.desk[2], CUES.desk[2] + 3, CUES.desk[3], CUES.desk[4]];

				return (
					<div
						key={line}
						style={{
							fontFamily: row === 0 ? SANS : SERIF,
							fontWeight: row === 0 ? 860 : 400,
							fontStretch: row === 0 ? '92%' : undefined,
							fontSize: row === 0 ? 96 : 146,
							lineHeight: row === 0 ? '104px' : '140px',
							letterSpacing: '-0.02em',
							color: row === 0 ? PAPER : colors.yellow,
						}}
					>
						{words.map((word, index) => (
							<span
								key={index}
								style={{
									opacity:
										frame < cues[Math.min(index, cues.length - 1)] ? 0 : 1,
								}}
							>
								{word}
								{index < words.length - 1 ? ' ' : ''}
							</span>
						))}
					</div>
				);
			})}
		</div>
	);
};

export const Desk: React.FC<{readonly frame: number}> = ({frame}) => {
	// The camera only blurs while it flies
	const isFlying =
		(frame > CUTS.desk && frame < CUTS.desk + 26) || frame > CUTS.ads - 26;

	return (
		<>
			<Exposures frame={frame} samples={isFlying ? 8 : 1}>
				{(time) => <Shot frame={time} detail={isFlying ? 1 : 2} />}
			</Exposures>
			<Caption frame={frame} />
		</>
	);
};
