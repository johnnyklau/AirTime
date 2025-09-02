import { ExerciseCard } from '@/components/ExerciseCard';
import Layout from '@/components/Layout';
import { useExerciseStore } from '@/lib/store';
import { useTheme } from '@/lib/theme/ThemeProvider';
import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text } from 'react-native';

export default function ExerciseScreen() {
    const { exercises, loading, error, fetchExercises, hasData, initializeData } = useExerciseStore();
    const { colors } = useTheme();
    const [refreshing, setRefreshing] = useState(false);
    const shouldRefetch = useRef(false);

    useEffect(() => {
        initializeData();
    }, [initializeData]);

    const onRefresh = async () => {
        setRefreshing(true);
        await fetchExercises();
        setRefreshing(false);
    };

    useFocusEffect(
        useCallback(() => {
            if (shouldRefetch.current) {
                fetchExercises();
                shouldRefetch.current = false;
            }
        }, [fetchExercises])
    );

    const handleExerciseDeleted = async () => {
        await fetchExercises();
    };

    if ((loading && !hasData()) || error) {
        return (
            <Layout
                title='Exercises'
                headerComponent={
                    <Pressable className='px-3 py-2 bg-green-400 border border-white'>
                        <Text style={{ color: colors.text }}>CREATE</Text>
                    </Pressable>
                }
            >
                <></>
            </Layout>
        );
    }

    return (
        <Layout
            title='Exercises'
            headerComponent={
                <Link href={`/exercises/_create`} asChild>
                    <Pressable className='px-3 py-2 bg-green-400 border border-white' onPress={() => shouldRefetch.current = true}>
                        <Text style={{ color: colors.text }}>CREATE</Text>
                    </Pressable>
                </Link>
            }
        >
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
                {exercises.map((exercise, index) => (
                    <ExerciseCard
                        key={`${exercise.uuid}-${index}`}
                        exercise={exercise}
                        onDelete={handleExerciseDeleted}
                    />
                ))}
            </ScrollView>
        </Layout>
    )
}