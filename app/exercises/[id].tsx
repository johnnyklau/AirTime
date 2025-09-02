
import Layout from '@/components/Layout';
import VideoPlayer from '@/components/VideoPlayer';
import { useExerciseStore } from '@/lib/store';
import { useTheme } from '@/lib/theme/ThemeProvider';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, Text, TextInput, TouchableOpacity, View } from 'react-native';

export default function ExerciseDetailScreen() {
    const { colors } = useTheme();
    const { id, routineId } = useLocalSearchParams();
    const router = useRouter();
    
    // Zustand store
    const { 
        currentExercise: exercise, 
        loading, 
        error, 
        updateExercise,
        fetchExerciseById
    } = useExerciseStore();

    const [editing, setEditing] = useState(false);
    const [viewDesc, setViewDesc] = useState(false);

    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [video_URL, setVideoURL] = useState('');
    const [sets, setSets] = useState(3);
    const [reps, setReps] = useState(8);

    // Fetch exercise on mount
    useEffect(() => {
        if (id) {
            fetchExerciseById(id as string);
        }
    }, [id, fetchExerciseById]);

    useEffect(() => {
        if (exercise) {
            setName(exercise.name);
            setDescription(exercise.description || '');
            setVideoURL(exercise.video_url || '');
            setSets(exercise.sets || 3);
            setReps(exercise.reps || 8);
        }
    }, [exercise]);

    const handleCustomBack = () => {
        if (routineId) {
            router.push(`/routines/${routineId}`);
        } else {
            router.back();
        }
    };


    const pickVideo = async () => {
        try {
            
            const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
            
            if (permissionResult.granted === false) {
                Alert.alert('Permission Required', 'Permission to access camera roll is required!');
                return;
            }

            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Videos,
                allowsEditing: true,
                quality: 1,
            });

            if (!result.canceled && result.assets[0]) {
                setVideoURL(result.assets[0].uri);
            }
        } catch (error) {
            console.error('Error picking video:', error);
            Alert.alert('Error', 'Failed to pick video');
        }
    };

    const handleSave = async () => {
        if (id) {
            try {
                await updateExercise(id as string, {
                    name: name.trim(),
                    description: description.trim(),
                    video_url: video_URL,
                    sets: sets,
                    reps: reps
                });
                setEditing(false);
            } catch (error) {
                console.error('Failed to save exercise:', error);
            }
        }
    };

    const handleCancel = () => {
        if (exercise) {
            setName(exercise.name);
            setDescription(exercise.description || '');
            setVideoURL(exercise.video_url || ''); // Reset video URL too
        }
        setEditing(false);
    };

    if (loading || error || !exercise) {
        return (
            <Layout>
                <Text>Rah.</Text>
            </Layout>
        );
    }

    return (
        <Layout showBack={true} headerComponent={
            <View>
                {!editing ?
                    <View>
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
            </View>
        } onBackPress={handleCustomBack} >
            {!editing ?
                <View className='flex-1 relative px-3'>
                    <VideoPlayer uri={video_URL} control={true} />
                    <Pressable className='absolute bottom-10 left-0 right-0 p-3' onPress={() => { setViewDesc(!viewDesc) }}>
                        {!viewDesc ?
                            <Text className='text-xl font-bold text-center mx-auto px-5 py-3  border border-white rounded-xl bg-neutral-800/80' style={{ color: colors.text }}>{name}</Text>
                            :
                            <View className=' border border-white rounded-xl bg-neutral-800/80 mx-auto px-5 py-3'>
                                <Text className='text-xl font-bold text-center' style={{ color: colors.text }}>{name}</Text>
                                {description != '' && <Text className='text-base font-medium text-center' style={{ color: colors.text }}>{description}</Text>}
                                <Text className='text-base font-medium text-center'>Do {reps} reps of </Text>
                                <Text className='text-base font-medium text-center'></Text>
                            </View>
                        }
                    </Pressable>
                </View>
                :
                <View className='flex-1 h-screen p-5' style={{ backgroundColor: colors.secondBackground }}>
                    <Text className='text-lg font-medium mb-1' style={{ color: colors.text }}>Exercise Name</Text>
                    <TextInput
                        className="text-lg text-left pb-3 px-5 border-2 border-gray-200 rounded-3xl mb-4"
                        style={{ color: colors.text }}
                        value={name}
                        onChangeText={setName}
                        placeholder="Exercise Name"
                        multiline
                    />
                    <Text className='text-lg font-medium mb-1' style={{ color: colors.text }}>Description</Text>
                    <TextInput
                        className="text-lg text-left pb-3 px-5 border-2 border-gray-200 rounded-3xl mb-4"
                        style={{ color: colors.text }}
                        value={description}
                        onChangeText={setDescription}
                        placeholder="Optional"
                        multiline
                    />
                    <Text className='text-lg font-medium mb-1' style={{ color: colors.text }}>Video</Text>
                    <TouchableOpacity className='flex-1' onPress={pickVideo}>
                        <VideoPlayer uri={video_URL} control={false} />
                        {!video_URL && (
                            <View className='absolute inset-0 justify-center items-center bg-gray-200/50 rounded-lg'>
                                <Text className='text-lg font-medium' style={{ color: colors.text }}>
                                    Tap to select video
                                </Text>
                            </View>
                        )}
                    </TouchableOpacity>
                </View>
            }
        </Layout>
    );
}