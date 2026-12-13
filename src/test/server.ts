import { setupServer } from 'msw/node';

export const API_URL = 'http://api.test';

/** Backend simulado a nivel de red. Cada prueba define sus handlers con `server.use(...)`. */
export const server = setupServer();
