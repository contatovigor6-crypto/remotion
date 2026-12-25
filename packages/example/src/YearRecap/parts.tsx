import {fitText} from '@remotion/layout-utils';
import React from 'react';
import {Easing, Img, interpolate, staticFile} from 'remotion';
import {useContent} from './content';
import {MONO, SANS, SERIF} from './fonts';
import {INK, PAPER} from './palette';
import {useScene} from './scene';
import {SCENES} from './timing';

export const clamp = {
	extrapolateLeft: 'clamp',
	extrapolateRight: 'clamp',
} as const;

export const Cutout: React.FC<{
	readonly name: string;
	readonly left: number;
	readonly top: number;
	readonly width: number;
	readonly style: React.CSSProperties | null;
}> = ({name, left, top, width, style}) => (
	<Img
		src={staticFile(`year-recap/${name}.webp`)}
		style={{
			position: 'absolute',
			left,
			top,
			width,
			height: 'auto',
			maxWidth: 'none',
			...style,
		}}
	/>
);

// A sheet of the wall calendar, with the days of the month along the bottom
export const Page: React.FC<{
	readonly background: string;
	readonly color: string;
	readonly dotted: boolean;
	readonly children: React.ReactNode;
}> = ({background, color, dotted, children}) => {
	const {n, duration, index} = useScene();
	const {secondaryColor} = useContent();
	const today = Math.floor(
		interpolate(n, [0, duration], [0, 31], {
			extrapolateLeft: 'clamp',
			extrapolateRight: 'clamp',
		}),
	);

	return (
		<div
			style={{
				position: 'absolute',
				inset: 0,
				overflow: 'hidden',
				background,
				color,
			}}
		>
			{dotted ? (
				<div
					style={{
						position: 'absolute',
						inset: 0,
						opacity: 0.2,
						backgroundImage: `radial-gradient(${INK} 1.1px, transparent 1.6px)`,
						backgroundSize: '18px 18px',
						backgroundPosition: '3px 5px',
					}}
				/>
			) : null}
			{children}
			<div
				style={{
					position: 'absolute',
					left: 36,
					top: 42,
					fontFamily: MONO,
					fontWeight: 600,
					fontSize: 11.5,
					opacity: 0.75,
				}}
			>
				cena {String(index + 1).padStart(2, '0')}/{SCENES.length}
			</div>
			<div
				style={{
					position: 'absolute',
					left: 28,
					right: 44,
					bottom: 16,
					display: 'flex',
					justifyContent: 'space-between',
					fontFamily: MONO,
					fontWeight: 600,
					fontSize: 8.6,
				}}
			>
				{new Array(31).fill(true).map((_, day) => (
					<span
						key={day}
						style={{
							width: 14,
							height: 14,
							borderRadius: 7,
							lineHeight: '14px',
							textAlign: 'center',
							opacity: day === today ? 1 : 0.55,
							backgroundColor:
								day === today
									? background === secondaryColor
										? PAPER
										: secondaryColor
									: 'transparent',
							color: day === today ? INK : 'inherit',
						}}
					>
						{day + 1}
					</span>
				))}
			</div>
		</div>
	);
};

// The italic words around the key word. Each one slides up when it is spoken.
export const Phrase: React.FC<{
	readonly text: string;
	readonly words: 'before' | 'after';
	readonly left: number;
	readonly baseline: number;
	readonly size: number;
	readonly align: 'left' | 'center';
}> = ({text, words, left, baseline, size, align}) => {
	const {n, scene} = useScene();
	const cues = scene[words];

	return (
		<div
			style={{
				position: 'absolute',
				left: align === 'left' ? left : 0,
				right: align === 'left' ? undefined : 0,
				top: baseline - size * 0.79,
				textAlign: align,
				whiteSpace: 'nowrap',
				fontFamily: SERIF,
				fontSize: size,
				lineHeight: 1,
				letterSpacing: '-0.02em',
			}}
		>
			{text.split(' ').map((word, index) => {
				const progress = interpolate(
					n - (cues[index] ?? cues[cues.length - 1] ?? 0),
					[-2, 4],
					[0, 1],
					{...clamp, easing: Easing.bezier(0.2, 0.8, 0.2, 1)},
				);

				return (
					<span
						key={index}
						style={{
							display: 'inline-block',
							marginRight: '0.2em',
							opacity: progress === 0 ? 0 : 1,
							translate: `0px ${(1 - progress) * size * 0.45}px`,
							rotate: `${(1 - progress) * 7}deg`,
							scale: 0.8 + progress * 0.2,
							transformOrigin: '0% 100%',
						}}
					>
						{word}
					</span>
				);
			})}
		</div>
	);
};

// The big word. It always fills the given width, so when the letters go from
// extra wide to condensed, the whole word shoots up from its baseline.
export const KeyWord: React.FC<{
	readonly text: string;
	readonly left: number;
	readonly baseline: number;
	readonly width: number;
	// Final width axis of the font, from 62 (condensed) to 125 (extra wide)
	readonly stretch: number;
	readonly color: string;
	readonly style: React.CSSProperties | null;
}> = ({text, left, baseline, width, stretch, color, style}) => {
	const {n, scene} = useScene();
	const progress = interpolate(n - scene.key, [-2, 8], [0, 1], {
		...clamp,
		easing: Easing.bezier(0.2, 1.35, 0.35, 1),
	});
	const fontStretch = `${Math.max(62, 125 + (stretch - 125) * progress)}%`;
	const {fontSize} = fitText({
		text,
		withinWidth: width,
		fontFamily: SANS,
		fontWeight: 900,
		letterSpacing: '-0.035em',
		additionalStyles: {fontStretch},
	});

	return (
		<div
			style={{
				position: 'absolute',
				left,
				top: baseline - fontSize * 0.834,
				whiteSpace: 'nowrap',
				fontFamily: SANS,
				fontWeight: 900,
				fontStretch,
				fontSize,
				lineHeight: 1,
				letterSpacing: '-0.035em',
				color,
				opacity: progress === 0 ? 0 : 1,
				...style,
			}}
		>
			{text}
		</div>
	);
};

// A small sticker with the joke of the page
export const Note: React.FC<{
	readonly text: string;
	readonly left: number;
	readonly top: number;
	readonly rotate: number;
	readonly delay: number;
	readonly background: string;
	readonly color: string;
}> = ({text, left, top, rotate, delay, background, color}) => {
	const {n} = useScene();
	const progress = interpolate(n - delay, [0, 6], [0, 1], {
		...clamp,
		easing: Easing.bezier(0.3, 1.7, 0.5, 1),
	});

	return text === '' ? null : (
		<div
			style={{
				position: 'absolute',
				left,
				top,
				padding: '7px 13px 8px',
				borderRadius: 6,
				backgroundColor: background,
				color,
				fontFamily: SANS,
				fontWeight: 780,
				fontStretch: '88%',
				fontSize: 21,
				lineHeight: 1,
				whiteSpace: 'nowrap',
				boxShadow: '3px 4px 0 rgba(12, 14, 32, .28)',
				scale: progress,
				rotate: `${rotate + (1 - progress) * 16}deg`,
			}}
		>
			{text}
		</div>
	);
};
