import { useRoutineStore } from "@/lib/store";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { Routine } from "@/lib/types/dataTypes";
import { Link } from 'expo-router';
import { useRef } from 'react';
import { Alert, Animated, Pressable, Text, TouchableOpacity, View } from "react-native";
import { PanGestureHandler, State } from 'react-native-gesture-handler';

type RoutineProps = {
    routine: Routine
    onDelete?: () => void
}

export const RoutineCard = (props: RoutineProps) => {
    const { colors } = useTheme();
    const { deleteRoutine } = useRoutineStore();
    const translateX = useRef(new Animated.Value(0)).current;
    const DELETE_BUTTON_WIDTH = 80;

    const handleDelete = () => {
        Alert.alert(
            'Delete Routine',
            `Are you sure you want to delete "${props.routine.name}"?`,
            [
                {
                    text: 'Cancel',
                    style: 'cancel',
                    onPress: () => {
                        Animated.spring(translateX, {
                            toValue: 0,
                            useNativeDriver: true,
                        }).start();
                    }
                },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await deleteRoutine(props.routine.uuid);
                            if (props.onDelete) {
                                props.onDelete();
                            }
                        } catch (error) {
                            Alert.alert('Error', 'Failed to delete routine');
                            console.error('Delete error:', error);
                        }
                    }
                }
            ]
        );
    };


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
                activeOffsetX={[-10, 0]}
            >
                <Animated.View
                    className="flex-row border border-white rounded-xl p-3 items-center"
                    style={{
                        backgroundColor: colors.secondBackground,
                        transform: [{ translateX }]
                    }}
                >
                    <Link className="flex-1 mr-3" href={`/routines/${props.routine.uuid}`} asChild>
                        <Pressable>
                            <Text className="text-2xl" style={{ color: colors.text }}>
                                {props.routine.name}
                            </Text>
                            <Text className="text-lg" style={{ color: colors.text }}>
                                {props.routine.exercises.length} exercises
                            </Text>
                        </Pressable>
                    </Link>
                </Animated.View>
            </PanGestureHandler>
        </View>
    );
};