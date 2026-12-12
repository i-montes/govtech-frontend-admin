import { z } from 'zod';

// BORRADOR / EJEMPLO: ajustar al contrato real del backend.
export const userSchema = z.object({
	id: z.string(),
	name: z.string(),
	email: z.email(),
	role: z.string(),
});

export const usersSchema = z.array(userSchema);

export type User = z.infer<typeof userSchema>;
