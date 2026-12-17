import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Card } from '@/presentation/components/Card';
import { GLOSSARY } from '@/presentation/content/glossary';
import { colors, radius, spacing, typography } from '@/presentation/theme';

/** Accent- and case-insensitive, so "imc" finds "IMC" and "energia" finds "Energía". */
function normalize(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export default function GlossaryScreen() {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');

  const sections = useMemo(() => {
    const needle = normalize(query.trim());
    if (!needle) return GLOSSARY;
    return GLOSSARY.map((section) => ({
      ...section,
      terms: section.terms.filter((item) =>
        normalize(`${item.term} ${item.aka ?? ''} ${item.definition}`).includes(needle)
      ),
    })).filter((section) => section.terms.length > 0);
  }, [query]);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxl }]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      <View style={styles.search}>
        <Ionicons name="search" size={18} color={colors.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar: IMC, masa magra, déficit…"
          placeholderTextColor={colors.textMuted}
          style={styles.searchInput}
          autoCorrect={false}
          clearButtonMode="while-editing"
        />
      </View>

      {sections.length === 0 && (
        <Text style={styles.empty}>No hay términos que coincidan con “{query.trim()}”.</Text>
      )}

      {sections.map((section) => (
        <Card key={section.title} title={section.title}>
          <View style={styles.terms}>
            {section.terms.map((item) => (
              <View key={item.term} style={styles.term}>
                <Text style={styles.termName}>
                  {item.term}
                  {item.aka ? <Text style={styles.aka}>{`  ·  ${item.aka}`}</Text> : null}
                </Text>
                <Text style={styles.definition}>{item.definition}</Text>
              </View>
            ))}
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
  },
  searchInput: {
    ...typography.body,
    flex: 1,
    color: colors.textPrimary,
    paddingVertical: spacing.md,
  },
  empty: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  terms: {
    gap: spacing.lg,
  },
  term: {
    gap: spacing.xs,
  },
  termName: {
    ...typography.label,
    color: colors.textPrimary,
  },
  aka: {
    ...typography.caption,
    color: colors.textMuted,
  },
  definition: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 20,
  },
});
