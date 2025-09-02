import { ResizeMode, Video } from 'expo-av';
import { StyleSheet, View } from 'react-native';

type VideoProps = {
    uri: string;
    control?: boolean;
}

export default function VideoPlayer(props: VideoProps) {
    return (
        <View className='flex-1 items-center'>
            <Video
                style={styles.video}
                source={props.uri === '' ? require('../assets/koro2.mp4') : { uri: props.uri }}
                useNativeControls={props.control}
                resizeMode={ResizeMode.COVER}
                isLooping
                shouldPlay
            />
        </View>
    );
}

const styles = StyleSheet.create({
    video: {
        width: '100%',
        height: '100%',
        borderWidth: 2,
        borderColor: 'white',
        borderRadius: 20
    }
});