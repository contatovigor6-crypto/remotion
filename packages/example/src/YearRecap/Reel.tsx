import React from 'react';
import {Easing, interpolate} from 'remotion';
import {MONO} from './fonts';
import {getTurnStyle, PAGES} from './Pages';
import {INK, PAPER} from './palette';
import {clamp} from './parts';
import {SceneContext} from './scene';
import type {Exit} from './timing';
import {
	getSceneDuration,
	getSceneIndex,
	MONTHS,
	REEL_DURATION,
	SCENES,
} from './timing';

// For how many frames two pages are visible at once, before and after the cut
const OVERLAP: Record<Exit, readonly [number, number]> = {
	flip: [6, 2],
	snip: [34, 8],
	iris: [7, 5],
	cut: [0, 0],
};

export const Reel: React.FC<{
	readonly frame: number;
	// While the months are still editing: how far the current page is.
	// Null once the reel plays.
	readonly build: number | null;
}> = ({frame, build}) => {
	const current = getSceneIndex(frame);
	const visible = SCENES.map((scene, index) => ({scene, index}))
		.filter(({scene, index}) => {
			if (index === current) {
				return true;
			}

			// Below a page that is cut open, the next one shines through
			if (build !== null) {
				return index === current + 1 && SCENES[current].exit === 'snip';
			}

			// The next page already lies below, the previous one is still on its way out
			const n = frame - scene.from;
			return index === current + 1
				? n >= -OVERLAP[SCENES[current].exit][0]
				: index === current - 1 &&
						n - getSceneDuration(index) < OVERLAP[scene.exit][1];
		})
		.reverse();
	const month = Math.min(
		MONTHS.length - 1,
		Math.floor((frame / REEL_DURATION) * MONTHS.length),
	);

	return (
		<div
			style={{
				position: 'absolute',
				inset: 0,
				overflow: 'hidden',
				backgroundColor: PAPER,
			}}
		>
			{visible.map(({scene, index}) => {
				const PageComponent = PAGES[scene.id];
				const duration = getSceneDuration(index);
				const n = frame - scene.from;
				const exit =
					build === null && scene.exit !== 'cut'
						? interpolate(
								n - duration,
								[-OVERLAP[scene.exit][0], OVERLAP[scene.exit][1]],
								[0, 1],
								clamp,
							)
						: 0;
				const isLeaving = exit > 0;
				const isBelow = index > visible[visible.length - 1].index;

				return (
					<SceneContext.Provider
						key={scene.id}
						value={{scene, index, n, duration, build}}
					>
						<div
							style={{
								position: 'absolute',
								inset: 0,
								isolation: 'isolate',
								...(isLeaving && scene.exit === 'flip'
									? getTurnStyle(Easing.in(Easing.poly(1.5))(exit))
									: null),
								...(isLeaving && scene.exit === 'iris'
									? {
											clipPath: `circle(${interpolate(
												exit,
												[0, 0.6],
												[640, 303],
												{...clamp, easing: Easing.bezier(0.5, 0, 0.3, 1)},
											)}px at 270px 400px)`,
											opacity: interpolate(exit, [0.6, 1], [1, 0], clamp),
										}
									: null),
							}}
						>
							<PageComponent />
							{isLeaving && scene.exit === 'flip' ? (
								<div
									style={{
										position: 'absolute',
										inset: 0,
										background: `linear-gradient(rgba(12, 14, 32, ${exit * 0.7}), rgba(255, 255, 255, ${exit * 0.25}))`,
									}}
								/>
							) : null}
							{isBelow && SCENES[index - 1].exit === 'flip' ? (
								<div
									style={{
										position: 'absolute',
										inset: 0,
										background:
											'linear-gradient(rgba(12, 14, 32, .6), rgba(12, 14, 32, .15))',
										opacity: interpolate(n, [-6, 2], [1, 0], clamp),
									}}
								/>
							) : null}
						</div>
					</SceneContext.Provider>
				);
			})}
			{MONTHS.map(({name, color}, index) => (
				<div
					key={name}
					style={{
						position: 'absolute',
						right: 0,
						top: 92 + index * 66,
						width: index === month ? 30 : 19,
						height: 60,
						borderRadius: '9px 0 0 9px',
						backgroundColor: color,
						boxShadow: '-2px 2px 5px rgba(12, 14, 32, .3)',
						fontFamily: MONO,
						fontWeight: 700,
						fontSize: index === month ? 17 : 11.5,
						lineHeight: `${index === month ? 28 : 18}px`,
						textAlign: 'center',
						writingMode: 'vertical-rl',
						color: INK,
						opacity: index <= month ? 1 : 0.82,
					}}
				>
					{name}
				</div>
			))}
			<svg
				viewBox="0 0 540 34"
				width={540}
				height={34}
				style={{position: 'absolute', left: 0, top: 0}}
			>
				{new Array(15).fill(true).map((_, index) => {
					const x = 18 + index * 36;

					return (
						<React.Fragment key={index}>
							<circle cx={x} cy={21} r={7.5} fill="#05060F" />
							<path
								d={`M${x - 3.5} 21V-4M${x + 3.5} 21V-4`}
								stroke="#05060F"
								strokeWidth={6.6}
								strokeLinecap="round"
							/>
							<path
								d={`M${x - 3.5} 21V-4M${x + 3.5} 21V-4`}
								stroke="#CFC9BD"
								strokeWidth={3.8}
								strokeLinecap="round"
							/>
						</React.Fragment>
					);
				})}
			</svg>
		</div>
	);
};
