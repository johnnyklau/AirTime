import { useExerciseStore } from "@/lib/store";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { Exercise } from "@/lib/types/dataTypes";
import { useRouter } from 'expo-router';
import { useRef } from 'react';
import { Alert, Animated, Pressable, Text, TouchableOpacity, View } from "react-native";
import { PanGestureHandler, State } from "react-native-gesture-handler";

type ExerciseProps = {
    key: string,
    exercise: Exercise,
    onPress?: (exercise: Exercise) => void,
    onDelete?: () => void
}

export const ExerciseCard = (props: ExerciseProps) => {
    const { colors } = useTheme();
    const { deleteExercise } = useExerciseStore();
    const translateX = useRef(new Animated.Value(0)).current;
    const DELETE_BUTTON_WIDTH = 80;
    const router = useRouter();

    const handlePress = () => {
        if (props.onPress) {
            props.onPress(props.exercise);
        } else {
            router.push(`/exercises/${props.exercise.uuid}`);
        }
    };

    const handleDelete = () => {
        Alert.alert(
            'Delete Exercise',
            `Are you sure you want to delete "${props.exercise.name}"?`,
            [
                {
                    text: 'Cancel',
                    style: 'cancel'
                },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await deleteExercise(props.exercise.uuid);
                            if (props.onDelete) {
                                props.onDelete();
                            }
                        } catch (error) {
                            Alert.alert('Error', 'Failed to delete exercise');
                            console.error('Delete error:', error);
                        }
                    }
                }
            ]
        );
    }

    const onGestureEvent = (event: any) => {
        const { translationX } = event.nativeEvent;
        const clampedX = Math.min(0, translationX);
        translateX.setValue(clampedX);
    };

    const onHandlerStateChange = (event: any) => {
        if (event.nativeEvent.oldState === State.ACTIVE) {
            const { translationX } = event.nativeEvent;

            if (translationX < -DELETE_BUTTON_WIDTH / 2) {
                Animated.spring(translateX, {
                    toValue: -DELETE_BUTTON_WIDTH,
                    useNativeDriver: true,
                }).start();
            } else {
                Animated.spring(translateX, {
                    toValue: 0,
                    useNativeDriver: true,
                }).start();
            }
        }
    };

    return (

        <View className="relative m-3">
            <View
                className="absolute right-0 top-0 bottom-0 justify-center items-end bg-red-500 rounded-r-xl pr-4 w-[80vw] border border-white"
            >
                <TouchableOpacity
                    onPress={handleDelete}
                    className="justify-center items-center"
                >
                    <Text className="text-white font-semibold">Delete</Text>
                </TouchableOpacity>
            </View>

            <PanGestureHandler
                onGestureEvent={onGestureEvent}
                onHandlerStateChange={onHandlerStateChange}
                activeOffsetX={[-10, 10]}
            >
                <Animated.View
                    className="flex-row border border-white rounded-xl p-3 items-center"
                    style={{
                        backgroundColor: colors.secondBackground,
                        transform: [{ translateX }]
                    }}
                >
                    <Pressable className="flex-1 mr-3" onPress={handlePress}>
                        <Text className="text-2xl" style={{ color: colors.text }}>{props.exercise.name}</Text>
                        {props.exercise.description && <Text className="text-lg pl-3" style={{ color: colors.text }}>{props.exercise.description}</Text>}
                    </Pressable>
                </Animated.View>
            </PanGestureHandler>
        </View>
    );
};
