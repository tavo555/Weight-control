import { Ionicons } from '@expo/vector-icons';
import { Platform, StyleSheet, Text, View } from 'react-native';

import {
  HEALTH_RECORD_LABELS,
  type ActivityStatus,
  type HealthRecordKind,
} from '@/domain/health/ports';
import type { HealthImportResult } from '@/domain/usecases/importHealthData';
import { Button } from '@/presentation/components/Button';
import { CaloriesCheckView } from '@/presentation/components/CaloriesCheckView';
import { Card } from '@/presentation/components/Card';
import { StepsCheckView } from '@/presentation/components/StepsCheckView';
import {
  canAskWatch,
  compositionText,
  watchAskLabel,
  watchProblemText,
} from '@/presentation/content/watchStatus';
import { colors, radius, spacing, typography } from '@/presentation/theme';
import { formatDateTime } from '@/presentation/utils/date';
import { useCaloriesCheck } from '@/presentation/viewmodels/useCaloriesCheck';
import { useHealthConnect } from '@/presentation/viewmodels/useHealthConnect';
import { useStepsCheck } from '@/presentation/viewmodels/useStepsCheck';

export function HealthConnectCard() {
  const {
    availability,
    grantedKinds,
    watch,
    state,
    lastResult,
    busy,
    connect,
    connectWatch,
    importNow,
    openSettings,
  } = useHealthConnect();
  const stepsCheck = useStepsCheck();
  const caloriesCheck = useCaloriesCheck();

  if (Platform.OS !== 'android') {
    return (
      <Card title="Samsung Health" subtitle="Solo disponible en Android">
        <Text style={styles.body}>
          Health Connect es una API de Android. En esta plataforma la captura sigue siendo manual.
        </Text>
      </Card>
    );
  }

  if (availability !== 'AVAILABLE') {
    return (
      <Card title="Samsung Health" subtitle="Health Connect no está disponible">
        <Text style={styles.body}>
          {availability === 'UPDATE_REQUIRED'
            ? 'Health Connect necesita actualizarse desde Play Store.'
            : 'Desde Android 14 viene integrado. En versiones anteriores instálalo desde Play Store.'}
        </Text>
      </Card>
    );
  }

  const connected = grantedKinds.length > 0;

  return (
    <Card
      title="Samsung Health"
      subtitle={connected ? 'Conectado vía Health Connect' : 'Sin conectar'}>
      {connected ? (
        <View style={styles.rows}>
          <Text style={styles.label}>Datos que llegan</Text>
          <View style={styles.chips}>
            {grantedKinds.map((kind) => (
              <Chip key={kind} label={HEALTH_RECORD_LABELS[kind]} />
            ))}
          </View>

          {lastResult && (
            <MissingNotice
              received={lastResult.received}
              fromWatch={watch?.bodyComposition ?? false}
            />
          )}

          {watch && <WatchAccess status={watch} />}

          <Text style={styles.meta}>
            {state.lastImportedAt
              ? `Última importación: ${formatDateTime(state.lastImportedAt)}`
              : 'Todavía no has importado nada'}
          </Text>

          {lastResult && <Text style={styles.meta}>{lastImportText(lastResult)}</Text>}

          {state.lastError && <Text style={styles.error}>{state.lastError}</Text>}
        </View>
      ) : (
        <Text style={styles.body}>
          Conecta Health Connect para que tu Galaxy Watch llene solo el peso y la grasa, y para leer
          tus calorías totales del día; después, Samsung Health puede darte directo tu actividad, tu
          músculo y tu agua. Recuerda habilitar los tipos de datos en Samsung Health → Ajustes →
          Health Connect.
        </Text>
      )}

      <Button
        label={connected ? 'Importar ahora' : 'Conectar Health Connect'}
        onPress={() => void (connected ? importNow() : connect())}
        loading={busy}
        style={styles.action}
      />
      {connected && (
        <>
          {watch && canAskWatch(watch) && (
            <Button
              label={watchAskLabel(watch)}
              icon="watch-outline"
              variant="secondary"
              onPress={() => void connectWatch()}
              loading={busy}
              style={styles.action}
            />
          )}
          <Button
            label="Revisar pasos de hoy"
            icon="footsteps-outline"
            variant="secondary"
            onPress={() => void stepsCheck.run()}
            loading={stepsCheck.busy}
            style={styles.action}
          />
          {stepsCheck.result && <StepsCheckView result={stepsCheck.result} />}
          <Button
            label="Revisar calorías por app"
            icon="flame-outline"
            variant="secondary"
            onPress={() => void caloriesCheck.run()}
            loading={caloriesCheck.busy}
            style={styles.action}
          />
          {caloriesCheck.result && <CaloriesCheckView result={caloriesCheck.result} />}
        </>
      )}
      <Button
        label="Abrir ajustes de Health Connect"
        variant="secondary"
        onPress={openSettings}
        style={styles.action}
      />
    </Card>
  );
}

