import React from 'react';
import {useContent} from './content';
import {Mask} from './Cutouts';
import {Dots, fall, pulse, Rays, recoil} from './fx';
import {Drawing, Word} from './letters';
import {Challenge} from './Pain';
import {BEAT} from './timing';

const TOP = 400;
const GAP = 26;

// When each line lands, and how tall all of the lines are from then on
const LANDINGS = [
	{at: -9, heights: [330]},
	{at: 39, heights: [206, 260]},
	{at: 60, heights: [138, 164, 216]},
	{at: 72, heights: [104, 104, 116, 300]},
];

// The first picture of opening C. Line after line comes down on the mask and
// takes room from the others, until frame 96.
export const Claim: React.FC<{readonly frame: number}> = ({frame}) => {
	const {machine, colors} = useContent();
	const latest = LANDINGS.filter(({at}) => frame >= at - 3).length - 1;
	const {at, heights} = LANDINGS[latest];
	const before = LANDINGS[Math.max(0, latest - 1)].heights;
	const progress = 1 - fall(frame, at, 3);
	const jolt = latest === 0 ? 0 : recoil(frame, at, 3);
	const beat = (frame % BEAT) / BEAT;
	// In the beginning, the first line pushes the mask, and the mask hits back
	const strikeBack = pulse(frame, 24);
	const fight = 150 * pulse(frame, 12) - 170 * strikeBack;
	const squeezed = heights
		.slice(0, latest)
		.map(
			(height, line) =>
				(before[line] + (height - before[line]) * progress) * (1 - 0.12 * jolt),
		);
	const taken = heights
		.slice(0, latest)
		.reduce((sum, height) => sum + 0.12 * jolt * height, 0);
	const sizes = [...squeezed, heights[latest] + taken + fight];
	const topOf = (line: number) =>
		TOP + sizes.slice(0, line).reduce((sum, height) => sum + height + GAP, 0);
	const bottom = topOf(latest) + (sizes[latest] + GAP) * progress;

	return (
		<div style={{position: 'absolute', inset: 0, backgroundColor: colors.ink}}>
			<Rays x={540} y={1240} angle={frame * 0.8} color="#1d1d24" count={18} />
			<Dots color={colors.pink} from={1050} />
			<Mask
				x={540}
				y={bottom - 44 + 50 * jolt}
				width={900 + 110 * strikeBack}
				color={colors.pink}
				glow={Math.min(1, Math.max(jolt, 0.3 + 0.7 * (1 - beat)))}
			/>
			<Drawing style={null}>
				{sizes.map((height, line) => {
					const top = topOf(line);
					const size = line === latest ? 1 + 1.4 * fall(frame, at, 3) : 1;
					return (
						<g
							key={machine[line]}
							transform={`translate(540 ${top + height / 2}) scale(${size}) translate(-540 ${-top - height / 2})`}
						>
							<Word
								text={machine[line]}
								box={{left: 75, top, width: 930, height}}
								color={line % 3 === 0 ? colors.yellow : 'white'}
								outline={{color: colors.ink, width: 26}}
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

// Opening C, frames 0 to 144
export const Machine: React.FC<{readonly frame: number}> = ({frame}) =>
	frame < 96 ? <Claim frame={frame} /> : <Challenge frame={frame} />;
