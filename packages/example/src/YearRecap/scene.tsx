import {createContext, useContext} from 'react';
import {Easing, interpolate} from 'remotion';
import type {SceneId, SceneTiming} from './timing';

export type SceneClock = {
	readonly scene: SceneTiming;
	readonly index: number;
	// Frames since the page took over
	readonly n: number;
	readonly duration: number;
	// 0 = blank page, 1 = everything is in place. Null once the page is done.
	readonly build: number | null;
};

export const SceneContext = createContext<SceneClock | null>(null);

export const useScene = () => {
	const clock = useContext(SceneContext);
	if (!clock) {
		throw new Error('useScene() can only be used on a page of the reel');
	}

	return clock;
};

type Piece = {
	// left, top, width, height on the 540 x 960 page
	readonly box: readonly [number, number, number, number];
	// From where the cursor drags it into place
	readonly from: readonly [number, number];
};

// The parts of each page that the months drag into place while they are editing
export const PIECES: Record<SceneId, readonly Piece[]> = {
	months: [
		{box: [26, 588, 250, 130], from: [340, 60]},
		{box: [26, 726, 470, 160], from: [260, 120]},
		{box: [104, 88, 332, 420], from: [420, -200]},
	],
	flew: [
		{box: [26, 70, 340, 130], from: [320, 40]},
		{box: [26, 716, 470, 180], from: [-60, 230]},
		{box: [60, 300, 420, 330], from: [430, -260]},
	],
	villain: [
		{box: [26, 70, 190, 130], from: [380, 20]},
		{box: [26, 190, 470, 220], from: [300, -60]},
		{box: [16, 400, 500, 520], from: [420, 260]},
	],
	hero: [
		{box: [26, 70, 190, 130], from: [360, 40]},
		{box: [26, 190, 470, 220], from: [320, 160]},
		{box: [10, 450, 500, 400], from: [440, 240]},
	],
	cut: [
		{box: [26, 70, 190, 130], from: [360, 30]},
		{box: [26, 330, 470, 240], from: [280, 220]},
		{box: [50, 430, 410, 150], from: [430, 60]},
	],
	present: [
		{box: [26, 70, 190, 130], from: [360, 20]},
		{box: [26, 200, 470, 150], from: [330, -80]},
		{box: [90, 420, 350, 420], from: [420, 220]},
	],
	people: [
		{box: [26, 50, 190, 80], from: [360, -10]},
		{box: [26, 112, 300, 100], from: [300, 160]},
		{box: [28, 222, 476, 620], from: [430, 120]},
	],
	breathe: [
		{box: [180, 690, 180, 70], from: [300, 60]},
		{box: [40, 740, 440, 130], from: [260, 120]},
		{box: [0, 60, 500, 600], from: [420, -160]},
	],
	countdown: [
		{box: [30, 90, 470, 780], from: [420, 60]},
		{box: [30, 90, 470, 780], from: [420, 60]},
		{box: [30, 90, 470, 780], from: [420, 60]},
	],
	newYear: [
		{box: [26, 60, 230, 130], from: [360, 0]},
		{box: [26, 190, 470, 600], from: [400, 120]},
		{box: [260, 420, 240, 480], from: [380, 260]},
	],
	outro: [
		{box: [26, 60, 430, 110], from: [320, 0]},
		{box: [26, 160, 470, 180], from: [360, 60]},
		{box: [26, 440, 470, 120], from: [420, 180]},
	],
};

export const getPieceProgress = (build: number, piece: number) =>
	interpolate(build, [piece * 0.14, piece * 0.14 + 0.45], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: Easing.bezier(0.3, 0.7, 0.2, 1),
	});

export const Piece: React.FC<{
	readonly index: number;
	readonly children: React.ReactNode;
}> = ({index, children}) => {
	const {scene, build} = useScene();
	const left = build === null ? 0 : 1 - getPieceProgress(build, index);
	const [x, y] = PIECES[scene.id][index].from;

	return (
		<div
			style={{
				position: 'absolute',
				inset: 0,
				translate: `${x * left}px ${y * left}px`,
				opacity: left === 1 ? 0 : 1 - left * 0.25,
			}}
		>
			{children}
		</div>
	);
};
