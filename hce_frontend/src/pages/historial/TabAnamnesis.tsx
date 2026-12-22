export interface TabAnamnesisProps {
    motivoConsulta: string;
    setMotivoConsulta: (valor: string) => void;
    enfermedadActual: string;
    setEnfermedadActual: (valor: string) => void;
}

export const TabAnamnesis = ({ motivoConsulta, setMotivoConsulta, enfermedadActual, setEnfermedadActual }: TabAnamnesisProps) => (
    <>
    <div className="mb-3 w-100"><label htmlFor="anamnesis-1-motivo-de-consulta" className="form-label">Motivo de consulta</label><textarea id="anamnesis-1-motivo-de-consulta" className="form-control w-100" rows={2} value={motivoConsulta} onChange={e=>setMotivoConsulta(e.target.value)}/></div>
    <div className="mb-3 w-100"><label htmlFor="anamnesis-2-enfermedad-actual" className="form-label">Enfermedad actual</label><textarea id="anamnesis-2-enfermedad-actual" className="form-control w-100" rows={7} value={enfermedadActual} onChange={e=>setEnfermedadActual(e.target.value)}/></div>
    </>
);