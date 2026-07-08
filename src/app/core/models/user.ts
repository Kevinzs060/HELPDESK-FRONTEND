export interface User {
    usuarioId: number;
    nombre: string;
    email: string;
    rol: string;
    token?: string;
}