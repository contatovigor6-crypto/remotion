import React from 'react';
import {Easing, interpolate, random} from 'remotion';
import type {Hit} from './timing';

export const clamp = {
	extrapolateLeft: 'clamp',
	extrapolateRight: 'clamp',
} as const;

// From 1 to 0, faster and faster, and it arrives at full speed
export const fall = (frame: number, at: number, duration: number) => {
	const progress = Math.min(1, Math.max(0, (frame - at + duration) / duration));
	return 1 - progress ** 2;
};

// What an impact leaves behind: from 1 back and forth to 0
export const recoil = (frame: number, at: number, calm: number) => {
	const age = frame - at;
	return age < 0 ? 0 : Math.exp(-age / calm) * Math.cos((age * Math.PI) / 2.6);
};

// Up to 1 right on the beat, and back to 0 after it. Two words that share a box
// use it to take room from each other.
export const pulse = (frame: number, at: number) =>
	ease(frame, [at - 2, at], [0, 1], Easing.in(Easing.quad)) *
	ease(frame, [at, at + 10], [1, 0], Easing.out(Easing.cubic));

export const shakeAt = (frame: number, hits: readonly Hit[]) => {
	const energy = hits.reduce(
		(sum, {at, force}) =>
			frame < at ? sum : sum + force * Math.exp(-(frame - at) / 2.6),
		0,
	);
	const strength = energy < 0.02 ? 0 : energy;
	const last = hits.filter(({at}) => frame >= at).at(-1);
	// Between two impacts, the camera slowly moves closer
	const creep =
		last === undefined ? 1 : Math.min(1, (frame - last.at) / 30) ** 1.2;
	const wobble = (axis: string) =>
		(random(`${axis}-${frame}`) * 2 - 1) * strength;

	return {
		x: wobble('x') * 26,
		y: wobble('y') * 30,
		angle: wobble('angle') * 1.1,
		// Close enough that the edges of the picture never show
		zoom: 1 + 0.085 * strength + 0.026 * creep,
	};
};

export const Rays: React.FC<{
	readonly x: number;
	readonly y: number;
	readonly angle: number;
	readonly color: string;
	readonly count: number;
}> = ({x, y, angle, color, count}) => {
	const step = 360 / count;
	return (
		<div
			style={{
				position: 'absolute',
				inset: 0,
				background: `repeating-conic-gradient(from ${angle}deg at ${x}px ${y}px, ${color} 0deg ${step / 2}deg, transparent ${step / 2}deg ${step}deg)`,
			}}
		/>
	);
};

// Like the lines in a comic. Each one keeps its place: they would flicker if they
// were drawn anew all the time.
export const SpeedLines: React.FC<{
	readonly seed: string;
	readonly x: number;
	readonly y: number;
	// How much room they leave around the center
	readonly inner: number;
	readonly count: number;
	readonly color: string;
}> = ({seed, x, y, inner, count, color}) => {
	const path = new Array(count)
		.fill(null)
		.map((_, index) => {
			const angle =
				((index + random(`line-${seed}-${index}`)) / count) * Math.PI * 2;
			const half = 0.006 + 0.016 * random(`half-${seed}-${index}`) ** 2;
			const start = inner * (0.86 + 0.6 * random(`start-${seed}-${index}`));
			const point = (radius: number, turn: number) =>
				`${(x + Math.cos(turn) * radius).toFixed(1)} ${(y + Math.sin(turn) * radius * 1.25).toFixed(1)}`;
			return `M${point(start, angle)}L${point(2300, angle - half)}L${point(2300, angle + half)}Z`;
		})
		.join('');

	return <path d={path} fill={color} />;
};

// A comic star around an impact
export const Burst: React.FC<{
	readonly x: number;
	readonly y: number;
	readonly radius: number;
	readonly spikes: number;
	readonly seed: string;
	readonly color: string;
	readonly outline: string | null;
}> = ({x, y, radius, spikes, seed, color, outline}) => (
	<path
		d={`${new Array(spikes * 2)
			.fill(null)
			.map((_, index) => {
				const angle =
					((index + 0.5 * (random(`${seed}-turn-${index}`) - 0.5)) / spikes) *
					Math.PI;
				const reach =
					radius *
					(index % 2 === 0
						? 0.8 + 0.35 * random(`${seed}-far-${index}`)
						: 0.46 + 0.12 * random(`${seed}-near-${index}`));
				return `${index === 0 ? 'M' : 'L'}${(x + Math.cos(angle) * reach).toFixed(1)} ${(y + Math.sin(angle) * reach).toFixed(1)}`;
			})
			.join('')}Z`}
		fill={color}
		stroke={outline ?? 'none'}
		strokeWidth={outline === null ? 0 : 14}
		strokeLinejoin="miter"
		paintOrder="stroke"
	/>
);

