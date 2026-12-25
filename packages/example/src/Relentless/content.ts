import {zColor} from '@remotion/zod-types';
import {createContext, useContext} from 'react';
import {z} from 'zod';

export const relentlessSchema = z.object({
	// "dare" starts with a dare, "pain" with the ad that got skipped
	opening: z.enum(['dare', 'pain']),
	dare: z.object({
		start: z.array(z.string()).length(2),
		ordinary: z.string(),
		noWay: z.array(z.string()).length(2),
		again: z.array(z.string()).length(2),
		useless: z.array(z.string()).length(2),
	}),
	pain: z.object({
		yourAd: z.string(),
		skipped: z.array(z.string()).length(3),
		again: z.array(z.array(z.string()).length(2)).length(2),
		dare: z.array(z.string()).length(3),
	}),
	problem: z.array(z.string()).length(4),
	// What ordinary ads say while they get flicked away
	beggars: z.array(z.string()).length(6),
	quiet: z.string(),
	// The fist takes the place of the second letter
	strike: z.string().length(4),
	power: z.object({
		syllables: z.array(z.string()).length(3),
		word: z.string(),
	}),
	without: z.string(),
	pause: z.string(),
	mercy: z.string(),
	windings: z.string(),
	waffle: z.string(),
	// Four example ads. The businesses are made up.
	exampleLabel: z.string(),
	hunger: z.object({before: z.string(), word: z.string(), ad: z.string()}),
	// Cups of coffee take the place of the second and the fourth letter
	sleep: z.object({
		before: z.string(),
		word: z.string().length(4),
		ad: z.string(),
	}),
	laziness: z.object({before: z.string(), word: z.string(), ad: z.string()}),
	roach: z.object({before: z.string(), word: z.string(), ad: z.string()}),
	escape: z.array(z.string()).length(2),
	offer: z.array(z.string()).length(3),
	ingredients: z.array(z.string()),
	nudge: z.array(z.string()).length(3),
	callToAction: z.array(z.string()).length(2),
	// The @ or the brand to show at the end. Set it to null to leave it out.
	signature: z.string().nullable(),
	or: z.string(),
	scoreboard: z.object({
		video: z.string(),
		finger: z.string(),
		brand: z.string(),
		knockout: z.string(),
	}),
	colors: z.object({
		yellow: zColor(),
		ink: zColor(),
		blue: zColor(),
		pink: zColor(),
		green: zColor(),
		orange: zColor(),
		violet: zColor(),
		cyan: zColor(),
	}),
	// A file in public/ or a URL, music and voice in one. null for no sound.
	soundtrack: z.string().nullable(),
});

export type RelentlessProps = z.infer<typeof relentlessSchema>;

export const defaultRelentlessProps: RelentlessProps = {
	opening: 'dare',
	dare: {
		start: ['TENTA', 'PULAR.'],
		ordinary: 'só mais um anúncio',
		noWay: ['NEM', 'PENSAR.'],
		again: ['EU', 'DE NOVO.'],
		useless: ['NÃO', 'ADIANTA.'],
	},
	pain: {
		yourAd: 'seu anúncio',
		skipped: ['PULARAM', 'O SEU', 'ANÚNCIO.'],
		again: [
			['DE', 'NOVO.'],
			['E DE', 'NOVO.'],
		],
		dare: ['AGORA,', 'TENTA', 'PULAR ESTE.'],
	},
	problem: ['SEU CLIENTE', 'PULA TUDO', 'QUE PEDE', 'ATENÇÃO.'],
	beggars: [
		'promoção imperdível!',
		'compre já!!!',
		'por favor, olha aqui',
		'últimas unidades',
		'é só hoje!',
		'atenção! atenção!',
	],
	quiet: 'este não pede.',
	strike: 'TOMA',
	power: {syllables: ['IM', 'PLA', 'CÁ'], word: 'IMPLACÁVEL'},
	without: 'SEM',
	pause: 'PAUSA.',
	mercy: 'PENA.',
	windings: 'ENROLAÇÃO.',
	waffle: 'BLÁ BLÁ BLÁ',
	exampleLabel: 'exemplo',
	hunger: {before: 'SUA MARCA CONTRA A', word: 'FOME', ad: 'hamburgueria'},
	sleep: {before: 'CONTRA O', word: 'SONO', ad: 'cafeteria'},
	laziness: {before: 'CONTRA A', word: 'PREGUIÇA', ad: 'academia'},
	roach: {before: 'CONTRA A', word: 'BARATA', ad: 'dedetizadora'},
	escape: ['NINGUÉM', 'ESCAPA.'],
	offer: ['QUER', 'VÍDEOS', 'IMPLACÁVEIS?'],
	ingredients: ['ROTEIRO', 'DESIGN', 'ANIMAÇÃO', 'VOZ', 'TRILHA'],
	nudge: ['JÁ QUE', 'O DEDO', 'TÁ AÍ…'],
	callToAction: ['TOCA NO', 'BOTÃO.'],
	signature: null,
	or: 'OU…',
	scoreboard: {
		video: 'ESTE VÍDEO',
		finger: 'SEU DEDO',
		brand: 'SUA MARCA',
		knockout: 'K.O.',
	},
	colors: {
		yellow: '#ffd400',
		ink: '#0b0b0d',
		blue: '#1f3dff',
		pink: '#ff3d8b',
		green: '#00c26e',
		orange: '#ff6a00',
		violet: '#6b2bff',
		cyan: '#19c8ff',
	},
	soundtrack: 'relentless/dare.mp3',
};

export const ContentContext = createContext<RelentlessProps>(
	defaultRelentlessProps,
);

export const useContent = () => useContext(ContentContext);
