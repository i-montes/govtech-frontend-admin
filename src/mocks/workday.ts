/** Jornada asignada por el admin al funcionario de la demo. */
export const workday = {
	officer: {
		fullName: 'Nombre Apellido',
		documentType: 'CC',
		documentNumber: '1098765432',
		issueDate: '2010-03-15',
		phone: '3104564521',
	},
	point: { name: 'Punto Centro', entity: 'Alcaldía de Cali', city: 'Cali' },
	supportId: 'mercado',
	quantityPerPerson: 1,
	endsAt: '4:00 p. m.',
	/** Tope de entregas en amarillo por día. */
	yellowCap: 3,
	/** Tope de entregas guardadas sin señal. */
	offlineCap: 10,
} as const;

/**
 * Códigos que acepta la demo. En producción los genera y valida el backend;
 * aquí solo deciden qué rama se ve.
 */
export const demoCodes = {
	login: '1234',
	merchant: '2580',
} as const;

/** Documentos con un comportamiento especial en la demo. */
export const demoDocuments = {
	/** Con este documento el código es válido pero el celular queda pendiente de aprobación (F03). */
	pendingDevice: '22222222',
} as const;
