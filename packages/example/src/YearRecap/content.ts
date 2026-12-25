import {zColor} from '@remotion/zod-types';
import {createContext, useContext} from 'react';
import {z} from 'zod';

const pageText = z.object({
	// Set in the italic serif, above the key word
	before: z.string(),
	// The big word
	key: z.string(),
	// Set in the italic serif, below the key word
	after: z.string(),
	// A small sticker. Leave it empty to hide it.
	note: z.string(),
});

export const yearRecapSchema = z.object({
	texts: z.object({
		months: pageText,
		flew: pageText,
		villain: pageText,
		hero: pageText,
		cut: pageText,
		present: pageText,
		people: pageText,
		breathe: pageText,
		newYear: pageText,
		outro: pageText,
	}),
	oldYear: z.string().length(4),
	// The names on the twelve windows, January to December
	people: z.array(z.string()).length(12),
	// What gets typed into the comment box of the last page
	comment: z.string(),
	primaryColor: zColor(),
	secondaryColor: zColor(),
	highlightColor: zColor(),
	studioName: z.string(),
	projectName: z.string(),
	// Shown above the laptop. "\n" starts a new line.
	caption: z.string(),
	callToAction: z.string(),
	// Files in public/ or URLs. Set one to null to leave it out.
	soundtrack: z.string().nullable(),
	narration: z.string().nullable(),
});

export type YearRecapProps = z.infer<typeof yearRecapSchema>;

export const defaultYearRecapProps: YearRecapProps = {
	texts: {
		months: {before: 'Doze', key: 'meses.', after: '', note: ''},
		flew: {
			before: 'Passaram',
			key: 'voando.',
			after: '',
			note: 'voo direto, sem escala',
		},
		villain: {
			before: 'Teve',
			key: 'vilão.',
			after: '',
			note: 'segunda-feira, de novo',
		},
		hero: {
			before: 'Teve',
			key: 'herói.',
			after: '',
			note: 'passado na hora',
		},
		cut: {before: 'Teve', key: 'corte.', after: '', note: 'sem dó'},
		present: {before: 'Teve', key: 'presente.', after: '', note: 'pra você'},
		people: {
			before: 'E teve',
			key: 'gente',
			after: 'que segurou tudo com você.',
			note: '',
		},
		breathe: {before: 'Agora,', key: 'respira.', after: '', note: ''},
		newYear: {before: 'Feliz', key: '2027', after: '', note: ''},
		outro: {
			before: 'Marca quem',
			key: 'segurou',
			after: '2026 com você.',
			note: '',
		},
	},
	oldYear: '2026',
	people: [
		'a mãe',
		'o pai',
		'o irmão',
		'a amiga',
		'o chefe',
		'o professor',
		'a vó',
		'a terapeuta',
		'o vizinho',
		'o vô',
		'o motoboy',
		'você',
	],
	comment: '@mãe @terapeuta @motoboy',
	primaryColor: '#2b3bf2',
	secondaryColor: '#ff5a1f',
	highlightColor: '#ffc62e',
	studioName: 'ateliê',
	projectName: 'retrospectiva_2026',
	caption: 'Os 12 meses de 2026\neditando a própria retrospectiva',
	callToAction: 'Marca quem segurou\n2026 com você',
	soundtrack: 'year-recap/soundtrack.mp3',
	narration: 'year-recap/narration.mp3',
};

export const ContentContext = createContext<YearRecapProps>(
	defaultYearRecapProps,
);

export const useContent = () => useContext(ContentContext);
