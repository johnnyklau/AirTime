import { drizzle } from 'drizzle-orm/expo-sqlite';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { openDatabaseSync } from 'expo-sqlite';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { prepareConnection, schema } from '@/core/database';
import { DatabaseContext } from '@/core/database-context';
import migrations from '@/core/migrations/migrations';

const db = drizzle(openDatabaseSync('airtime.db'), { schema });
prepareConnection(db);

export function DatabaseProvider({ children }: { children: ReactNode }) {
  const { success, error } = useMigrations(db, migrations);
  if (error) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>AirTime could not open its data: {error.message}</Text>
      </View>
    );
  }
  return success ? <DatabaseContext value={db}>{children}</DatabaseContext> : null;
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  message: { textAlign: 'center' },
});