// Broken glass: rays with elbows, tied together by rings
export const Cracks: React.FC<{
	readonly x: number;
	readonly y: number;
	readonly reach: number;
	readonly seed: string;
	readonly color: string;
	readonly weight: number;
}> = ({x, y, reach, seed, color, weight}) => {
	const count = 15;
	const rings = [0.12, 0.24, 0.42, 0.68, 1];
	const spot = (ray: number, ring: number) => {
		const angle =
			((ray + 0.55 * (random(`${seed}-ray-${ray}`) - 0.5)) / count) *
				Math.PI *
				2 +
			0.16 * (random(`${seed}-elbow-${ray}-${ring}`) - 0.5);
		const radius =
			reach * rings[ring] * (0.8 + 0.4 * random(`${seed}-at-${ray}-${ring}`));
		return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
	};

	return new Array(count).fill(null).map((_, ray) => (
		<g
			key={ray}
			fill="none"
			stroke={color}
			strokeLinejoin="bevel"
			strokeLinecap="butt"
		>
			{rings.map((__, ring) => {
				const from = ring === 0 ? [x, y] : spot(ray, ring - 1);
				const to = spot(ray, ring);
				const neighbor = spot((ray + 1) % count, ring);
				return (
					<React.Fragment key={ring}>
						<path
							d={`M${from.join(' ')}L${to.join(' ')}`}
							strokeWidth={weight * (1.15 - 0.2 * ring)}
						/>
						{random(`${seed}-tie-${ray}-${ring}`) < 0.62 && ring < 4 ? (
							<path
								d={`M${to.join(' ')}L${neighbor.join(' ')}`}
								strokeWidth={weight * 0.55}
							/>
						) : null}
					</React.Fragment>
				);
			})}
		</g>
	));
};

// Blows the picture into pieces, away from one point
export const Shatter: React.FC<{
	readonly x: number;
	readonly y: number;
	// Frames since the blow
	readonly age: number;
	readonly seed: string;
	readonly children: React.ReactNode;
}> = ({x, y, age, seed, children}) => {
	const count = 11;
	const rings = [0, 260, 620, 2300];
	const corner = (ray: number, ring: number) => {
		const index = ray % count;
		const angle =
			((index + 0.6 * (random(`${seed}-${index}`) - 0.5)) / count) *
			Math.PI *
			2;
		const radius =
			ring === 3
				? rings[ring]
				: rings[ring] * (0.75 + 0.5 * random(`${seed}-${index}-${ring}`));
		return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
	};

	return [0, 1, 2].flatMap((ring) =>
		new Array(count).fill(null).map((_, ray) => {
			const corners = [
				corner(ray, ring),
				corner(ray + 1, ring),
				corner(ray + 1, ring + 1),
				corner(ray, ring + 1),
			];
			const centerX = corners.reduce((sum, [cx]) => sum + cx, 0) / 4;
			const centerY = corners.reduce((sum, [, cy]) => sum + cy, 0) / 4;
			const angle = Math.atan2(centerY - y, centerX - x);
			const key = `${seed}-piece-${ring}-${ray}`;
			const speed = (120 + 90 * random(`${key}-speed`)) * (1 - ring * 0.18);
			const distance = speed * age ** 0.9;

			return (
				<div
					key={key}
					style={{
						position: 'absolute',
						inset: 0,
						clipPath: `polygon(${corners.map(([cx, cy]) => `${cx.toFixed(1)}px ${cy.toFixed(1)}px`).join(',')})`,
						transformOrigin: `${centerX}px ${centerY}px`,
						transform: `translate(${Math.cos(angle) * distance}px, ${Math.sin(angle) * distance + 5 * age ** 2}px) rotate(${(random(`${key}-spin`) - 0.5) * 22 * age}deg) scale(${1 + age * 0.05 * (random(`${key}-size`) - 0.2)})`,
					}}
				>
					{children}
				</div>
			);
		}),
	);
};

// Cut along a line through the point. The halves slide apart.
export const Sliced: React.FC<{
	readonly x: number;
	readonly y: number;
	readonly angle: number;
	readonly gap: number;
	readonly slide: number;
	readonly children: React.ReactNode;
}> = ({x, y, angle, gap, slide, children}) => {
	const turn = (angle * Math.PI) / 180;
	const along = [Math.cos(turn), Math.sin(turn)];
	const across = [-along[1], along[0]];
	const far = 3000;

	return [-1, 1].map((side) => {
		const corners = [
			[x - along[0] * far, y - along[1] * far],
			[x + along[0] * far, y + along[1] * far],
			[
				x + along[0] * far + across[0] * far * side,
				y + along[1] * far + across[1] * far * side,
			],
			[
				x - along[0] * far + across[0] * far * side,
				y - along[1] * far + across[1] * far * side,
			],
		];

		return (
			<div
				key={side}
				style={{
					position: 'absolute',
					inset: 0,
					clipPath: `polygon(${corners.map(([cx, cy]) => `${cx.toFixed(1)}px ${cy.toFixed(1)}px`).join(',')})`,
					transform: `translate(${across[0] * gap * side + along[0] * slide * side}px, ${across[1] * gap * side + along[1] * slide * side}px)`,
				}}
			>
				{children}
			</div>
		);
	});
};

// Printed dots which fade out towards the top
export const Dots: React.FC<{
	readonly color: string;
	readonly from: number;
}> = ({color, from}) => (
	<div
		style={{
			position: 'absolute',
			left: 0,
			right: 0,
			top: from,
			bottom: 0,
			backgroundImage: `radial-gradient(circle at 50% 50%, ${color} 34%, transparent 37%)`,
			backgroundSize: '26px 26px',
			maskImage: 'linear-gradient(to bottom, transparent, black)',
		}}
	/>
);

// One frame of negative, right on the impact
export const Flash: React.FC<{
	readonly frame: number;
	readonly hits: readonly Hit[];
}> = ({frame, hits}) =>
	hits.some(({at, force}) => force >= 1.2 && frame === at) ? (
		<div
			style={{
				position: 'absolute',
				inset: 0,
				backgroundColor: 'white',
				mixBlendMode: 'difference',
			}}
		/>
	) : null;

export const ease = (
	frame: number,
	range: readonly [number, number],
	values: readonly [number, number],
	easing: (t: number) => number,
) => interpolate(frame, range, values, {...clamp, easing});
