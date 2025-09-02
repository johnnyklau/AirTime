import Layout from '@/components/Layout';
import { RoutineCard } from '@/components/RoutineCard';
import { useRoutineStore } from '@/lib/store';
import { useTheme } from '@/lib/theme/ThemeProvider';
import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text } from 'react-native';

export default function RoutineScreen() {
    const { routines, loading, error, fetchRoutines, hasData, initializeData } = useRoutineStore();
    const { colors } = useTheme();
    const [refreshing, setRefreshing] = useState(false);
    const shouldRefetch = useRef(false);

    // Initialize data on mount (only fetch if no persisted data)
    useEffect(() => {
        initializeData();
    }, [initializeData]);

    useFocusEffect(
        useCallback(() => {
            if (shouldRefetch.current) {
                fetchRoutines();
                shouldRefetch.current = false;
            }
        }, [fetchRoutines])
    );

    const onRefresh = async () => {
        setRefreshing(true);
        await fetchRoutines();
        setRefreshing(false);
    };



    if ((loading && !hasData()) || error) {
        return (
            <Layout title='Routines' headerComponent={
                <Pressable className='px-3 py-2 bg-green-400 border border-white'>
                    <Text style={{ color: colors.text }}>CREATE</Text>
                </Pressable>
            }>
                <></>
            </Layout>
        );
    }
    return (
        <Layout title='Routines'
            headerComponent={
                <Link href={`/routines/_create`} asChild>
                    <Pressable
                        className='px-3 py-2 bg-green-400 border border-white'
                        onPress={() => shouldRefetch.current = true}
                    >
                        <Text style={{ color: colors.text }}>CREATE</Text>
                    </Pressable>
                </Link>
            }>
            <ScrollView
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor={colors.text}
                        colors={[colors.text]}
                    />
                }
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ flexGrow: 1 }}
            >
                {routines && routines.map((routine, index) => (
                    <RoutineCard key={routine.uuid} routine={routine} />
                ))}
            </ScrollView>

        </Layout >
    )
}