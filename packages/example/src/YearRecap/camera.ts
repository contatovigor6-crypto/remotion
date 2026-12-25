// The laptop was rendered in 3D from a known camera. The same camera math places
// the live editor on its screen, and lets the camera move afterwards.
// Units are centimeters: x runs along the hinge, y points away from the viewer, z up.
type Vector = readonly [number, number, number];

// Row by row
type Matrix = readonly [
	number,
	number,
	number,
	number,
	number,
	number,
	number,
	number,
	number,
];

export type Pose = {
	readonly position: Vector;
	readonly target: Vector;
	// Degrees
	readonly roll: number;
};

type View = {
	readonly position: Vector;
	readonly right: Vector;
	readonly down: Vector;
	readonly forward: Vector;
};

// A flat surface: where its pixel (0, 0) is, and how far one pixel goes
export type Plane = {
	readonly origin: Vector;
	readonly x: Vector;
	readonly y: Vector;
};

export const CANVAS_WIDTH = 1080;
export const CANVAS_HEIGHT = 1920;

const FOCAL_LENGTH = 1620;

const LID_ANGLE = (5.41173 * Math.PI) / 180;
const LID_DIRECTION: Vector = [0, Math.sin(LID_ANGLE), Math.cos(LID_ANGLE)];
const SCREEN = {width: 34.46, height: 21.54, aboveHinge: 1.22257};

const scaleVector = ([x, y, z]: Vector, by: number): Vector => [
	x * by,
	y * by,
	z * by,
];

const add = (a: Vector, b: Vector): Vector => [
	a[0] + b[0],
	a[1] + b[1],
	a[2] + b[2],
];

const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const cross = (a: Vector, b: Vector): Vector => [
	a[1] * b[2] - a[2] * b[1],
	a[2] * b[0] - a[0] * b[2],
	a[0] * b[1] - a[1] * b[0],
];

const normalize = (vector: Vector) =>
	scaleVector(vector, 1 / Math.sqrt(dot(vector, vector)));

export const getScreenPlane = (width: number, height: number): Plane => ({
	origin: scaleVector(LID_DIRECTION, SCREEN.aboveHinge + SCREEN.height),
	x: [SCREEN.width / width, 0, 0],
	y: scaleVector(LID_DIRECTION, -SCREEN.height / height),
});

export const KEYBOARD_PLANE: Plane = {
	origin: [0, 0, 0],
	x: [1, 0, 0],
	y: [0, -1, 0],
};

export const getView = ({position, target, roll}: Pose): View => {
	const forward = normalize(add(target, scaleVector(position, -1)));
	const level = normalize(cross(forward, [0, 0, 1]));
	const plumb = cross(forward, level);
	const angle = (roll * Math.PI) / 180;

	return {
		position,
		forward,
		right: add(
			scaleVector(level, Math.cos(angle)),
			scaleVector(plumb, Math.sin(angle)),
		),
		down: add(
			scaleVector(level, -Math.sin(angle)),
			scaleVector(plumb, Math.cos(angle)),
		),
	};
};

export const project = (view: View, point: Vector) => {
	const relative = add(point, scaleVector(view.position, -1));
	const depth = dot(view.forward, relative);
	const scale = FOCAL_LENGTH / depth;

	return {
		x: CANVAS_WIDTH / 2 + dot(view.right, relative) * scale,
		y: CANVAS_HEIGHT / 2 + dot(view.down, relative) * scale,
		scale,
		depth,
	};
};

// The camera in front of a part of a plane, from where it fills the canvas
export const getFacingPose = (
	{origin, x, y}: Plane,
	part: {
		readonly left: number;
		readonly top: number;
		readonly width: number;
		readonly height: number;
	},
): Pose => {
	const center = add(
		origin,
		add(
			scaleVector(x, part.left + part.width / 2),
			scaleVector(y, part.top + part.height / 2),
		),
	);
	const partWidth = part.width * Math.sqrt(dot(x, x));

	return {
		target: center,
		position: add(
			center,
			scaleVector(
				normalize(cross(x, y)),
				(-FOCAL_LENGTH * partWidth) / CANVAS_WIDTH,
			),
		),
		roll: 0,
	};
};

// Maps the pixels of a plane to the pixels of the canvas
export const getHomography = (view: View, plane: Plane): Matrix => {
	const columns = [
		plane.x,
		plane.y,
		add(plane.origin, scaleVector(view.position, -1)),
	].map((vector) => {
		const depth = dot(view.forward, vector);
		return [
			FOCAL_LENGTH * dot(view.right, vector) + (CANVAS_WIDTH / 2) * depth,
			FOCAL_LENGTH * dot(view.down, vector) + (CANVAS_HEIGHT / 2) * depth,
			depth,
		];
	});

	return [0, 1, 2].flatMap((row) =>
		columns.map((column) => column[row]),
	) as unknown as Matrix;
};

export const multiply = (a: Matrix, b: Matrix) =>
	[0, 1, 2].flatMap((row) =>
		[0, 1, 2].map(
			(column) =>
				a[row * 3] * b[column] +
				a[row * 3 + 1] * b[3 + column] +
				a[row * 3 + 2] * b[6 + column],
		),
	) as unknown as Matrix;

export const invert = ([a, b, c, d, e, f, g, h, i]: Matrix): Matrix => {
	const determinant =
		a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);

	return [
		(e * i - f * h) / determinant,
		(c * h - b * i) / determinant,
		(b * f - c * e) / determinant,
		(f * g - d * i) / determinant,
		(a * i - c * g) / determinant,
		(c * d - a * f) / determinant,
		(d * h - e * g) / determinant,
		(b * g - a * h) / determinant,
		(a * e - b * d) / determinant,
	];
};

export const toMatrix3d = ([a, b, c, d, e, f, g, h, i]: Matrix) =>
	`matrix3d(${[a, d, 0, g, b, e, 0, h, 0, 0, i, 0, c, f, 0, i]
		.map((value) => value / i)
		.join(', ')})`;
