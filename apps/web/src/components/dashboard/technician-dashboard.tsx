import { getWorkOrders } from "@/lib/api/work-orders";
import type { Session } from "@/lib/roles";
import { TechnicianHome } from "./technician-home";

interface TechnicianDashboardProps {
  session: Session;
}

/**
 * Home del Técnico: pantalla operativa mobile-first, sin KPIs financieros
 * ni ranking de compañeros. El nombre viaja en el JWT (ver JwtPayload en el
 * backend), así que no hace falta GET /users/:id (ADMIN/COORDINATOR-only)
 * para saludar al técnico por su nombre.
 *
 * Todo lo demás se deriva de GET /work-orders, que el backend ya limita a
 * las órdenes asignadas al técnico — ningún cálculo aquí expone datos de
 * otros técnicos ni requiere cambios de backend.
 *
 * Este componente solo trae los datos y marca la hora; TechnicianHome (del
 * lado del celular) decide si muestra esto o lo guardado en el celular.
 */
export async function TechnicianDashboard({ session }: TechnicianDashboardProps) {
  const workOrders = await getWorkOrders();
  return (
    <TechnicianHome
      name={session.name}
      serverOrders={workOrders}
      renderedAt={new Date().toISOString()}
    />
  );
}
