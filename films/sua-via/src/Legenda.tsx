import type React from 'react';
import {
	Interactive,
	interpolate,
	useCurrentFrame,
	useVideoConfig,
} from 'remotion';
import './fonte';

const LegendaInner = ({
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
				bottom: 430,
				textAlign: 'center',
				textWrap: 'balance',
				fontFamily: 'Barlow',
				fontWeight: 600,
				fontSize: 54,
				lineHeight: 1.18,
				letterSpacing: 0.2,
				color: '#f6f1e6',
				textShadow:
					'0 0 3px rgba(0,0,0,0.95), 0 2px 7px rgba(0,0,0,0.9), 0 4px 26px rgba(0,0,0,0.65)',
				opacity: interpolate(
					frame,
					[-1, 1, durationInFrames - 2, durationInFrames],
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

export const Legenda = Interactive.create({
	Component: LegendaInner,
	layout: 'none',
	schema: {
		...Interactive.textSchema,
		...Interactive.childrenSchema,
	},
});
