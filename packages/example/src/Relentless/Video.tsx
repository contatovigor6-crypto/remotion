import React from 'react';
import {useVideoConfig} from 'remotion';
import {useContent} from './content';
import {Dare} from './Dare';
import {Button, Escape, Nudge, Or} from './Ending';
import {Flash, shakeAt} from './fx';
import {Machine} from './Machine';
import {Pain} from './Pain';
import {Problem} from './Problem';
import {Question, Reveal} from './Reveal';
import {Hunger, Laziness, Roach, Sleep} from './Rivals';
import {Mercy, Pause, Windings} from './Rules';
import {Scoreboard} from './Scoreboard';
import {Power, Quiet, Strike} from './Strike';
import {CUTS, HITS} from './timing';

// The part of the 9:16 picture that the shorter 4:5 version shows
const FEED_TOP = 285;

const OPENINGS = {dare: Dare, pain: Pain, machine: Machine};

const SCENES: readonly {
	readonly from: number;
	readonly Scene: React.FC<{readonly frame: number}>;
}[] = [
	{from: CUTS.problem, Scene: Problem},
	{from: CUTS.quiet, Scene: Quiet},
	{from: CUTS.strike, Scene: Strike},
	{from: CUTS.power, Scene: Power},
	{from: CUTS.pause, Scene: Pause},
	{from: CUTS.mercy, Scene: Mercy},
	{from: CUTS.windings, Scene: Windings},
	{from: CUTS.hunger, Scene: Hunger},
	{from: CUTS.sleep, Scene: Sleep},
	{from: CUTS.laziness, Scene: Laziness},
	{from: CUTS.roach, Scene: Roach},
	{from: CUTS.escape, Scene: Escape},
	{from: CUTS.question, Scene: Question},
	{from: CUTS.reveal, Scene: Reveal},
	{from: CUTS.nudge, Scene: Nudge},
	{from: CUTS.button, Scene: Button},
	{from: CUTS.or, Scene: Or},
];

export const Video: React.FC<{readonly frame: number}> = ({frame}) => {
	const {opening, colors} = useContent();
	const {height} = useVideoConfig();
	const hits = HITS[opening];
	const shake = shakeAt(frame, hits);
	const Scene =
		SCENES.filter(({from}) => frame >= from).at(-1)?.Scene ?? OPENINGS[opening];

	return (
		<div
			style={{
				position: 'absolute',
				inset: 0,
				overflow: 'hidden',
				backgroundColor: colors.ink,
			}}
		>
			<div
				style={{
					position: 'absolute',
					left: 0,
					top: height === 1920 ? 0 : -FEED_TOP,
					width: 1080,
					height: 1920,
				}}
			>
				<div
					style={{
						position: 'absolute',
						inset: 0,
						transformOrigin: '540px 860px',
						transform: `translate(${shake.x}px, ${shake.y}px) rotate(${shake.angle}deg) scale(${shake.zoom})`,
					}}
				>
					<Scene frame={frame} />
				</div>
				<Scoreboard frame={frame} />
				<Flash frame={frame} hits={hits} />
			</div>
		</div>
	);
};
