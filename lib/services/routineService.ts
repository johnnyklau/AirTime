import { supabase } from "../supabase";
import { Routine } from "../types/dataTypes";

export const routineService = {
  getRoutineById: async (id: string): Promise<Routine | null> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('routines')
      .select(`
        *,
        routine_exercises (
          exercises (*)
        )
      `)
      .eq('uuid', id)
      .eq('user_id', user.id)
      .single();

    if (error) throw error;

    if (data) {
      const exercises = data.routine_exercises?.map((re: any) => re.exercises) || [];
      return {
        uuid: data.uuid,
        name: data.name,
        exercises
      };
    }
    return null;
  },

  getAllRoutines: async (): Promise<Routine[]> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('routines')
      .select(`
        *,
        routine_exercises (
          exercises (*)
        )
      `)
      .eq('user_id', user.id);

    if (error) throw error;

    return data?.map(routine => ({
      uuid: routine.uuid,
      name: routine.name,
      exercises: routine.routine_exercises?.map((re: any) => re.exercises) || []
    })) || [];
  },

  createRoutine: async (routine: Omit<Routine, 'uuid' | 'exercises'>): Promise<Routine> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('routines')
      .insert({
        ...routine,
        user_id: user.id
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  updateRoutine: async (id: string, updates: Partial<Omit<Routine, 'uuid'>>): Promise<Routine | null> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('routines')
      .update(updates)
      .eq('uuid', id)
      .eq('user_id', user.id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  addExerciseToRoutine: async (routineId: string, exerciseId: string): Promise<void> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data: routine } = await supabase
      .from('routines')
      .select('uuid')
      .eq('uuid', routineId)
      .eq('user_id', user.id)
      .single();

    if (!routine) throw new Error('Routine not found or unauthorized');

    const { error } = await supabase
      .from('routine_exercises')
      .insert({
        routine_id: routineId,
        exercise_id: exerciseId,
        user_id: user.id
      });

    if (error) throw error;
  },

  removeExerciseFromRoutine: async (routineId: string, exerciseId: string): Promise<void> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    // First verify the routine belongs to the user
    const { data: routine } = await supabase
      .from('routines')
      .select('uuid')
      .eq('uuid', routineId)
      .eq('user_id', user.id)
      .single();

    if (!routine) throw new Error('Routine not found or unauthorized');

    const { error } = await supabase
      .from('routine_exercises')
      .delete()
      .eq('routine_id', routineId)
      .eq('exercise_id', exerciseId);

    if (error) throw error;
  },

  deleteRoutine: async (id: string): Promise<void> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { error } = await supabase
      .from('routines')
      .delete()
      .eq('uuid', id)
      .eq('user_id', user.id);

    if (error) throw error;
  }
}