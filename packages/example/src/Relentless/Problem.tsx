import React from 'react';
import {Easing, random} from 'remotion';
import {SANS} from '../YearRecap/fonts';
import {useContent} from './content';
import {Finger} from './Cutouts';
import {ease, fall} from './fx';
import {Drawing, Word} from './letters';
import {BEAT, CUTS} from './timing';

// The words as they are spoken. The first one has an accent, which needs room
// below the scoreboard.
const LINES = [
	{at: 0, top: 482, height: 152, until: 28},
	{at: 18, top: 656, height: 240, until: 28},
	{at: 30, top: 446, height: 176, until: 99},
	{at: 45, top: 690, height: 236, until: 99},
];

const PAPERS = [
	['#f4d9d6', '#b98a86'],
	['#dfe6d3', '#95a081'],
	['#d9e3ee', '#8798ab'],
	['#efe3cd', '#ae9a75'],
	['#e4dcee', '#9a8cab'],
	['#d5e8e4', '#83a39d'],
];

const CARD_WIDTH = 640;
const CARD_HEIGHT = 520;

// Every beat, the finger flicks away another ad which begs to be seen
export const Problem: React.FC<{readonly frame: number}> = ({frame}) => {
	const {problem, beggars, colors} = useContent();
	const f = frame - CUTS.problem;
	const phase = ((f + 5) % BEAT) / BEAT;
	const stroke = ease(phase, [0.4, 0.75], [0, 1], Easing.out(Easing.quad));
	const rewind = ease(phase, [0.75, 1], [0, 1], Easing.inOut(Easing.quad));

	return (
		<div style={{position: 'absolute', inset: 0, backgroundColor: colors.blue}}>
			{beggars
				.map((text, index) => {
					const goes = index * BEAT + 2;
					const age = f - goes;
					const direction = index % 2 === 0 ? 1 : -1;
					const flight = Math.max(0, age);
					const isNext = age > -BEAT;
					const come = ease(
						age,
						[-BEAT, -BEAT + 5],
						[0, 1],
						Easing.out(Easing.cubic),
					);
					const [paper, print] = PAPERS[index % PAPERS.length];

					return !isNext || flight > 11 ? null : (
						<div
							key={text}
							style={{
								position: 'absolute',
								left: 540 - CARD_WIDTH / 2,
								top: 990,
								width: CARD_WIDTH,
								height: CARD_HEIGHT,
								boxSizing: 'border-box',
								padding: 50,
								borderRadius: 20,
								backgroundColor: paper,
								color: print,
								fontFamily: SANS,
								fontSize: 66,
								fontWeight: 500,
								lineHeight: '74px',
								transform: `translate(${direction * flight * 105}px, ${(1 - come) * 700 - flight * 150 + flight ** 2 * 3}px) rotate(${direction * flight * 11 + (random(text) - 0.5) * 9}deg) scale(${0.8 + 0.2 * come})`,
							}}
						>
							{text}
							<div
								style={{
									position: 'absolute',
									left: 50,
									bottom: 50,
									width: 250,
									height: 70,
									borderRadius: 35,
									backgroundColor: print,
									opacity: 0.45,
								}}
							/>
						</div>
					);
				})
				.reverse()}
			<Finger
				x={690 - 150 * Math.sin(stroke * 2) * (1 - rewind)}
				y={1400 - 330 * stroke * (1 - rewind)}
				angle={8 - 20 * stroke * (1 - rewind)}
				scale={1.12}
				height={1}
				isBandaged={false}
			/>
			<Drawing style={null}>
				{problem.map((line, index) => {
					const {at, top, height, until} = LINES[index];
					const size = 1 + 1.1 * fall(f, at, 3);
					return f < at - 2 || f >= until ? null : (
						<g
							key={line}
							transform={`translate(540 ${top + height / 2}) scale(${size}) translate(-540 ${-top - height / 2})`}
						>
							<Word
								text={line}
								box={{left: 75, top, width: 930, height}}
								color={index % 2 === 0 ? 'white' : colors.yellow}
								outline={{color: colors.ink, width: 22}}
								block={null}
								warp={null}
								pose={null}
							/>
						</g>
					);
				})}
			</Drawing>
		</div>
	);
};
