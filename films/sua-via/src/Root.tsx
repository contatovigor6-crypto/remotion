import {Composition} from 'remotion';
import {durationInFrames, SuaVia} from './SuaVia';

export const Root = () => (
	<Composition
		id="SuaVia"
		component={SuaVia}
		width={1080}
		height={1920}
		fps={25}
		durationInFrames={durationInFrames}
	/>
);
