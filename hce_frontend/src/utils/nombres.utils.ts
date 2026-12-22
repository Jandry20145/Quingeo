// Separación de nombres y apellidos escritos en un solo campo.
//
// El servidor guarda primer/segundo nombre y apellido paterno/materno por separado.
// Cuando solo se tiene el texto completo ("De la Cruz Pérez"), las partículas como
// "de", "del" o "la" deben quedarse con la palabra a la que acompañan.

const PARTICULAS = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'san', 'santa', 'da', 'do', 'dos', 'van', 'von'])

export interface NombrePartido {
  /** Primer nombre o apellido paterno. */
  primero: string
  /** Segundo nombre o apellido materno (puede estar vacío). */
  segundo: string
}

export function partirNombre(valor?: string | null): NombrePartido {
  const palabras = valor?.trim().split(/\s+/).filter(Boolean) ?? []
  if (palabras.length === 0) return { primero: '', segundo: '' }

  // El primer elemento incluye sus partículas iniciales y la palabra que las sigue.
  let fin = 0
  while (fin < palabras.length - 1 && PARTICULAS.has(palabras[fin].toLowerCase())) {
    fin++
  }

  return {
    primero: palabras.slice(0, fin + 1).join(' '),
    segundo: palabras.slice(fin + 1).join(' '),
  }
}

const sinTildes = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Búsqueda que ignora tildes y mayúsculas: "guaman" encuentra a "Guamán". */
export function contieneTexto(texto: string, busqueda: string): boolean {
  return sinTildes(texto).includes(sinTildes(busqueda.trim()));
}
