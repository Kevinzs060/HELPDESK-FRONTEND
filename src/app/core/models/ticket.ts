export interface Ticket {
    ticketId: number;
    titulo: string;
    descripcionInicial: string;
    fechaCreacion: string;
    fechaActualizacion: string;
    prioridad: { nombre: string };
    estado: { nombre: string };
    cliente: { nombre: string };
    agente?: { nombre: string };
}