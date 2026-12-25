import {fitText} from '@remotion/layout-utils';
import React from 'react';
import {Easing, interpolate, random} from 'remotion';
import {useContent} from './content';
import {MONO, SANS, SERIF} from './fonts';
import {MonthCursor} from './MonthCursor';
import {INK, PAPER} from './palette';
import {clamp} from './parts';
import {Reel} from './Reel';
import {getPieceProgress, PIECES} from './scene';
import type {SceneId} from './timing';
import {
	BEAT,
	getSceneDuration,
	getSceneIndex,
	MONTHS,
	REEL_DURATION,
	REEL_START,
	REWIND_START,
	SCENES,
} from './timing';

export const EDITOR_WIDTH = 1728;
export const EDITOR_HEIGHT = 1080;

// Where the page lies on the screen. It is shown at its natural size.
export const STAGE = {left: 28, top: 92, width: 540, height: 960};

// While the months are building, each page takes this many frames.
// The video starts in the middle of the first one.
const BUILD_STEP = 12;
const BUILD_OFFSET = 5;

// From here on, the reel is finished and the months celebrate
export const EXPORT_START = REEL_START + 690;

const PANEL = '#191C3B';
const LINE = '#2C3062';

const TASKS = [
	'rasgando o calendário',
	'dobrando aviões',
	'acordando o vilão',
	'passando o café',
	'afiando a tesoura',
	'embrulhando o presente',
	'chamando todo mundo',
	'apagando a luz',
	'contando até três',
	'gelando o espumante',
	'ensaiando a voz',
	'colando tudo junto',
];

export const useSceneColors = (): Record<SceneId, string> => {
	const {primaryColor, secondaryColor, highlightColor} = useContent();

	return {
		months: PAPER,
		flew: primaryColor,
		villain: '#3A3F96',
		hero: highlightColor,
		cut: PAPER,
		present: secondaryColor,
		people: PAPER,
		breathe: primaryColor,
		countdown: secondaryColor,
		newYear: '#3A3F96',
		outro: highlightColor,
	};
};

// How many pages are built, with the progress of the current one as fraction
const getBuiltPages = (frame: number) => (frame + BUILD_OFFSET) / BUILD_STEP;

const getBuildIndex = (frame: number) =>
	Math.min(SCENES.length - 1, Math.floor(getBuiltPages(frame)));

const getBuild = (frame: number) =>
	frame < REWIND_START
		? Math.min(1, getBuiltPages(frame) - getBuildIndex(frame))
		: null;

export const getReelFrame = (frame: number) => {
	if (frame < REWIND_START) {
		const scene = SCENES[getBuildIndex(frame)];
		return (
			scene.from + scene.still + ((frame + BUILD_OFFSET) % BUILD_STEP) * 0.5
		);
	}

	if (frame < REEL_START) {
		return interpolate(
			frame,
			[REWIND_START, REEL_START - 1],
			[REEL_DURATION - 1, 0],
			{...clamp, easing: Easing.bezier(0.45, 0, 0.3, 1)},
		);
	}

	return Math.min(REEL_DURATION - 1, frame - REEL_START);
};

