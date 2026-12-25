import {Video} from '@remotion/media';
import React from 'react';
import {Easing, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {MONO, SANS} from '../YearRecap/fonts';

export const INK = '#0c0b0a';
export const PAPER = '#f4efe6';
export const GOLD = '#d9b36c';

export const SHADOW = '0 2px 28px rgba(12, 11, 10, 0.65)';

// From 0 to 1 between two frames, slowing down at the end
export const ramp = (frame: number, from: number, to: number) =>
	interpolate(frame, [from, to], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: Easing.bezier(0.22, 1, 0.36, 1),
	});

// One of the files that public/antes-depois/prepare.sh makes.
// `at` is the frame of the file that shows when the surrounding sequence starts.
export const Clip: React.FC<{
	readonly name: string;
	readonly at: number;
	readonly style: React.CSSProperties | null;
}> = ({name, at, style}) => (
	<Video
		src={staticFile(`antes-depois/media/${name}.mp4`)}
		trimBefore={at}
		muted
		style={{
			position: 'absolute',
			left: 0,
			top: 0,
			width: 1080,
			height: 1920,
			...style,
		}}
	/>
);

// Darkens the top or the bottom of the picture, so that type stays readable on it
export const Shade: React.FC<{
	readonly from: 'top' | 'bottom';
	readonly height: number;
	readonly strength: number;
}> = ({from, height, strength}) => (
	<div
		style={{
			position: 'absolute',
			left: 0,
			right: 0,
			height,
			[from]: 0,
			background: `linear-gradient(to ${from === 'top' ? 'bottom' : 'top'}, rgba(12, 11, 10, ${strength}), rgba(12, 11, 10, ${strength * 0.7}) 55%, rgba(12, 11, 10, 0))`,
		}}
	/>
);

// A line or block of type that rises into place at `at`
export const Rise: React.FC<{
	readonly at: number;
	readonly top: number;
	readonly children: React.ReactNode;
	readonly style: React.CSSProperties | null;
}> = ({at, top, children, style}) => {
	const frame = useCurrentFrame();
	const shown = ramp(frame, at, at + 14);

	return (
		<div
			style={{
				position: 'absolute',
				left: 65,
				right: 65,
				top,
				textAlign: 'center',
				color: PAPER,
				fontFamily: SANS,
				textShadow: SHADOW,
				opacity: shown,
				translate: `0px ${(1 - shown) * 28}px`,
				...style,
			}}
		>
			{children}
		</div>
	);
};

// The bar in which a request is written, one letter after the other.
// It is our own drawing, not the interface of any product.
export const RequestBar: React.FC<{
	readonly request: {
		readonly text: string;
		readonly from: number;
		readonly to: number;
	} | null;
}> = ({request}) => {
	const frame = useCurrentFrame();
	const typed =
		request === null
			? ''
			: request.text.slice(
					0,
					Math.floor(
						interpolate(
							frame,
							[request.from, request.to],
							[0, request.text.length],
							{extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
						),
					),
				);
	const done =
		request === null ? 0 : ramp(frame, request.to + 2, request.to + 10);
	const isTyping =
		request !== null && frame >= request.from && frame < request.to;
	const isCaretVisible = isTyping || Math.floor(frame / 9) % 2 === 0;

	return (
		<div
			style={{
				position: 'absolute',
				left: 65,
				top: 1064,
				width: 950,
				height: 172,
				boxSizing: 'border-box',
				padding: '24px 40px',
				borderRadius: 26,
				border: `2px solid rgba(217, 179, 108, ${0.55 + 0.45 * done})`,
				backgroundColor: 'rgba(24, 22, 19, 0.9)',
				boxShadow: '0 24px 60px rgba(0, 0, 0, 0.35)',
				fontFamily: SANS,
				color: PAPER,
			}}
		>
			<div
				style={{
					display: 'flex',
					justifyContent: 'space-between',
					fontFamily: MONO,
					fontSize: 24,
					letterSpacing: 3,
					color: GOLD,
				}}
			>
				<span>SEU PEDIDO</span>
				<span style={{opacity: done}}>FEITO ✓</span>
			</div>
			<div style={{marginTop: 16, fontSize: 52, fontWeight: 500}}>
				{typed}
				<span
					style={{
						display: 'inline-block',
						width: 4,
						height: 52,
						marginLeft: 6,
						verticalAlign: -8,
						backgroundColor: GOLD,
						opacity: isCaretVisible ? 1 : 0,
					}}
				/>
			</div>
		</div>
	);
};
