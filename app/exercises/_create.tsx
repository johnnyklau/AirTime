import Layout from '@/components/Layout';
import VideoPlayer from '@/components/VideoPlayer';
import { useExerciseStore } from '@/lib/store';
import { useTheme } from '@/lib/theme/ThemeProvider';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Text, TextInput, TouchableOpacity, View } from 'react-native';

export default function CreateExerciseScreen() {
    const { colors } = useTheme();
    const { routineId } = useLocalSearchParams();
    const router = useRouter();
    const { createExercise, loading } = useExerciseStore();

    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [video_URL, setVideoURL] = useState('');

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

    const handleCreate = async () => {
        if (!name.trim()) {
            Alert.alert('Validation Error', 'Exercise name is required');
            return;
        }

        try {
            const exerciseData = {
                name: name.trim(),
                description: description.trim(),
                video_url: video_URL,
                sets: 3, // Default values
                reps: 8
            };

            await createExercise(exerciseData);
            
            // Navigate back after successful creation - since it's a modal, just go back
            router.back();
        } catch (error) {
            console.error('Failed to create exercise:', error);
            Alert.alert('Error', 'Failed to create exercise');
        }
    };

    const handleCancel = () => {
        setName('');
        setDescription('');
        setVideoURL('');
        router.back(); // For modal presentation, just go back
    };

    return (
        <Layout 
            showBack={true} 
            headerComponent={
                <View className='flex-row gap-2'>
                    <TouchableOpacity 
                        className={`px-3 py-2 border border-white ${loading ? 'bg-gray-400' : 'bg-green-400'}`} 
                        onPress={handleCreate}
                        disabled={loading}
                    >
                        <Text style={{ color: colors.text }}>
                            {loading ? 'CREATING...' : 'CREATE'}
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                        className='px-3 py-2 bg-red-400 border border-white' 
                        onPress={handleCancel}
                        disabled={loading}
                    >
                        <Text style={{ color: colors.text }}>CANCEL</Text>
                    </TouchableOpacity>
                </View>
            } 
            onBackPress={handleCustomBack}
        >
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
        </Layout>
    );
}