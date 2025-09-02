
import { useTheme } from '@/lib/theme/ThemeProvider';
import { StatusBar } from 'expo-status-bar';
import { ReactNode } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import Header from './Header';

interface LayoutProps {
    title?: string;
    showBack?: boolean;
    headerComponent?: ReactNode;
    children: ReactNode;
    onBackPress?: ()=> void;
}

export default function Layout({ title, showBack, headerComponent, children, onBackPress }: LayoutProps) {
    const { colors, isDark } = useTheme();

    return (
        <SafeAreaView
            className='flex-1 h-screen w-screen'
            style={{ backgroundColor: colors.background }}
        >
            <StatusBar style={isDark ? "light" : "dark"} />
            <Header title={title || ''} showBack={showBack} rightComponent={headerComponent} onBackPress={onBackPress}/>
            {children}
        </SafeAreaView>
    );
}