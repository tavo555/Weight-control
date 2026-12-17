import type { ActivityStatus } from '@/domain/health/ports';

/** Why the app cannot read Samsung Health directly, in terms of what the user can do. */
export function watchProblemText(status: ActivityStatus): string {
  if (status.access === 'NOT_GRANTED') {
    return 'Samsung Health todavía no le da permiso a la app de leer tu actividad.';
  }
  switch (status.problem) {
    case 'NOT_LINKED':
      return 'Esta versión de la app se compiló sin el SDK de Samsung Health, así que no puede leerlo directo.';
    case 'AUTHORIZATION':
      return 'Samsung Health no dejó leer tu actividad. Revisa que su modo desarrollador siga activo.';
    case 'PLATFORM':
      return 'Samsung Health no está listo: ábrelo, acepta sus términos o actualízalo.';
    default:
      return 'No se pudo leer Samsung Health.';
  }
}

/**
 * Whether asking Samsung Health again can help: there is something left to
 * allow, and the build has the SDK.
 */
export function canAskWatch(status: ActivityStatus): boolean {
  if (status.problem === 'NOT_LINKED') return false;
  return status.access !== 'GRANTED' || !status.bodyComposition;
}

/** The button's label, after what is still missing. */
export function watchAskLabel(status: ActivityStatus): string {
  if (status.access === 'NOT_GRANTED') return 'Conectar Samsung Health';
  if (status.access === 'GRANTED') return 'Permitir músculo y agua';
  return 'Reintentar con Samsung Health';
}

/** Where muscle and water come from, or why they are still typed by hand. */
export function compositionText(status: ActivityStatus): string {
  if (status.bodyComposition) return 'Directo de Samsung Health, de cada medición del reloj.';
  if (status.access === 'UNAVAILABLE') {
    return 'Se capturan a mano mientras la app no pueda leer Samsung Health.';
  }
  return 'Samsung Health todavía no le da permiso a la app de leer tu composición corporal, así que se capturan a mano.';
}