// The tip of the cursor of a month, in pixels of the editor
const getCursorPosition = (month: number, frame: number) => {
	const home = {
		x: 660 + (month % 4) * 268 + random(`homeX${month}`) * 60,
		y: 180 + Math.floor(month / 4) * 290 + random(`homeY${month}`) * 110,
	};
	const watching = {
		x: 598 + (month % 2) * 128,
		y: 138 + Math.floor(month / 2) * 146 + (month % 2) * 46,
	};
	const keys = [{frame: -14, ...home}];

	for (let index = 0; index < SCENES.length; index++) {
		const piece = (((month - index * 3) % 12) + 12) % 12;
		if (piece > 2) {
			continue;
		}

		const [left, top, width, height] = PIECES[SCENES[index].id][piece].box;
		const [fromX, fromY] = PIECES[SCENES[index].id][piece].from;
		const x = STAGE.left + left + width;
		const y = STAGE.top + top + height;
		const start = (index + piece * 0.14) * BUILD_STEP - BUILD_OFFSET;
		const end = start + 0.45 * BUILD_STEP;

		if (frame >= start && frame <= end) {
			const remaining =
				1 - getPieceProgress(getBuiltPages(frame) - index, piece);
			return {x: x + fromX * remaining, y: y + fromY * remaining};
		}

		keys.push(
			{frame: start, x: x + fromX, y: y + fromY},
			{frame: end, x, y},
			{frame: end + 2, x: x + 6, y: y + 4},
		);
	}

	keys.push(
		{
			frame: Math.max(REWIND_START - 2, keys[keys.length - 1].frame + 6),
			...home,
		},
		{frame: REEL_START + 4 + month, ...watching},
		{frame: EXPORT_START + month, ...watching},
		{frame: EXPORT_START + 14 + month, ...home},
	);

	const frames = keys.map((key) => key.frame);
	const options = {...clamp, easing: Easing.inOut(Easing.cubic)};
	const beat = Math.abs(Math.sin(((frame - REEL_START) / BEAT) * Math.PI));
	// They dance to the music while they watch, but hold still for the moon
	const reelFrame = frame - REEL_START;
	const dance =
		interpolate(
			reelFrame,
			[0, 20, 425, 440, 490, 500],
			[0, 1, 1, 0.12, 0.12, 1],
			clamp,
		) * (reelFrame > 555 ? 1.9 : 1);

	return {
		x:
			interpolate(
				frame,
				frames,
				keys.map((key) => key.x),
				options,
			) +
			Math.sin(frame / 11 + month * 1.7) * 7,
		y:
			interpolate(
				frame,
				frames,
				keys.map((key) => key.y),
				options,
			) +
			Math.cos(frame / 13 + month * 2.3) * 6 -
			(month % 2 === 0 ? beat : 1 - beat) * 22 * dance,
	};
};

// The pages never change on their own, so the thumbnails only render once
const Thumbnail = React.memo<{readonly frame: number}>(({frame}) => (
	<div
		style={{
			position: 'absolute',
			width: STAGE.width,
			height: STAGE.height,
			transform: `scale(${74 / STAGE.width})`,
			transformOrigin: '0 0',
		}}
	>
		<Reel frame={frame} build={null} />
	</div>
));

const Panel: React.FC<{
	readonly left: number;
	readonly top: number;
	readonly width: number;
	readonly height: number;
	readonly title: string;
	readonly detail: string;
	readonly children: React.ReactNode;
}> = ({left, top, width, height, title, detail, children}) => (
	<div
		style={{
			position: 'absolute',
			left,
			top,
			width,
			height,
			boxSizing: 'border-box',
			overflow: 'hidden',
			borderRadius: 18,
			border: `2px solid ${LINE}`,
			backgroundColor: PANEL,
		}}
	>
		<div
			style={{
				position: 'absolute',
				left: 20,
				right: 20,
				top: 13,
				display: 'flex',
				justifyContent: 'space-between',
				alignItems: 'baseline',
				fontFamily: SANS,
				fontWeight: 800,
				fontSize: 24,
				lineHeight: '30px',
			}}
		>
			{title}
			<span
				style={{
					fontFamily: MONO,
					fontWeight: 600,
					fontSize: 17,
					opacity: 0.6,
				}}
			>
				{detail}
			</span>
		</div>
		{children}
	</div>
);

