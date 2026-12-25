import React from 'react';
import {Easing, Img, interpolate, staticFile} from 'remotion';
import {SERIF} from '../YearRecap/fonts';
import {INK, PAPER} from '../YearRecap/palette';
import {clamp} from '../YearRecap/parts';
import {useContent} from './content';
import {Letters} from './Letters';
import {BEAT, CUES, CUTS} from './timing';

const BOOMBOX = {left: 130, top: 318, width: 820};
const SPEAKERS = [200, 777].map((x) => ({x, y: 663, radius: 152}));

// The music starts: everything moves to the beat
export const Win: React.FC<{readonly frame: number}> = ({frame}) => {
	const {colors, win} = useContent();
	const beat = (frame - CUTS.drop) / BEAT;
	const pulse = Math.exp(-(beat % 1) * 4.5);
	const [background, ring, text] = [
		[colors.orange, '#ff7a3a', INK],
		[colors.blue, '#4a58ff', PAPER],
		[colors.yellow, '#ffd75c', INK],
		[colors.pink, '#ffa9d0', INK],
	][Math.floor(beat) % 4];
	const scale = BOOMBOX.width / 1000;
	const boomboxIn = interpolate(frame, [CUES.win[1] - 1, 334], [0, 1], {
		...clamp,
		easing: Easing.bezier(0.25, 1.6, 0.4, 1),
	});

	return (
		<div
			style={{
				position: 'absolute',
				inset: 0,
				overflow: 'hidden',
				backgroundColor: background,
			}}
		>
			<svg
				width={1080}
				height={1920}
				style={{position: 'absolute', left: 0, top: 0}}
			>
				{new Array(9)
					.fill(true)
					.map((_, index) => ({
						index,
						radius: ((index + beat + pulse * 0.16) % 9) * 170,
					}))
					.sort((a, b) => b.radius - a.radius)
					.map(({index, radius}) => (
						<circle
							key={index}
							cx={540}
							cy={840}
							r={radius}
							fill={index % 2 === 0 ? ring : background}
						/>
					))}
			</svg>

			{frame < CUES.win[1] ? (
				<Letters
					text={win.before.toUpperCase()}
					left={60}
					width={960}
					ground={1130}
					color={text}
					legs={0}
					crouch={0}
					energy={0}
					beat={0}
					getPose={() => ({
						x: 0,
						y: 0,
						opacity: 1,
						scaleY: 1 + 0.5 * Math.exp(-(frame - CUTS.drop) / 1.5),
					})}
				/>
			) : (
				<>
					<div
						style={{
							position: 'absolute',
							left: 88,
							top: 236,
							fontFamily: SERIF,
							fontSize: 200,
							lineHeight: 1,
							letterSpacing: '-0.03em',
							color: text,
							rotate: `${-5 + pulse * 2}deg`,
						}}
					>
						{win.before}
					</div>
					<div
						style={{
							position: 'absolute',
							left: BOOMBOX.left,
							top: BOOMBOX.top,
							width: BOOMBOX.width,
							height: 875 * scale,
							transformOrigin: '50% 100%',
							scale: `${boomboxIn * (1 + pulse * 0.05)} ${boomboxIn * (1 - pulse * 0.07)}`,
							translate: `0px ${-46 * Math.abs(Math.sin(Math.PI * beat))}px`,
							rotate: `${Math.sin(Math.PI * beat) * 2.4}deg`,
						}}
					>
						<Img
							src={staticFile('scroll-stopper/boombox.webp')}
							style={{position: 'absolute', left: 0, top: 0, width: '100%'}}
						/>
						{SPEAKERS.map(({x, y, radius}) => (
							<Img
								key={x}
								src={staticFile('scroll-stopper/boombox.webp')}
								style={{
									position: 'absolute',
									left: 0,
									top: 0,
									width: '100%',
									clipPath: `circle(${radius * scale}px at ${x * scale}px ${y * scale}px)`,
									transformOrigin: `${x * scale}px ${y * scale}px`,
									scale: 1 + pulse * 0.13,
								}}
							/>
						))}
					</div>
					<Letters
						text={win.key.toUpperCase()}
						left={70}
						width={940}
						ground={1560}
						color={text}
						legs={118}
						crouch={0}
						energy={1}
						beat={beat}
						getPose={(index) => ({
							x: 0,
							y:
								900 *
								(1 -
									interpolate(
										frame - CUES.win[1] - index * 1.3,
										[-1, 7],
										[0, 1],
										{...clamp, easing: Easing.bezier(0.2, 1.4, 0.4, 1)},
									)),
							opacity: 1,
							scaleY: 1,
						})}
					/>
				</>
			)}
		</div>
	);
};
