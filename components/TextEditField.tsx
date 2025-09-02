import { Text, TextInput } from "react-native"

type editProps = {
    editFunction: function
}

export default function TextEditField(props: editProps) {
    return (
        <>
            <Text className='text-lg font-medium'>Exercise Name</Text>
            <TextInput
                className="text-xl text-left p-4 border-2 border-gray-200 rounded-3xl mb-4"
                value={name}
                onChangeText={setName}
                placeholder="Exercise Name"
                multiline
            /></>
    )
}