function lastImportText(result: HealthImportResult): string {
  const { measurementsImported, daysImported, watchDays, compositionFilled } = result;
  const activity =
    watchDays > 0
      ? `; la actividad de ${watchDays} ${watchDays === 1 ? 'día' : 'días'} vino directo de Samsung Health`
      : '';
  const composition =
    compositionFilled > 0
      ? ` El músculo y el agua de ${compositionFilled} ${compositionFilled === 1 ? 'medición' : 'mediciones'} llegaron de Samsung Health.`
      : '';
  return `${measurementsImported} mediciones y ${daysImported} días de energía en la última pasada${activity}.${composition}`;
}

/**
 * Health Connect has no skeletal muscle record: unless Samsung Health hands it
 * over, it is worth saying why the field stays empty.
 */
function MissingNotice({ received, fromWatch }: { received: HealthRecordKind[]; fromWatch: boolean }) {
  const expected: HealthRecordKind[] = fromWatch
    ? ['WEIGHT', 'BODY_FAT', 'ENERGY_TOTAL']
    : ['WEIGHT', 'BODY_FAT', 'BODY_WATER', 'ENERGY_TOTAL'];
  const missing = expected
    .filter((kind) => !received.includes(kind))
    .map((kind) => HEALTH_RECORD_LABELS[kind]);
  if (fromWatch && missing.length === 0) return null;

  return (
    <View style={styles.notice}>
      <Ionicons name="information-circle-outline" size={16} color={colors.accent} />
      <Text style={styles.noticeText}>
        {fromWatch
          ? `No llegó de Health Connect: ${missing.join(', ')}.`
          : 'El músculo esquelético se captura a mano: Health Connect no tiene un tipo de registro para ese dato, aunque tu reloj lo mida.' +
            (missing.length > 0 ? ` Tampoco llegó: ${missing.join(', ')}.` : '')}
      </Text>
    </View>
  );
}

/** What arrives straight from Samsung Health, which Health Connect alone cannot give. */
function WatchAccess({ status }: { status: ActivityStatus }) {
  const granted = status.access === 'GRANTED';
  return (
    <View style={styles.rows}>
      <Text style={styles.label}>Actividad del reloj</Text>
      <Text style={granted ? styles.meta : styles.warning}>
        {granted
          ? 'Directo de Samsung Health, la misma que marca el reloj.'
          : `${watchProblemText(status)} Mientras, sale de Health Connect, que solo trae la de los ejercicios.`}
      </Text>
      {status.problem !== 'NOT_LINKED' && (
        <>
          <Text style={styles.label}>Músculo y agua</Text>
          <Text style={status.bodyComposition ? styles.meta : styles.warning}>
            {compositionText(status)}
          </Text>
        </>
      )}
      {status.detail && <Text style={styles.meta}>{`Samsung Health dice: ${status.detail}`}</Text>}
    </View>
  );
}

function Chip({ label }: { label: string }) {
  return (
    <View style={styles.chip}>
      <Text style={styles.chipText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  body: {
    ...typography.body,
    color: colors.textSecondary,
  },
  rows: {
    gap: spacing.sm,
  },
  label: {
    ...typography.label,
    color: colors.textSecondary,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
  },
  chip: {
    backgroundColor: colors.successSoft,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
  },
  chipText: {
    ...typography.caption,
    color: colors.success,
  },
  meta: {
    ...typography.caption,
    color: colors.textMuted,
  },
  error: {
    ...typography.caption,
    color: colors.danger,
  },
  warning: {
    ...typography.caption,
    color: colors.warning,
    lineHeight: 17,
  },
  notice: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: colors.accentSoft,
    borderRadius: radius.sm,
    padding: spacing.md,
  },
  noticeText: {
    ...typography.caption,
    color: colors.textSecondary,
    flex: 1,
    lineHeight: 17,
  },
  action: {
    marginTop: spacing.md,
  },
});
