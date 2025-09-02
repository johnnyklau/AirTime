import Layout from '@/components/Layout';
import { useUser } from '@/lib/context/userProvider';
import { useTheme } from '@/lib/theme/ThemeProvider';
import { useEffect, useState } from 'react';
import { Alert, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../lib/supabase';

export default function ProfileScreen() {
  const { colors } = useTheme();
  const { user, updateUser } = useUser();
  const [isEditing, setIsEditing] = useState(false);
  const [newName, setNewName] = useState('');

  useEffect(() => {
    if (user?.name) {
      setNewName(user.name);
    }
  }, [user?.name]);

  const handleUpdateProfile = async () => {
    try {
      const { error } = await supabase.auth.updateUser({
        data: { full_name: newName }
      });

      if (error) {
        Alert.alert('Error', error.message);
        return;
      }

      updateUser({ name: newName });
      setIsEditing(false);
      Alert.alert('Success', 'Profile updated successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to update profile');
    }
  };

  const cancelEdit = () => {
    setNewName(user?.name || '');
    setIsEditing(false);
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        onPress: async () => {
          const { error } = await supabase.auth.signOut();
          if (error) {
            Alert.alert('Error', error.message);
          }
        }
      }
    ]);
  };

  if (!user) return null;

  return (
    <Layout title='Profile'>
      <View className='flex justify-center items-center gap-[5vw]'>
        <View className='flex items-center'>
          {isEditing ? (
            <TextInput
              className='text-3xl text-center p-2 border-b-2'
              style={{ 
                color: colors.text, 
                borderBottomColor: colors.text,
                minWidth: 200
              }}
              value={newName}
              onChangeText={setNewName}
              placeholder="Enter your name"
              placeholderTextColor={colors.text + '80'}
            />
          ) : (
            <Text className='text-3xl' style={{ color: colors.text }}>
              {user.name}
            </Text>
          )}
        </View>

        <View className='flex-row items-center'>
          <Text className='text-2xl' style={{ color: colors.text }}>Email: </Text>
          <Text className='text-2xl' style={{ color: colors.text }}>{user.email}</Text>
        </View>

        <View className='flex gap-4'>
          {isEditing ? (
            <View className='flex gap-3'>
              <TouchableOpacity 
                className="flex items-center p-4 w-[50vw] bg-green-500 rounded-2xl" 
                onPress={handleUpdateProfile}
              >
                <Text className='text-white font-semibold'>Save Changes</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                className="flex items-center p-4 w-[50vw] bg-gray-400 rounded-2xl" 
                onPress={cancelEdit}
              >
                <Text className='text-white font-semibold'>Cancel</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity 
              className="flex items-center p-4 w-[50vw] bg-blue-400 rounded-2xl" 
              onPress={() => setIsEditing(true)}
            >
              <Text className='text-white font-semibold'>Edit Profile</Text>
            </TouchableOpacity>
          )}
        </View>

        <View>
          <TouchableOpacity 
            className="flex items-center p-4 w-[50vw] bg-red-400 rounded-2xl" 
            onPress={handleSignOut}
          >
            <Text className='text-white font-semibold'>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Layout>
  );
}