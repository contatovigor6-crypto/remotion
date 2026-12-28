import type React from 'react';
import {
	Interactive,
	interpolate,
	useCurrentFrame,
	useVideoConfig,
} from 'remotion';
import './fonte';

const LetreiroInner = ({
	children,
	style,
}: {
	readonly children: React.ReactNode;
	readonly style: React.CSSProperties;
}) => {
	const frame = useCurrentFrame();
	const {durationInFrames} = useVideoConfig();

	return (
		<div
			style={{
				position: 'absolute',
				left: 110,
				right: 110,
				textAlign: 'center',
				textWrap: 'balance',
				fontFamily: 'Barlow',
				fontWeight: 600,
				fontSize: 46,
				lineHeight: 1.4,
				letterSpacing: 1.5,
				color: '#f6f1e6',
				textShadow: '0 0 3px rgba(0,0,0,0.9), 0 2px 10px rgba(0,0,0,0.85), 0 0 34px rgba(0,0,0,0.7)',
				opacity: interpolate(
					frame,
					[0, 12, durationInFrames - 14, durationInFrames - 1],
					[0, 1, 1, 0],
					{extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
				),
				...style,
			}}
		>
			{children}
		</div>
	);
};

export const Letreiro = Interactive.create({
	Component: LetreiroInner,
	layout: 'none',
	schema: {
		...Interactive.textSchema,
		...Interactive.childrenSchema,
	},
});
