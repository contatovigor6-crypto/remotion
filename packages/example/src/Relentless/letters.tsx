import React from 'react';
import outlines from './outlines.json';

type Glyph = {
	// The commands of the outline: M, L and Q as in SVG
	readonly c: string;
	// Advance and points at the widths 50, 100 and 150, for a size of 1000
	readonly a: readonly number[];
	readonly p: readonly (readonly number[])[];
	// Horizontal strokes, as parts of the height of a capital
	readonly z: readonly (readonly number[])[];
};

const GLYPHS = outlines.glyphs as Record<string, Glyph>;
const KERNING = outlines.kern as Record<string, readonly number[]>;
const CAP = outlines.cap;

export type Box = {
	readonly left: number;
	readonly top: number;
	readonly width: number;
	readonly height: number;
};

type Point = readonly [number, number];

// Bends the letters, in pixels of the picture
export type Warp = (x: number, y: number) => Point;

// Between the drawings at the widths 50, 100 and 150
const atWidth = (values: readonly number[], width: number) => {
	const step = (width - 50) / 50;
	const index = step < 1 ? 0 : 1;
	return values[index] + (values[index + 1] - values[index]) * (step - index);
};

const setLine = (text: string, width: number) => {
	const letters = text.split('').map((letter) => GLYPHS[letter] ?? GLYPHS[' ']);
	const tracking = -0.36 * (width - 50);
	let pen = 0;
	const starts = letters.map((glyph, index) => {
		const pair = KERNING[text.slice(index, index + 2)];
		const start = pen;
		pen +=
			atWidth(glyph.a, width) +
			tracking +
			(pair === undefined ? 0 : atWidth(pair, width));
		return start;
	});
	const points = letters.map((glyph) =>
		glyph.p[0].map((_, index) =>
			atWidth(
				glyph.p.map((drawing) => drawing[index]),
				width,
			),
		),
	);
	const edges = points.flatMap((coordinates, index) =>
		coordinates
			.filter((_, axis) => axis % 2 === 0)
			.map((x) => x + starts[index]),
	);
	const left = Math.min(...edges);

	return {letters, starts, points, left, width: Math.max(...edges) - left};
};

// Makes a letter taller without making its horizontal strokes any thicker
const stretch = (glyph: Glyph, y: number, factor: number) => {
	if (y <= 0) {
		return y;
	}

	if (y >= CAP) {
		return CAP * factor + y - CAP;
	}

	const zones = glyph.z.map(([start, end]) => [
		Math.max(0, start) * CAP,
		Math.min(1, end) * CAP,
	]);
	const solid = zones.reduce((sum, [start, end]) => sum + end - start, 0);
	const slope = (CAP * factor - solid) / (CAP - solid);
	const passed = zones.reduce(
		(sum, [start, end]) => sum + Math.max(0, Math.min(y, end) - start),
		0,
	);

	return passed + (y - passed) * slope;
};

const between = (a: Point, b: Point, t: number): Point => [
	a[0] + (b[0] - a[0]) * t,
	a[1] + (b[1] - a[1]) * t,
];

const toPath = (
	commands: string,
	coordinates: readonly number[],
	project: (x: number, y: number) => Point,
	warp: Warp | null,
) => {
	const move = warp ?? ((x: number, y: number): Point => [x, y]);
	const print = (point: Point) => {
		const [x, y] = move(point[0], point[1]);
		return `${x.toFixed(1)} ${y.toFixed(1)}`;
	};

	let index = 0;
	const next = () => {
		const point = project(coordinates[index], coordinates[index + 1]);
		index += 2;
		return point;
	};

	let start: Point = [0, 0];
	let current: Point = [0, 0];
	const line = (end: Point) => {
		// A straight line has to be cut into pieces before it can be bent
		const steps =
			warp === null
				? 1
				: Math.max(
						1,
						Math.ceil(
							Math.hypot(end[0] - current[0], end[1] - current[1]) / 22,
						),
					);
		const path = new Array(steps)
			.fill(null)
			.map((_, step) => `L${print(between(current, end, (step + 1) / steps))}`)
			.join('');
		current = end;
		return path;
	};

	return commands
		.split('')
		.map((command) => {
			if (command === 'M') {
				start = next();
				current = start;
				return `M${print(start)}`;
			}

			if (command === 'L') {
				return line(next());
			}

			if (command === 'Z') {
				return `${line(start)}Z`;
			}

			const from = current;
			const control = next();
			const end = next();
			current = end;
			const steps = warp === null ? 1 : 3;
			return new Array(steps)
				.fill(null)
				.map((_, step) => {
					const a = step / steps;
					const b = (step + 1) / steps;
					const middle = between(
						between(from, control, a),
						between(control, end, a),
						b,
					);
					const target = between(
						between(from, control, b),
						between(control, end, b),
						b,
					);
					return `Q${print(middle)} ${print(target)}`;
				})
				.join('');
		})
		.join('');
};

