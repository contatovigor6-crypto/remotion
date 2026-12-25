import React from 'react';
import {interpolate, random} from 'remotion';
import {MONO, SANS} from '../YearRecap/fonts';
import {SCREEN_HEIGHT, SCREEN_WIDTH} from '../YearRecap/Laptop';
import {INK, PAPER} from '../YearRecap/palette';
import {useContent} from './content';
import {BEAT} from './timing';

// Where the page is on the screen. It has half the size of the video.
export const STAGE = {left: 28, top: 92, width: 540, height: 960};

const PANEL: React.CSSProperties = {
	position: 'absolute',
	borderRadius: 18,
	backgroundColor: '#232748',
	overflow: 'hidden',
};

// The video editor on the laptop
export const Screen: React.FC<{
	readonly frame: number;
	readonly fileName: string;
	readonly page: React.ReactNode;
	readonly children: React.ReactNode;
}> = ({frame, fileName, page, children}) => {
	const {ingredients, colors} = useContent();
	const tints = [PAPER, colors.mint, colors.yellow, colors.orange, colors.pink];
	const playhead = (frame % 192) / 192;
	const beat = frame / BEAT;

	return (
		<div
			style={{
				position: 'absolute',
				left: 0,
				top: 0,
				width: SCREEN_WIDTH,
				height: SCREEN_HEIGHT,
				overflow: 'hidden',
				backgroundColor: '#171a33',
				color: PAPER,
				fontFamily: SANS,
			}}
		>
			<div
				style={{
					position: 'absolute',
					left: 28,
					right: 28,
					top: 0,
					height: 76,
					display: 'flex',
					alignItems: 'center',
					gap: 14,
				}}
			>
				{[colors.orange, colors.yellow, colors.mint].map((color) => (
					<div
						key={color}
						style={{
							width: 20,
							height: 20,
							borderRadius: 10,
							backgroundColor: color,
						}}
					/>
				))}
				<div
					style={{
						marginLeft: 24,
						fontFamily: MONO,
						fontWeight: 600,
						fontSize: 24,
					}}
				>
					{fileName}
				</div>
				<div style={{flex: 1}} />
				<div
					style={{
						width: 0,
						height: 0,
						borderLeft: `22px solid ${colors.yellow}`,
						borderTop: '14px solid transparent',
						borderBottom: '14px solid transparent',
					}}
				/>
				<div style={{fontFamily: MONO, fontWeight: 600, fontSize: 24}}>
					00:{String(Math.floor(frame / 30) % 60).padStart(2, '0')}:
					{String(Math.floor(frame) % 30).padStart(2, '0')}
				</div>
			</div>

			<div
				style={{
					position: 'absolute',
					...STAGE,
					overflow: 'hidden',
				}}
			>
				<div
					style={{
						position: 'relative',
						width: STAGE.width * 2,
						height: STAGE.height * 2,
						zoom: 0.5,
					}}
				>
					{page}
				</div>
			</div>

			<div style={{...PANEL, left: 596, top: 92, width: 520, height: 560}}>
				{[...ingredients].reverse().map((name, row) => {
					const tint = tints[4 - row];

					return (
						<div
							key={name}
							style={{
								position: 'absolute',
								left: 18,
								right: 18,
								top: 18 + row * 106,
								height: 94,
								borderRadius: 14,
								backgroundColor: '#31365f',
								display: 'flex',
								alignItems: 'center',
								gap: 24,
								paddingLeft: 22,
								fontWeight: 720,
								fontSize: 38,
							}}
						>
							<div
								style={{
									width: 50,
									height: 50,
									borderRadius: 12,
									backgroundColor: tint,
								}}
							/>
							{name}
							<div style={{flex: 1}} />
							<div
								style={{
									display: 'flex',
									alignItems: 'center',
									gap: 6,
									marginRight: 24,
								}}
							>
								{[0, 1, 2, 3, 4].map((bar) => (
									<div
										key={bar}
										style={{
											width: 8,
											height:
												14 +
												40 *
													Math.abs(
														Math.sin(beat * 1.7 + bar * 1.3 + row * 2.1),
													),
											borderRadius: 4,
											backgroundColor: tint,
										}}
									/>
								))}
							</div>
						</div>
					);
				})}
			</div>

			<div style={{...PANEL, left: 1144, top: 92, width: 556, height: 560}}>
				<svg width={556} height={400} viewBox="0 0 556 400" fill="none">
					{[1, 2, 3, 4].map((line) => (
						<path
							key={line}
							d={`M40 ${line * 80}H516M${40 + line * 95} 40V360`}
							stroke="#3a4070"
							strokeWidth={3}
						/>
					))}
					<path
						d="M40 350C200 350 190 60 330 60S420 110 516 100"
						stroke={colors.yellow}
						strokeWidth={9}
						strokeLinecap="round"
					/>
					{[
						[40, 350],
						[516, 100],
					].map(([x, y]) => (
						<rect
							key={x}
							x={x - 13}
							y={y - 13}
							width={26}
							height={26}
							fill={PAPER}
							transform={`rotate(45 ${x} ${y})`}
						/>
					))}
				</svg>
				<div
					style={{
						position: 'absolute',
						left: 30,
						right: 30,
						bottom: 30,
						display: 'flex',
						justifyContent: 'space-between',
					}}
				>
					{Object.values(colors).map((color) => (
						<div
							key={color}
							style={{
								width: 72,
								height: 72,
								borderRadius: 36,
								backgroundColor: color,
							}}
						/>
					))}
				</div>
			</div>

			<div style={{...PANEL, left: 596, top: 676, width: 1104, height: 376}}>
				{tints.map((tint, track) =>
					new Array(7).fill(true).map((_, clip) => {
						const left = 26 + clip * 152;

						return (
							<div
								key={`${track}-${clip}`}
								style={{
									position: 'absolute',
									left: left + random(`clip${track}${clip}`) * 26,
									top: 26 + track * 66,
									width: 82 + random(`width${track}${clip}`) * 50,
									height: 54,
									borderRadius: 10,
									backgroundColor: tint,
									opacity: 0.92,
								}}
							/>
						);
					}),
				)}
				<div
					style={{
						position: 'absolute',
						left: interpolate(playhead, [0, 1], [26, 1074]),
						top: 0,
						bottom: 0,
						width: 6,
						backgroundColor: '#fff',
						boxShadow: `0 0 0 3px ${INK}`,
					}}
				/>
			</div>
			{children}
		</div>
	);
};
