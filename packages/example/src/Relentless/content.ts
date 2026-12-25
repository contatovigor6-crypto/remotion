import {zColor} from '@remotion/zod-types';
import {createContext, useContext} from 'react';
import {z} from 'zod';

export const relentlessSchema = z.object({
	// "dare" starts with a dare, "pain" with the video that got skipped, and
	// "machine" says who made this one
	opening: z.enum(['dare', 'pain', 'machine']),
	dare: z.object({
		start: z.array(z.string()).length(2),
		ordinary: z.string(),
		noWay: z.array(z.string()).length(2),
		again: z.array(z.string()).length(2),
		useless: z.array(z.string()).length(2),
	}),
	pain: z.object({
		yourVideo: z.string(),
		skipped: z.array(z.string()).length(3),
		again: z.array(z.array(z.string()).length(2)).length(2),
	}),
	machine: z.array(z.string()).length(4),
	// Comes after both "pain" and "machine"
	challenge: z.array(z.string()).length(3),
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
	question: z.array(z.string()).length(3),
	ingredients: z.array(z.string()),
	answer: z.array(z.string()).length(2),
	// The names of products belong into the plain text: their owners ask not to
	// distort them, and not to make them the biggest thing of the picture
	offer: z.object({
		words: z.array(z.string()).length(2),
		details: z.array(z.string()).length(3),
		note: z.string().nullable(),
	}),
	nudge: z.array(z.string()).length(3),
	callToAction: z.object({
		words: z.array(z.string()).length(2),
		details: z.string().nullable(),
	}),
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
		yourVideo: 'seu vídeo',
		skipped: ['PULARAM', 'O SEU', 'VÍDEO.'],
		again: [
			['DE', 'NOVO.'],
			['E DE', 'NOVO.'],
		],
	},
	machine: ['UMA IA', 'EDITOU', 'ESTE VÍDEO', 'INTEIRO.'],
	challenge: ['AGORA,', 'TENTA', 'PULAR ESTE.'],
	problem: ['SEU PÚBLICO', 'PULA TUDO', 'QUE PEDE', 'ATENÇÃO.'],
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
	hunger: {before: 'SEU VÍDEO CONTRA A', word: 'FOME', ad: 'hamburgueria'},
	sleep: {before: 'CONTRA O', word: 'SONO', ad: 'cafeteria'},
	laziness: {before: 'CONTRA A', word: 'PREGUIÇA', ad: 'academia'},
	roach: {before: 'CONTRA A', word: 'BARATA', ad: 'dedetizadora'},
	escape: ['NINGUÉM', 'ESCAPA.'],
	question: ['QUEM', 'EDITOU', 'ESTE VÍDEO?'],
	ingredients: ['ROTEIRO', 'DESIGN', 'ANIMAÇÃO', 'VOZ', 'TRILHA'],
	answer: ['FOI UMA', 'IA.'],
	offer: {
		words: ['EU TE', 'ENSINO'],
		details: ['a editar vídeos', 'de forma profissional', 'com o Claude.'],
		note: 'conteúdo independente, sem vínculo com a Anthropic',
	},
	nudge: ['JÁ QUE', 'O DEDO', 'TÁ AÍ…'],
	callToAction: {
		words: ['TOCA NO', 'BOTÃO'],
		details: 'e me chama no WhatsApp.',
	},
	or: 'OU…',
	scoreboard: {
		video: 'ESTE VÍDEO',
		finger: 'SEU DEDO',
		brand: 'SEU VÍDEO',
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