export const Editor: React.FC<{readonly frame: number}> = ({frame}) => {
	const {texts, secondaryColor, highlightColor, studioName, projectName} =
		useContent();
	const sceneColors = useSceneColors();
	const build = getBuild(frame);
	const reelFrame = getReelFrame(frame);
	const sceneIndex = getSceneIndex(reelFrame);
	const isRewinding = frame >= REWIND_START && frame < REEL_START;
	const isExported = frame >= EXPORT_START;
	const status = isExported
		? 'exportado ✓'
		: frame >= REEL_START
			? 'tocando'
			: isRewinding
				? 'rebobinando'
				: 'montando…';
	const built =
		build === null
			? SCENES.length
			: getBuildIndex(frame) + (build > 0.4 ? 1 : 0);
	const lines = SCENES.map(({id}) => {
		if (id === 'countdown') {
			return 'Três. Dois. Um.';
		}

		const {before, key, after} = texts[id];
		return [before, key, after].filter(Boolean).join(' ');
	});
	const scroll = interpolate(
		reelFrame - SCENES[sceneIndex].from,
		[0, 7],
		[Math.max(0, sceneIndex - 1), sceneIndex],
		{...clamp, easing: Easing.inOut(Easing.cubic)},
	);
	const toTimeline = (value: number) => 20 + (value / REEL_DURATION) * 1040;
	const seconds = Math.floor(reelFrame / 30);
	// The rest of the editor steps back while the reel plays
	const spotlight = interpolate(
		frame,
		[REWIND_START + 8, REEL_START + 12, EXPORT_START - 14, EXPORT_START + 4],
		[0, 1, 1, 0],
		clamp,
	);

	return (
		<div
			style={{
				position: 'absolute',
				width: EDITOR_WIDTH,
				height: EDITOR_HEIGHT,
				overflow: 'hidden',
				backgroundColor: '#0E1028',
				color: PAPER,
				fontFamily: SANS,
			}}
		>
			<div
				style={{
					position: 'absolute',
					left: 28,
					top: 20,
					display: 'flex',
					alignItems: 'center',
					gap: 14,
					height: 52,
					fontWeight: 850,
					fontSize: 34,
					letterSpacing: '-0.02em',
					opacity: 1 - spotlight,
				}}
			>
				<svg viewBox="-20 -20 40 40" width={42} height={42}>
					{[0, 1, 2, 3].map((petal) => (
						<ellipse
							key={petal}
							cy={-10}
							rx={5.4}
							ry={9.6}
							transform={`rotate(${petal * 90 + 45 + frame * 2})`}
							fill={petal % 2 === 0 ? secondaryColor : highlightColor}
						/>
					))}
				</svg>
				{studioName}
				<span
					style={{
						marginLeft: 12,
						padding: '7px 16px 9px',
						borderRadius: 12,
						backgroundColor: PANEL,
						fontFamily: MONO,
						fontWeight: 600,
						fontSize: 21,
						letterSpacing: 0,
					}}
				>
					{projectName}
				</span>
			</div>
			<div
				style={{
					position: 'absolute',
					right: 28,
					top: 20,
					display: 'flex',
					alignItems: 'center',
					height: 52,
					opacity: 1 - spotlight,
				}}
			>
				<span
					style={{
						marginRight: 26,
						fontFamily: MONO,
						fontWeight: 700,
						fontSize: 24,
						color: isExported ? highlightColor : PAPER,
					}}
				>
					{status}
				</span>
				{MONTHS.map(({name, color}) => (
					<span
						key={name}
						style={{
							width: 40,
							height: 40,
							marginLeft: -9,
							borderRadius: 24,
							border: '3px solid #0E1028',
							backgroundColor: color,
							color: INK,
							fontWeight: 850,
							fontSize: 18,
							lineHeight: '38px',
							textAlign: 'center',
						}}
					>
						{name[0].toUpperCase()}
					</span>
				))}
				<span
					style={{
						marginLeft: 22,
						padding: '11px 24px 13px',
						borderRadius: 14,
						backgroundColor: isExported ? highlightColor : secondaryColor,
						color: INK,
						fontWeight: 850,
						fontSize: 24,
						lineHeight: '26px',
					}}
				>
					{isExported ? 'publicar' : 'exportar'}
				</span>
			</div>

			<div
				style={{
					position: 'absolute',
					...STAGE,
					borderRadius: 6,
					overflow: 'hidden',
				}}
			>
				<Reel frame={reelFrame} build={build} />
				{isRewinding ? (
					<div
						style={{
							position: 'absolute',
							inset: 0,
							background:
								'repeating-linear-gradient(rgba(255, 255, 255, .24) 0 3px, transparent 3px 46px, rgba(12, 14, 32, .35) 46px 60px, transparent 60px 118px)',
							backgroundPositionY: frame * 57,
						}}
					>
						<svg
							viewBox="0 0 200 110"
							width={250}
							style={{
								position: 'absolute',
								left: 145,
								top: 400,
								overflow: 'visible',
								filter: `drop-shadow(7px 8px 0 ${INK})`,
							}}
						>
							<path d="M0 55L96 0V110ZM104 55L200 0V110Z" fill={PAPER} />
						</svg>
					</div>
				) : null}
			</div>

			<Panel
				left={600}
				top={92}
				width={520}
				height={268}
				title="Roteiro"
				detail={`${sceneIndex + 1} de ${SCENES.length}`}
			>
				<div
					style={{
						position: 'absolute',
						left: 20,
						right: 14,
						top: 52,
						bottom: 0,
						overflow: 'hidden',
					}}
				>
					<div style={{translate: `0px ${58 - scroll * 50}px`}}>
						{lines.map((line, index) => (
							<div
								key={SCENES[index].id}
								style={{
									height: 50,
									fontFamily: SERIF,
									fontSize: Math.min(
										40,
										fitText({
											text: line,
											withinWidth: 478,
											fontFamily: SERIF,
											fontWeight: 400,
											letterSpacing: '-0.01em',
										}).fontSize,
									),
									lineHeight: '50px',
									letterSpacing: '-0.01em',
									whiteSpace: 'nowrap',
									color: index === sceneIndex ? highlightColor : PAPER,
									opacity: index === sceneIndex ? 1 : 0.38,
								}}
							>
								{line}
							</div>
						))}
					</div>
				</div>
			</Panel>

			<Panel
				left={600}
				top={376}
				width={520}
				height={336}
				title="Páginas"
				detail="540 × 960"
			>
				{SCENES.map((scene, index) => {
					const pop = interpolate(built - index, [0, 1], [0, 1], clamp);

					return (
						<div
							key={scene.id}
							style={{
								position: 'absolute',
								left: 20 + (index % 6) * 81,
								top: 53 + Math.floor(index / 6) * 139,
								width: 74,
								height: 131,
								borderRadius: 7,
								overflow: 'hidden',
								backgroundColor: '#23274F',
								outline:
									index === sceneIndex
										? `4px solid ${highlightColor}`
										: `1px solid ${LINE}`,
							}}
						>
							{pop === 1 ? (
								<Thumbnail
									frame={scene.from + scene.still + (index === 8 ? 5 : 0)}
								/>
							) : null}
						</div>
					);
				})}
				<div
					style={{
						position: 'absolute',
						left: 20 + 5 * 81,
						top: 53 + 139,
						width: 74,
						height: 131,
						boxSizing: 'border-box',
						borderRadius: 7,
						border: `3px dashed ${LINE}`,
						color: LINE,
						fontWeight: 800,
						fontSize: 52,
						lineHeight: '118px',
						textAlign: 'center',
					}}
				>
					+
				</div>
			</Panel>

			<Panel
				left={1136}
				top={92}
				width={564}
				height={620}
				title="Equipe"
				detail={isExported ? '12 de férias' : '12 online'}
			>
				{MONTHS.map(({name, color}, index) => {
					const progress = interpolate(
						frame,
						[-26 + index * 5, 74 + index * 5.4],
						[0, 1],
						{...clamp, easing: Easing.inOut(Easing.sin)},
					);

					return (
						<div
							key={name}
							style={{
								position: 'absolute',
								left: 20,
								right: 20,
								top: 54 + index * 46,
								height: 46,
								display: 'flex',
								alignItems: 'center',
								fontSize: 23,
								fontWeight: 640,
								fontStretch: '88%',
								whiteSpace: 'nowrap',
							}}
						>
							<span
								style={{
									width: 58,
									height: 32,
									marginRight: 14,
									borderRadius: 16,
									backgroundColor: color,
									color: INK,
									fontWeight: 820,
									fontSize: 19,
									lineHeight: '30px',
									textAlign: 'center',
								}}
							>
								{name}
							</span>
							<span style={{flex: 1, opacity: progress === 1 ? 0.62 : 1}}>
								{isExported ? 'dançando' : TASKS[index]}
							</span>
							<span
								style={{
									position: 'relative',
									width: 118,
									height: 11,
									marginRight: 14,
									borderRadius: 6,
									overflow: 'hidden',
									backgroundColor: '#2A2E5E',
								}}
							>
								<span
									style={{
										position: 'absolute',
										inset: 0,
										width: `${progress * 100}%`,
										borderRadius: 6,
										backgroundColor: color,
									}}
								/>
							</span>
							<span
								style={{
									width: 54,
									fontFamily: MONO,
									fontWeight: 700,
									fontSize: 18,
									textAlign: 'right',
								}}
							>
								{progress === 1 ? 'ok' : `${Math.round(progress * 100)}%`}
							</span>
						</div>
					);
				})}
			</Panel>

			<Panel
				left={600}
				top={728}
				width={1100}
				height={324}
				title="Linha do tempo"
				detail={`0:${String(seconds).padStart(2, '0')} / 0:${REEL_DURATION / 30}`}
			>
				{new Array(26).fill(true).map((_, second) => (
					<div
						key={second}
						style={{
							position: 'absolute',
							left: toTimeline(second * 30),
							top: 54,
							width: 2,
							height: second % 5 === 0 ? 15 : 8,
							backgroundColor: PAPER,
							opacity: 0.35,
						}}
					/>
				))}
				{SCENES.map((scene, index) => {
					const pop = interpolate(
						frame + BUILD_OFFSET - index * BUILD_STEP,
						[3, 9],
						[0, 1],
						{
							...clamp,
							easing: Easing.bezier(0.3, 1.6, 0.5, 1),
						},
					);

					return (
						<div
							key={scene.id}
							style={{
								position: 'absolute',
								left: toTimeline(scene.from) + 1.5,
								top: 78,
								width: (getSceneDuration(index) / REEL_DURATION) * 1040 - 3,
								height: 76,
								boxSizing: 'border-box',
								padding: '9px 0 0 10px',
								borderRadius: 9,
								overflow: 'hidden',
								backgroundColor: sceneColors[scene.id],
								color: INK,
								fontWeight: 850,
								fontStretch: '76%',
								fontSize: 21,
								lineHeight: '24px',
								whiteSpace: 'nowrap',
								scale: `1 ${pop}`,
							}}
						>
							{scene.id === 'countdown'
								? '3, 2, 1'
								: scene.id === 'newYear'
									? texts.newYear.key
									: texts[scene.id].key}
							<div
								style={{
									marginTop: 5,
									fontFamily: MONO,
									fontWeight: 700,
									fontSize: 14,
									lineHeight: '18px',
									opacity: 0.7,
								}}
							>
								{(getSceneDuration(index) / 30).toFixed(1)}s
							</div>
						</div>
					);
				})}
				{[
					{
						top: 163,
						height: 62,
						color: highlightColor,
						count: 208,
						name: 'voz',
					},
					{top: 234, height: 62, color: '#8E9BFF', count: 208, name: 'trilha'},
				].map(({top, height, color, count, name}, track) => (
					<svg
						key={name}
						viewBox={`0 0 ${count * 5} 62`}
						width={count * 5}
						height={height}
						style={{position: 'absolute', left: 20, top}}
					>
						<rect
							width={count * 5}
							height={62}
							rx={9}
							fill={color}
							opacity={0.14}
						/>
						<path
							d={new Array(count)
								.fill(true)
								.map((_, bar) => {
									const time = (bar / count) * REEL_DURATION;
									const phrase = SCENES[getSceneIndex(time)];
									const spoken =
										time - phrase.from < 34 || phrase.id === 'outro' ? 1 : 0.14;
									const onBeat = time % BEAT < 3.8 ? 1 : 0.42;
									const size =
										4 +
										random(`${name}${bar}`) *
											24 *
											(track === 0 ? spoken : onBeat);
									return `M${bar * 5 + 2.5} ${31 - size}V${31 + size}`;
								})
								.join('')}
							stroke={color}
							strokeWidth={3}
							strokeLinecap="round"
							clipPath={`inset(0 ${
								100 - interpolate(frame, [0, 124], [4, 100], clamp)
							}% 0 0)`}
						/>
					</svg>
				))}
				<div
					style={{
						position: 'absolute',
						left: toTimeline(reelFrame) - 2,
						top: 50,
						width: 4,
						height: 254,
						borderRadius: 2,
						backgroundColor: secondaryColor,
					}}
				>
					<div
						style={{
							position: 'absolute',
							left: -11,
							top: -4,
							width: 26,
							height: 26,
							borderRadius: '13px 13px 13px 3px',
							rotate: '-45deg',
							backgroundColor: secondaryColor,
						}}
					/>
				</div>
			</Panel>

			<div
				style={{
					position: 'absolute',
					left: STAGE.left + STAGE.width + 10,
					top: 0,
					right: 0,
					bottom: 0,
					backgroundColor: '#0E1028',
					opacity: spotlight * 0.5,
				}}
			/>

			{build === null
				? null
				: PIECES[SCENES[sceneIndex].id].map(({box, from}, piece) => {
						const progress = getPieceProgress(build, piece);
						const month = (sceneIndex * 3 + piece) % 12;
						const [left, top, width, height] = box;

						return progress === 0 || build > piece * 0.14 + 0.72 ? null : (
							<div
								key={piece}
								style={{
									position: 'absolute',
									left: STAGE.left + left + from[0] * (1 - progress),
									top: STAGE.top + top + from[1] * (1 - progress),
									width,
									height,
									boxSizing: 'border-box',
									border: `4px solid ${MONTHS[month].color}`,
									borderRadius: 3,
								}}
							>
								{[
									[-9, -9],
									[width - 14, -9],
									[-9, height - 14],
								].map(([x, y]) => (
									<div
										key={`${x}-${y}`}
										style={{
											position: 'absolute',
											left: x,
											top: y,
											width: 11,
											height: 11,
											border: `3px solid ${MONTHS[month].color}`,
											backgroundColor: PAPER,
										}}
									/>
								))}
							</div>
						);
					})}
			{MONTHS.map(({name}, month) => {
				const now = getCursorPosition(month, frame);
				const previous = getCursorPosition(month, frame - 0.5);
				const isFast = Math.hypot(now.x - previous.x, now.y - previous.y) > 5;

				return (
					<React.Fragment key={name}>
						{isFast ? (
							<MonthCursor
								month={month}
								x={previous.x}
								y={previous.y}
								scale={1.75}
								opacity={0.35}
							/>
						) : null}
						<MonthCursor
							month={month}
							x={now.x}
							y={now.y}
							scale={1.75}
							opacity={1}
						/>
					</React.Fragment>
				);
			})}

			{isExported
				? new Array(110).fill(true).map((_, index) => {
						const time = frame - EXPORT_START - random(`t${index}`) * 40;
						const size = 16 + random(`s${index}`) * 22;

						return time < 0 ? null : (
							<div
								key={index}
								style={{
									position: 'absolute',
									left:
										random(`x${index}`) * EDITOR_WIDTH +
										Math.sin(time / 8 + index) * 26,
									top: -50 + time * (15 + random(`v${index}`) * 14),
									width: size,
									height: size * (0.45 + random(`h${index}`)),
									borderRadius: index % 3 === 0 ? size : 3,
									backgroundColor: MONTHS[index % 12].color,
									transform: `rotateZ(${time * 9 + index * 30}deg) rotateX(${time * 17}deg)`,
								}}
							/>
						);
					})
				: null}
		</div>
	);
};
