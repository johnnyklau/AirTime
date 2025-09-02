export interface Exercise {
    uuid: string;
    name: string;
    description?: string;
    video_url: string;
    sets: number;
    reps: number;
}

export interface Routine {
    uuid: string;
    name: string;
    exercises: Exercise[];
}

export interface WorkoutSession {
    uuid: string;
    routine: Routine;

}