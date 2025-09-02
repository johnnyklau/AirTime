import { Exercise } from '@/lib/types/dataTypes';
import { useEffect, useState } from 'react';
import { exerciseService } from '../services/exerciseService';

export const useExercise = (id: string) => {
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    const fetchExercise = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await exerciseService.getExerciseById(id);
        setExercise(data);
      } catch (err) {
        setError('Failed to fetch exercise');
        console.error('Error fetching exercise:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchExercise();
  }, [id]);

  const updateExercise = async (updates: Partial<Omit<Exercise, 'uuid'>>): Promise<Exercise | null> => {
    try {
      setLoading(true);
      setError(null);
      const updatedExercise = await exerciseService.updateExercise(id, updates);
      setExercise(updatedExercise);
      return updatedExercise;
    } catch (err) {
      setError('Failed to update exercise');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateExerciseByColumn = async (column: string, value: string) => {
    try {
      setError(null);
      const updatedExercise = await exerciseService.updateExerciseByColumn(id, column, value);
      setExercise(updatedExercise);
      return updatedExercise;
    } catch (err) {
      setError('Failed to update exercise');
      throw err;
    }
  };

  const deleteExercise = async () => {
    try {
      setError(null);
      await exerciseService.deleteExercise(id);
      setExercise(null);
    } catch (err) {
      setError('Failed to delete exercise');
      throw err;
    }
  };

  return {
    exercise,
    loading,
    error,
    updateExercise,
    updateExerciseByColumn,
    deleteExercise
  };
};

export const useExercises = () => {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchExercises = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await exerciseService.getAllExercises();
        setExercises(data);
      } catch (err) {
        setError('Failed to fetch exercises');
        console.error('Error fetching exercises:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchExercises();
  }, []);

  const fetchMultipleExercises = async (list: Exercise[]): Promise<Exercise[] | null> => {
    try {
      setLoading(true);
      setError(null);

      const exercisePromises = list.map(ex => exerciseService.getExerciseById(ex.uuid));
      const results = await Promise.all(exercisePromises);

      const data = results.filter(exercise => exercise !== null && exercise !== undefined);

      setExercises(data);
      return data;
    } catch (err) {
      setError('Failed to fetch exercises');
      console.error('Error fetching exercises:', err);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const createExercise = async (newExercise: Omit<Exercise, 'uuid'>) => {
    try {
      setError(null);
      const createdExercise = await exerciseService.createExercise(newExercise);
      setExercises(prev => [...prev, createdExercise]);
      return createdExercise;
    } catch (err) {
      setError('Failed to create exercise');
      throw err;
    }
  };

  const refetchExercises = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await exerciseService.getAllExercises();
      setExercises(data);
    } catch (err) {
      setError('Failed to fetch exercises');
    } finally {
      setLoading(false);
    }
  };

  return {
    exercises,
    loading,
    error,
    createExercise,
    refetchExercises,
    fetchMultipleExercises  
  };
};