// The letters fill the box exactly: they get narrower or wider first, and are
// stretched only if that is not enough.
export const setWord = (text: string, box: Box, warp: Warp | null) => {
	const tall = box.height / CAP;
	let low = 50;
	let high = 150;

	for (let i = 0; i < 12; i++) {
		const middle = (low + high) / 2;
		if (setLine(text, middle).width * tall < box.width) {
			low = middle;
		} else {
			high = middle;
		}
	}

	const line = setLine(text, (low + high) / 2);
	const scale = Math.min(tall, high < 50.1 ? box.width / line.width : tall);
	const factor = tall / scale;
	const scaleX = box.width / line.width;

	return line.letters.map((glyph, index) => {
		const project = (x: number, y: number): Point => [
			box.left + (line.starts[index] + x - line.left) * scaleX,
			box.top + box.height - stretch(glyph, y, factor) * scale,
		];
		const xs = line.points[index].filter((_, axis) => axis % 2 === 0);
		const [from] = project(Math.min(...xs), 0);
		const [to] = project(Math.max(...xs), 0);

		return {
			path: toPath(glyph.c, line.points[index], project, warp),
			left: from,
			right: to,
		};
	});
};

export const Word: React.FC<{
	readonly text: string;
	readonly box: Box;
	readonly color: string;
	readonly outline: {readonly color: string; readonly width: number} | null;
	// A solid block behind the letters
	readonly block: {
		readonly color: string;
		readonly x: number;
		readonly y: number;
	} | null;
	readonly warp: Warp | null;
	// An SVG transform for every letter. null hides it.
	readonly pose:
		| ((index: number, x: number, y: number) => string | null)
		| null;
}> = ({text, box, color, outline, block, warp, pose}) => {
	const depth =
		block === null ? 0 : Math.max(Math.abs(block.x), Math.abs(block.y));
	const steps = Math.ceil(depth / 4);
	const letters = setWord(text, box, warp).map(
		({path, left, right}, index) => ({
			path,
			transform: pose
				? pose(index, (left + right) / 2, box.top + box.height / 2)
				: '',
		}),
	);

	return (
		<>
			{/* All of the outlines come first, so that none of them covers a letter */}
			{letters.map(({path, transform}, index) =>
				transform === null ? null : (
					<g key={index} transform={transform}>
						{block === null
							? null
							: new Array(steps)
									.fill(null)
									.map((_, step) => (
										<path
											key={step}
											d={path}
											fill={block.color}
											stroke={outline === null ? 'none' : block.color}
											strokeWidth={outline?.width ?? 0}
											strokeLinejoin="round"
											transform={`translate(${(block.x * (steps - step)) / steps} ${(block.y * (steps - step)) / steps})`}
										/>
									))}
						{outline === null ? null : (
							<path
								d={path}
								fill={outline.color}
								stroke={outline.color}
								strokeWidth={outline.width}
								strokeLinejoin="round"
							/>
						)}
					</g>
				),
			)}
			{letters.map(({path, transform}, index) =>
				transform === null ? null : (
					<path key={index} d={path} fill={color} transform={transform} />
				),
			)}
		</>
	);
};

// The picture in pixels, for everything that is drawn
export const Drawing: React.FC<{
	readonly style: React.CSSProperties | null;
	readonly children: React.ReactNode;
}> = ({style, children}) => (
	<svg
		width={1080}
		height={1920}
		viewBox="0 0 1080 1920"
		style={{
			position: 'absolute',
			left: 0,
			top: 0,
			overflow: 'visible',
			...style,
		}}
	>
		{children}
	</svg>
);
