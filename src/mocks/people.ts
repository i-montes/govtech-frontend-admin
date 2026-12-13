import type { Person } from '@/features/funcionario/schemas';

/**
 * Lista del punto descargada en el celular (F05). Cada persona produce una rama
 * del semáforo; cualquier documento que no esté aquí sale "Sin historial" (F12).
 */
export const people: ReadonlyArray<Person> = [
	{
		// Verde (F08): recibió un apoyo compatible con Mercado.
		documentType: 'cc',
		documentNumber: '1012344567',
		fullName: 'María López',
		phone: '3001234521',
		received: [{ supportId: 'kit-escolar', date: '5 dic' }],
		identityDoubt: false,
	},
	{
		// Amarillo por compatibilidad (F09): no hay regla entre Kit de trabajo y Mercado.
		documentType: 'cc',
		documentNumber: '52880921',
		fullName: 'Marta Lozano',
		phone: '3157704521',
		received: [{ supportId: 'kit-trabajo', date: '5 dic' }],
		identityDoubt: false,
	},
	{
		// Amarillo por identidad (F09b): Temis duda de la identidad.
		documentType: 'cc',
		documentNumber: '1144031290',
		fullName: 'Mariana Luna',
		phone: '3209914521',
		received: [],
		identityDoubt: true,
	},
	{
		// Rojo, el caso de la demo (F10): ya recibió Mercado.
		documentType: 'cc',
		documentNumber: '1130443310',
		fullName: 'Marcela Lara',
		phone: '3012284521',
		received: [{ supportId: 'mercado', date: '3 dic' }],
		identityDoubt: false,
	},
];

/** Documento que usa la demo para "Sin historial" al entrar por enlace directo (#F12). */
export const unknownDocument = '98765432';
