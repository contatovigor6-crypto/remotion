import React from 'react';
import {Ad} from './Ads';
import {useContent} from './content';
import {Desk} from './Desk';
import {Layers} from './Layers';
import {Lesson, PlainPage} from './Lesson';
import {Offer} from './Offer';
import {AD_DURATION, CUES, CUTS} from './timing';
import {Win} from './Win';

export const Video: React.FC<{readonly frame: number}> = ({frame}) => {
	const {callback} = useContent();

	return frame < CUTS.drop ? (
		<Lesson frame={frame} />
	) : frame < CUTS.desk ? (
		<Win frame={frame} />
	) : frame < CUTS.ads ? (
		<Desk frame={frame} />
	) : frame < CUTS.layers ? (
		<Ad
			index={Math.floor((frame - CUTS.ads) / AD_DURATION)}
			n={(frame - CUTS.ads) % AD_DURATION}
		/>
	) : frame < CUTS.callback ? (
		<Layers frame={frame} />
	) : frame < CUTS.offer ? (
		<PlainPage text={callback[frame < CUES.callback[1] ? 0 : 1]} />
	) : (
		<Offer frame={frame} />
	);
};
