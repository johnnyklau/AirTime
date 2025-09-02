import { Exercise } from '@/lib/types/dataTypes';
import { supabase } from '../supabase.js';

export const exerciseService = {
  getAllExercises: async (): Promise<Exercise[]> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('exercises')
      .select('*')
      .eq('user_id', user.id);

    if (error) throw error;
    return data || [];
  },

  getExerciseById: async (id: string): Promise<Exercise | null> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('exercises')
      .select('*')
      .eq('uuid', id)
      .eq('user_id', user.id)
      .single();

    if (error) throw error;
    return data;
  },

  updateExercise: async (id: string, updates: Partial<Omit<Exercise, 'uuid'>>): Promise<Exercise | null> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('exercises')
      .update(updates)
      .eq('uuid', id)
      .eq('user_id', user.id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  updateExerciseByColumn: async (id: string, column: string, value: string): Promise<Exercise | null> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('exercises')
      .update({ [column]: value })
      .eq('uuid', id)
      .eq('user_id', user.id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  createExercise: async (exercise: Omit<Exercise, 'uuid'>): Promise<Exercise> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('exercises')
      .insert({
        ...exercise,
        user_id: user.id
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  deleteExercise: async (id: string): Promise<void> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { error } = await supabase
      .from('exercises')
      .delete()
      .eq('uuid', id)
      .eq('user_id', user.id);

    if (error) throw error;
  }
};