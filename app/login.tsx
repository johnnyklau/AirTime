import { supabase } from '@/lib/supabase';
import { useTheme } from '@/lib/theme/ThemeProvider';
import { useState } from 'react';
import { Alert, Text, TextInput, TouchableOpacity, View } from 'react-native';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const { colors } = useTheme();

  async function signInWithEmail() {
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email,
      password: password,
    });

    if (error) Alert.alert(error.message);
    setLoading(false);
  }

  async function signUpWithEmail() {
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email: email,
      password: password,
    });

    if (error) Alert.alert(error.message);
    else Alert.alert('Check your email for verification link!');
    setLoading(false);
  }

  return (
    <View className="flex-1 justify-center px-6" style={{ backgroundColor: colors.background }}>
      <Text className="text-3xl font-bold text-center mb-8" style={{ color: colors.text }}>
        Welcome to Airtime
      </Text>

      <View className="mb-4">
        <Text className="mb-2 text-base" style={{ color: colors.text }}>Email</Text>
        <TextInput
          className="border rounded-lg px-4 py-3"
          style={{ 
            borderColor: colors.secondBackground, 
            backgroundColor: colors.secondBackground,
            color: colors.text 
          }}
          onChangeText={setEmail}
          value={email}
          placeholder="Enter your email"
          placeholderTextColor={colors.text}
          autoCapitalize="none"
          keyboardType="email-address"
        />
      </View>

      <View className="mb-6">
        <Text className="mb-2 text-base" style={{ color: colors.text }}>Password</Text>
        <TextInput
          className="border rounded-lg px-4 py-3"
          style={{ 
            borderColor: colors.secondBackground, 
            backgroundColor: colors.secondBackground,
            color: colors.text 
          }}
          onChangeText={setPassword}
          value={password}
          placeholder="Enter your password"
          placeholderTextColor={colors.text}
        //   secureTextEntry
        />
      </View>

      <TouchableOpacity
        className="rounded-lg py-4 mb-4"
        style={{ backgroundColor: colors.background }}
        onPress={isSignUp ? signUpWithEmail : signInWithEmail}
        disabled={loading}
      >
        <Text className="text-center text-white font-semibold text-base">
          {loading ? 'Loading...' : (isSignUp ? 'Sign Up' : 'Sign In')}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => setIsSignUp(!isSignUp)}>
        <Text className="text-center" style={{ backgroundColor: colors.background, color:colors.text }}>
          {isSignUp ? 'Already have an account? Sign In' : "Don't have an account? Sign Up"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}