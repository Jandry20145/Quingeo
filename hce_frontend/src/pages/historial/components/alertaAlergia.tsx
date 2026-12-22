import { TriangleAlert } from 'lucide-react';

export const AlertaAlergia = ({ tiene, descripcion }: { tiene: boolean, descripcion: string }) => {
    if (!tiene) return null;
    return (
        <div className="alerta-alergia" role="alert">
            <TriangleAlert size={22} aria-hidden="true" />
            <div>
                <strong>Paciente con alergias</strong>
                {descripcion || "Sin detalle: confírmelo en los antecedentes personales."}
            </div>
        </div>
    );
};
