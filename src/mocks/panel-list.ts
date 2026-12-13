/*
 * Lista cargada por la Alcaldía de Cali y los posibles duplicados que encontró
 * Temis (A1, A1a). La API todavía no tiene estas rutas. Solo datos enmascarados.
 */

export interface PersonRecord {
	/** `Cédula ···· 1290` */
	document: string;
	/** `Mar** L***` */
	name: string;
	/** `··· 8812` */
	phone: string;
	zone: string;
	supports: string;
}

export interface DuplicateCase {
	code: string;
	maskedDocument: string;
	/** "Coincide con": la otra fuente. */
	matchesWith: string;
	reason: string;
	certainty: 'high' | 'medium';
	percent: number;
	/** Para el subtítulo de A1a: "coinciden nombre y celular". */
	matchDetail: string;
	ours: PersonRecord;
	theirs: PersonRecord;
}

export const DEFAULT_LIST_FILE = 'censo_comerciantes_cali.xlsx';

export const listStats = {
	valid: 1284,
	inconsistencies: 37,
	withoutCensus: 52,
} as const;

export const duplicateCases: ReadonlyArray<DuplicateCase> = [
	{
		code: 'RX-7K2F',
		maskedDocument: '···· 4567',
		matchesWith: 'Gobierno nacional',
		reason: 'Mismo documento',
		certainty: 'high',
		percent: 98,
		matchDetail: 'coincide el documento',
		ours: { document: 'Cédula ···· 4567', name: 'Ana** P****', phone: '··· 1102', zone: 'Comuna 13', supports: 'Ninguno' },
		theirs: { document: 'Cédula ···· 4567', name: 'Ana** P****', phone: '··· 1102', zone: 'Comuna 13', supports: 'Dinero · 3 dic' },
	},
	{
		code: 'RX-3P9A',
		maskedDocument: '···· 1290',
		matchesWith: 'Privado',
		reason: 'Nombre y celular',
		certainty: 'medium',
		percent: 61,
		matchDetail: 'coinciden nombre y celular',
		ours: { document: 'Cédula ···· 1290', name: 'Mar** L***', phone: '··· 8812', zone: 'Comuna 3', supports: 'Ninguno' },
		theirs: { document: 'PPT ···· 3301', name: 'Mar** L***', phone: '··· 8812', zone: 'Comuna 3', supports: 'Kit de trabajo · 5 dic' },
	},
	{
		code: 'RX-8M1C',
		maskedDocument: '···· 8833',
		matchesWith: 'Gobierno nacional',
		reason: 'Mismo puesto',
		certainty: 'medium',
		percent: 55,
		matchDetail: 'coincide el puesto',
		ours: { document: 'Cédula ···· 8833', name: 'Jos* R*****', phone: '··· 6120', zone: 'Comuna 9', supports: 'Ninguno' },
		theirs: { document: 'Cédula ···· 2716', name: 'Lui* R*****', phone: '··· 4471', zone: 'Comuna 9', supports: 'Dinero · 3 dic' },
	},
	{
		code: 'RX-5T2B',
		maskedDocument: '···· 7710',
		matchesWith: '3 registros más',
		reason: 'Mismo celular',
		certainty: 'medium',
		percent: 70,
		matchDetail: 'coincide el celular con 3 registros',
		ours: { document: 'Cédula ···· 7710', name: 'Car*** M****', phone: '··· 3388', zone: 'Comuna 15', supports: 'Ninguno' },
		theirs: { document: 'Cédula ···· 5094', name: 'Fer***** M****', phone: '··· 3388', zone: 'Comuna 15', supports: 'Mercado · 9 dic' },
	},
];
