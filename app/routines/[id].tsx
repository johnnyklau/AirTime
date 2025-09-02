import { ExerciseCard } from "@/components/ExerciseCard";
import Layout from "@/components/Layout";
import { useExerciseStore, useRoutineStore } from "@/lib/store";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { Exercise } from "@/lib/types/dataTypes";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";

export default function ViewRoutine() {
    const { colors } = useTheme();
    const router = useRouter();
    const { id } = useLocalSearchParams();
    
    // Zustand stores
    const { 
        currentRoutine: routine, 
        loading: routineLoading, 
        error: routineError, 
        updateRoutine,
        fetchRoutineById,
        removeExerciseFromRoutine,
        clearCurrentRoutine
    } = useRoutineStore();
    
    const { 
        exercises: allExercises, 
        routineExercises, 
        loading: exercisesLoading, 
        error: exercisesError, 
        fetchMultipleExercises, 
        fetchExercises: refetchExercises,
        clearRoutineExercises
    } = useExerciseStore();
    
    const [showAddExerciseModal, setShowAddExerciseModal] = useState(false);

    const [editing, setEditing] = useState(false);
    const [name, setName] = useState('');
    const [exercisesFetched, setExercisesFetched] = useState(false);
    const [availableExercises, setAvailableExercises] = useState<Exercise[]>([]);

    useEffect(() => {
        if (id) {
            setExercisesFetched(false);
            clearRoutineExercises();
            clearCurrentRoutine();
            fetchRoutineById(id as string);
        }
    }, [id, fetchRoutineById, clearRoutineExercises, clearCurrentRoutine]);

    useEffect(() => {
        if (routine) {
            setName(routine.name);
        }
    }, [routine]);

    useEffect(() => {
        if (routine && !exercisesFetched) {
            if (routine.exercises && routine.exercises.length > 0) {
                fetchMultipleExercises(routine.exercises);
            } else {
                // Clear routine exercises if routine has no exercises
                clearRoutineExercises();
            }
            setExercisesFetched(true);
        }
    }, [routine, fetchMultipleExercises, exercisesFetched, clearRoutineExercises]);

    useEffect(() => {
        if (showAddExerciseModal && allExercises.length === 0) {
            refetchExercises();
        }
    }, [showAddExerciseModal, allExercises.length, refetchExercises]);

    useEffect(() => {
        if (allExercises.length > 0 && routine) {
            const currentExercises = routine.exercises || [];
            const filtered = allExercises.filter(exercise =>
                !currentExercises.some(routineExercise => routineExercise.uuid === exercise.uuid)
            );
            setAvailableExercises(filtered);
        }
    }, [allExercises, routine]);

    // Cleanup effect when component unmounts
    useEffect(() => {
        return () => {
            clearCurrentRoutine();
            clearRoutineExercises();
        };
    }, [clearCurrentRoutine, clearRoutineExercises]);

    const handleExercisePress = (exercise: Exercise) => {
        router.push(`/exercises/${exercise.uuid}?routineId=${id}`);
    };

    const handleAddExercise = async (exercise: Exercise) => {
        if (routine && id) {
            try {
                await updateRoutine(id as string, {
                    name: routine.name,
                    exercises: [...routine.exercises, exercise]
                });

                fetchMultipleExercises([...routine.exercises, exercise]);
                setShowAddExerciseModal(false);
            } catch (error) {
                console.error('Failed to add exercise to routine:', error);
            }
        }
    };

    const handleRemoveExercise = async (exerciseId: string) => {
        if (routine && id) {
            try {
                await removeExerciseFromRoutine(id as string, exerciseId);

                const updatedExercises = routine.exercises.filter(ex => ex.uuid !== exerciseId);
                if (updatedExercises.length > 0) {
                    fetchMultipleExercises(updatedExercises);
                } else {
                    setExercisesFetched(false);
                }
            } catch (error) {
                console.error('Failed to remove exercise from routine:', error);
            }
        }
    };

    const handleSave = async () => {
        if (id) {
            try {
                await updateRoutine(id as string, {
                    name: name.trim(),
                });
                setEditing(false);
            } catch (error) {
                console.error('Failed to save routine:', error);
            }
        }
    };

    const handleCancel = () => {
        if (routine) {
            setName(routine.name);
        }
        setEditing(false);
    };

    if (routineLoading || routineError || !routine) {
        return (
            <Layout>
                <Text>Loading routine...</Text>
            </Layout>
        );
    }

    return (
        <Layout showBack={true} headerComponent={
            <View>
                {!editing ?
                    <View className="flex-row gap-2">
                        <TouchableOpacity className='px-3 py-2 bg-green-400 border border-white' onPress={() => setShowAddExerciseModal(true)}>
                            <Text style={{ color: colors.text }}>ADD</Text>
                        </TouchableOpacity>
                        <TouchableOpacity className='px-3 py-2 bg-sky-400 border border-white' onPress={() => { setEditing(true) }}>
                            <Text style={{ color: colors.text }}>EDIT</Text>
                        </TouchableOpacity>
                    </View>
                    :
                    <View className='flex-row gap-2'>
                        <TouchableOpacity className='px-3 py-2 bg-green-400 border border-white' onPress={() => { handleSave() }}>
                            <Text style={{ color: colors.text }}>SAVE</Text>
                        </TouchableOpacity>
                        <TouchableOpacity className='px-3 py-2 bg-red-400 border border-white' onPress={() => { handleCancel() }}>
                            <Text style={{ color: colors.text }}>CANCEL</Text>
                        </TouchableOpacity>
                    </View>}
            </View>}
        >
            {!editing ?
                <ScrollView className='flex-1 px-3'>
                    <Text className="text-4xl font-bold text-center mb-6" style={{ color: colors.text }}>
                        {name}
                    </Text>

                    {exercisesLoading ? (
                        <Text className="text-center" style={{ color: colors.text }}>
                            Loading exercises...
                        </Text>
                    ) : exercisesError ? (
                        <Text className="text-center text-red-500" style={{ color: colors.text }}>
                            Error loading exercises
                        </Text>
                    ) : routineExercises.length > 0 ? (
                        <View className="gap-3">
                            {routineExercises.map((exercise, index) => (
                                <ExerciseCard
                                    key={`${exercise.uuid}-${index}`}
                                    exercise={exercise}
                                    onPress={handleExercisePress}
                                />
                            ))}
                        </View>
                    ) : (
                        <Text className="text-center text-gray-500" style={{ color: colors.text }}>
                            No exercises in this routine yet
                        </Text>
                    )}
                </ScrollView>
                :
                <ScrollView className='flex-1 px-3'>
                    <Text className='text-lg font-medium mb-1' style={{ color: colors.text }}>
                        Routine Name
                    </Text>
                    <TextInput
                        className="text-lg text-left pb-3 px-5 border-2 border-gray-200 rounded-3xl mb-4"
                        style={{ color: colors.text }}
                        value={name}
                        onChangeText={setName}
                        placeholder="Routine Name"
                        multiline
                    />

                    <Text className='text-lg font-medium mb-1' style={{ color: colors.text }}>
                        Exercises ({routineExercises.length})
                    </Text>
                    <View className="gap-3">
                        {routineExercises.map((exercise, index) => (
                            <View key={`${exercise.uuid}-${index}`} className="p-3 border border-gray-300 rounded-lg flex-row justify-between items-center">
                                <Text style={{ color: colors.text }}>{exercise.name}</Text>
                                <TouchableOpacity
                                    className="px-2 py-1 bg-red-500 rounded"
                                    onPress={() => handleRemoveExercise(exercise.uuid)}
                                >
                                    <Text style={{ color: 'white' }}>Remove</Text>
                                </TouchableOpacity>
                            </View>
                        ))}
                    </View>
                </ScrollView>
            }

            <Modal
                visible={showAddExerciseModal}
                animationType="slide"
                presentationStyle="pageSheet"
                onRequestClose={() => setShowAddExerciseModal(false)}
            >
                <View className="flex-1" style={{ backgroundColor: colors.background }}>
                    <View className="flex-row justify-between items-center p-4 border-b" style={{ borderBottomColor: colors.text }}>
                        <Text className="text-xl font-bold" style={{ color: colors.text }}>
                            Add Exercise
                        </Text>
                        <TouchableOpacity onPress={() => setShowAddExerciseModal(false)}>
                            <Text className="text-lg text-blue-500">Cancel</Text>
                        </TouchableOpacity>
                    </View>

                    <ScrollView className="flex-1 px-3">
                        {exercisesLoading ? (
                            <Text className="text-center mt-4" style={{ color: colors.text }}>
                                Loading exercises...
                            </Text>
                        ) : availableExercises.length > 0 ? (
                            <View className="gap-3 py-3">
                                {availableExercises.map((exercise, index) => (
                                    <Pressable
                                        key={`${exercise.uuid}-${index}`}
                                        className="border border-white rounded-xl p-3"
                                        style={{ backgroundColor: colors.secondBackground }}
                                        onPress={() => handleAddExercise(exercise)}
                                    >
                                        <Text className="text-xl" style={{ color: colors.text }}>
                                            {exercise.name}
                                        </Text>
                                        {exercise.description && (
                                            <Text className="text-sm pl-3" style={{ color: colors.text }}>
                                                {exercise.description}
                                            </Text>
                                        )}
                                    </Pressable>
                                ))}
                            </View>
                        ) : (
                            <Text className="text-center mt-4 text-gray-500" style={{ color: colors.text }}>
                                No available exercises to add
                            </Text>
                        )}
                    </ScrollView>
                </View>
            </Modal>
        </Layout>
    )
}