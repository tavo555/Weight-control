import { useAutoHealthImport } from '@/presentation/viewmodels/useAutoHealthImport';

/** Renders nothing; exists to run the background import inside the data provider. */
export function AutoHealthImport() {
  useAutoHealthImport();
  return null;
}
