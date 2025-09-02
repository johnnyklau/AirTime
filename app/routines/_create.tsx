import Layout from '@/components/Layout';
import { useExerciseStore, useRoutineStore } from '@/lib/store';
import { useTheme } from '@/lib/theme/ThemeProvider';
import { Exercise, Routine } from '@/lib/types/dataTypes';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    Alert,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';

export default function CreateRoutineScreen() {
    const { colors } = useTheme();
    const { exercises, loading: exercisesLoading, hasData, initializeData } = useExerciseStore();
    const { createRoutine } = useRoutineStore();
    const router = useRouter();

    const [name, setName] = useState('');
    const [selectedExercises, setSelectedExercises] = useState<Exercise[]>([]);
    const [creating, setCreating] = useState(false);

    // Initialize exercises on mount (only fetch if no persisted data)
    useEffect(() => {
        initializeData();
    }, [initializeData]);

    const handleExerciseToggle = (exercise: Exercise) => {
        setSelectedExercises(prev => {
            if (prev.some(ex => ex.uuid === exercise.uuid)) {
                return prev.filter(ex => ex.uuid !== exercise.uuid);
            } else {
                return [...prev, exercise];
            }
        });
    };

    const handleCreate = async () => {
        if (!name.trim()) {
            Alert.alert('Error', 'Please enter a routine name');
            return;
        }

        try {
            setCreating(true);
            const newRoutine: Omit<Routine, 'uuid'> = {
                name: name.trim(),
                exercises: selectedExercises
            };

            await createRoutine(newRoutine);

            router.back();
        } catch (error) {
            Alert.alert('Error', 'Failed to create routine');
            console.error('Create routine error:', error);
        } finally {
            setCreating(false);
        }
    };

    const isExerciseSelected = (exercise: Exercise) => {
        return selectedExercises.includes(exercise);
    };

    if (exercisesLoading && !hasData()) {
        return (
            <Layout title="Create Routine">
                <Text style={{ color: colors.text }}>Loading exercises...</Text>
            </Layout>
        );
    }

    return (
        <Layout
            title="Create Routine"
            headerComponent={
                <Pressable
                    className={`px-3 py-2 border border-white ${creating ? 'bg-gray-400' : 'bg-blue-400'}`}
                    onPress={handleCreate}
                    disabled={creating}
                >
                    <Text style={{ color: colors.text }}>
                        {creating ? 'CREATING...' : 'CREATE'}
                    </Text>
                </Pressable>
            }
        >
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ flexGrow: 1, padding: 16 }}
            >
                <View className="mb-4">
                    <Text className="text-lg mb-2" style={{ color: colors.text }}>
                        Routine Name *
                    </Text>
                    <TextInput
                        className="border border-white rounded-xl p-3"
                        style={{
                            backgroundColor: colors.secondBackground,
                            color: colors.text
                        }}
                        placeholder="Enter routine name"
                        placeholderTextColor={colors.text + '80'}
                        value={name}
                        onChangeText={setName}
                    />
                </View>

                <View className="mb-4">
                    <Text className="text-lg mb-2" style={{ color: colors.text }}>
                        Selected Exercises ({selectedExercises.length})
                    </Text>
                    {selectedExercises.length > 0 && (
                        <View className="border border-green-400 rounded-xl p-3 mb-4" style={{ backgroundColor: colors.secondBackground }}>
                            {selectedExercises.map((exer, index) => {
                                const exercise = exercises.find(ex => ex === exer);
                                return (
                                    <Text key={index} className="text-sm" style={{ color: colors.text }}>
                                        {index + 1}. {exercise?.name || 'Unknown Exercise'}
                                    </Text>
                                );
                            })}
                        </View>
                    )}
                </View>

                <View className="mb-4">
                    <Text className="text-lg mb-3" style={{ color: colors.text }}>
                        Select Exercises *
                    </Text>

                    {exercises.length === 0 ? (
                        <Text className="text-center p-4" style={{ color: colors.text }}>
                            No exercises available. Create some exercises first.
                        </Text>
                    ) : (
                        exercises.map((exercise, index) => {
                            const isSelected = isExerciseSelected(exercise);
                            return (
                                <TouchableOpacity
                                    key={`${exercise.uuid}-${index}`}
                                    onPress={() => handleExerciseToggle(exercise)}
                                >
                                    <View
                                        className={`flex-row items-center border rounded-xl p-3 m-2 ${isSelected ? 'border-green-400 bg-green-100' : 'border-white'
                                            }`}
                                        style={{
                                            backgroundColor: isSelected
                                                ? '#dcfce7'
                                                : colors.secondBackground
                                        }}
                                    >
                                        <View
                                            className={`w-6 h-6 rounded-full border-2 mr-3 items-center justify-center ${isSelected ? 'border-green-500 bg-green-500' : 'border-gray-400'
                                                }`}
                                        >
                                            {isSelected && (
                                                <Text className="text-white font-bold">✓</Text>
                                            )}
                                        </View>


                                        <View className="flex-1">
                                            <Text
                                                className="text-xl"
                                                style={{ color: colors.text }}
                                            >
                                                {exercise.name}
                                            </Text>
                                            {exercise.description && (
                                                <Text
                                                    className="text-sm pl-3 mt-1"
                                                    style={{ color: colors.text + 'CC' }}
                                                >
                                                    {exercise.description}
                                                </Text>
                                            )}
                                        </View>
                                    </View>
                                </TouchableOpacity>
                            );
                        })
                    )}
                </View>
            </ScrollView>
        </Layout>
    );
}