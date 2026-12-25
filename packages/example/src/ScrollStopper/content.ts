import {zColor} from '@remotion/zod-types';
import {createContext, useContext} from 'react';
import {z} from 'zod';

const layer = z.object({
	before: z.string(),
	name: z.string(),
	effect: z.string(),
});

export const scrollStopperSchema = z.object({
	// The plain sentence of the first second, line by line
	still: z.array(z.string()).length(3),
	// Gets stuck onto the sentence once it moves
	sticker: z.string(),
	scrolledPast: z.string(),
	// The four layers which turn the sentence into a video. Each one is brought in
	// by a cursor of the same name.
	typography: layer,
	color: layer,
	motion: layer,
	sound: layer,
	// Follows once the music is on
	win: z.object({before: z.string(), key: z.string()}),
	// Shown above the laptop. "\n" starts a new line.
	imagine: z.string(),
	yourBrand: z.array(z.string()).length(3),
	// The example ads. They are made up.
	exampleLabel: z.string(),
	ads: z
		.array(z.object({business: z.string(), key: z.string(), rest: z.string()}))
		.length(5),
	// What the video is made of, from the bottom layer to the top one
	ingredients: z.array(z.string()).length(5),
	// The first line makes room for the second one
	callback: z.array(z.string()).length(2),
	offer: z.array(z.string()).min(1).max(3),
	callToAction: z.string(),
	keyword: z.string().min(1).max(8),
	// The @ or the brand to show at the end. Set it to null to leave it out.
	signature: z.string().nullable(),
	colors: z.object({
		orange: zColor(),
		blue: zColor(),
		yellow: zColor(),
		pink: zColor(),
		mint: zColor(),
		violet: zColor(),
	}),
	// Files in public/ or URLs. Set one to null to leave it out.
	soundtrack: z.string().nullable(),
	narration: z.string().nullable(),
});

export type ScrollStopperProps = z.infer<typeof scrollStopperSchema>;

export const defaultScrollStopperProps: ScrollStopperProps = {
	still: ['Isto é um', 'texto', 'parado.'],
	sticker: 'nada',
	scrolledPast: 'Você ia passar reto.',
	typography: {before: 'Com', name: 'tipografia', effect: 'ele ganha voz.'},
	color: {before: 'Com', name: 'cor', effect: 'ganha clima.'},
	motion: {before: 'Com', name: 'movimento', effect: 'ganha vida.'},
	sound: {before: 'E com', name: 'som', effect: '…'},
	win: {before: 'ganha', key: 'você'},
	imagine: 'Agora imagina\ncom a sua marca.',
	yourBrand: ['sua', 'marca', 'aqui'],
	exampleLabel: 'exemplo',
	ads: [
		{business: 'barbearia', key: 'barba', rest: 'de Zeus.'},
		{business: 'salão', key: 'cabelo', rest: 'de deusa.'},
		{business: 'academia', key: 'corpo', rest: 'de bronze.'},
		{business: 'pet shop', key: 'banho', rest: 'de rainha.'},
		{business: 'ótica', key: 'visão', rest: 'imperial.'},
	],
	ingredients: ['roteiro', 'design', 'animação', 'voz', 'trilha'],
	callback: ['Viu?', 'Você não passou reto.'],
	offer: ['Quer vídeos', 'assim?'],
	callToAction: 'Comenta',
	keyword: 'QUERO',
	signature: null,
	colors: {
		orange: '#ff5a1f',
		blue: '#2b3bf2',
		yellow: '#ffc62e',
		pink: '#ff8fc0',
		mint: '#7fe0c0',
		violet: '#8f7bff',
	},
	soundtrack: 'scroll-stopper/soundtrack.mp3',
	narration: 'scroll-stopper/narration.mp3',
};

export const ContentContext = createContext<ScrollStopperProps>(
	defaultScrollStopperProps,
);

export const useContent = () => useContext(ContentContext);
