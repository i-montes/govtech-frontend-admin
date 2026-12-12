import { z } from 'zod';

export const loginSchema = z.object({
	email: z.email('Correo no válido'),
	password: z.string().min(8, 'Mínimo 8 caracteres'),
});

export type LoginInput = z.infer<typeof loginSchema>;
