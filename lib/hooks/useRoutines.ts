import { Exercise, Routine } from '@/lib/types/dataTypes';
import { useEffect, useState } from 'react';
import { routineService } from '../services/routineService';

export const useRoutine = (id: string) => {
  const [routine, setRoutine] = useState<Routine | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    const fetchRoutine = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await routineService.getRoutineById(id);
        setRoutine(data);
      } catch (err) {
        setError('Failed to fetch routine');
        console.error('Error fetching routine:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchRoutine();
  }, [id]);

  const updateRoutine = async (updates: Partial<Omit<Routine, 'uuid'>>): Promise<Routine | null> => {
    try {
      setLoading(true);
      setError(null);
      const updatedRoutine = await routineService.updateRoutine(id, updates);
      setRoutine(updatedRoutine);
      return updatedRoutine;
    } catch (err) {
      setError('Failed to update Routine');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const addExerciseToRoutine = async (exercise: Exercise) => {
    try {
      setLoading(true);
      setError(null);
      await routineService.addExerciseToRoutine(id, exercise.uuid);

      if (routine) {
        setRoutine({
          ...routine,
          exercises: [...routine.exercises, exercise]
        });
      }
    } catch (err) {
      setError('Failed to add exercise to routine');
      throw err;
    } finally {
      setLoading(false);
    }
  }

  const removeExerciseFromRoutine = async (exercise: Exercise) => {
    try {
      setLoading(true);
      setError(null);
      await routineService.removeExerciseFromRoutine(id, exercise.uuid);

      if (routine) {
        setRoutine({
          ...routine,
          exercises: routine.exercises.filter(ex => ex.uuid !== exercise.uuid)
        });
      }
    } catch (err) {
      setError('Failed to remove exercise from routine');
      throw err;
    } finally {
      setLoading(false);
    }
  }

  const deleteRoutine = async () => {
    try {
      setError(null);
      await routineService.deleteRoutine(id);
      setRoutine(null);
    } catch (err) {
      setError('Failed to delete Routine');
      throw err;
    }
  };

  return {
    routine,
    loading,
    error,
    updateRoutine,
    addExerciseToRoutine,
    removeExerciseFromRoutine,
    deleteRoutine
  };
};

export const useRoutines = () => {
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchRoutines = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await routineService.getAllRoutines();
        setRoutines(data);
      } catch (err) {
        setError('Failed to fetch Routines');
        console.error('Error fetching Routines:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchRoutines();
  }, []);

  const createRoutine = async (newRoutine: Omit<Routine, 'uuid'>) => {
  try {
    setError(null);
    
    const { exercises, ...routineData } = newRoutine;
    
    const createdRoutine = await routineService.createRoutine(routineData);
    
    if (exercises && exercises.length > 0) {
      for (const exercise of exercises) {
        await routineService.addExerciseToRoutine(createdRoutine.uuid, exercise.uuid);
      }
    }
    
    const completeRoutine = { ...createdRoutine, exercises: exercises || [] };
    setRoutines(prev => [...prev, completeRoutine]);
    
    return completeRoutine;
  } catch (err) {
    setError('Failed to create Routine');
    throw err;
  }
};

  const refetchRoutines = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await routineService.getAllRoutines();
      setRoutines(data);
    } catch (err) {
      setError('Failed to fetch Routines');
    } finally {
      setLoading(false);
    }
  };

  return {
    routines,
    loading,
    error,
    createRoutine,
    refetchRoutines
  };
};