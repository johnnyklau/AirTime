import { useTheme } from '@/lib/theme/ThemeProvider';
import { router } from 'expo-router';
import { Text, TouchableOpacity, View } from 'react-native';

type HeaderProps = {
  title: string;
  showBack?: boolean;
  rightComponent?: React.ReactNode;
  onBackPress?: () => void;
};

export default function Header({
  title,
  showBack = false,
  rightComponent,
  onBackPress
}: HeaderProps) {
  const { colors, isDark } = useTheme();
  const handleBackPress = () => {
    if (onBackPress) {
      onBackPress();
    } else {
      router.back();
    }
  };

  return (
    <View className="flex-row items-end justify-between px-7 py-3" style={{ backgroundColor: colors.background }}>
      <View className="flex-1">
        {showBack && (
          <TouchableOpacity
            onPress={handleBackPress}
            className="flex-row items-center"
          >
            <Text className="text-blue-500 text-xl">← Back</Text>
          </TouchableOpacity>
        )}
      </View>

      <View className="flex-2">
        <Text className="text-xl font-semibold text-center" style={{ color: colors.text }}>
          {title}
        </Text>
      </View>

      <View className="flex-1 items-end">
        {rightComponent}
      </View>
    </View>
  );
}