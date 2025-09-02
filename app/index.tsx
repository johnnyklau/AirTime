import Layout from '@/components/Layout';
import { useUser } from '@/lib/context/userProvider';
import { useTheme } from '@/lib/theme/ThemeProvider';
import { Text, View } from 'react-native';

export default function HomeScreen() {
  const { user } = useUser();
  const { colors } = useTheme();

  return (
    <Layout>
      <View className='flex justify-center items-center'>
        <Text className='text-2xl mb-2' style={{color: colors.text}}>Welcome back,</Text>
        <Text className='text-5xl font-bold' style={{color: colors.text}}>{user?.name || 'Guest'}.</Text>
      </View>
    </Layout>
  );
}