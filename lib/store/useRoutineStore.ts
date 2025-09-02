import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { routineService } from '../services/routineService'
import { Exercise, Routine } from '../types/dataTypes'

type RoutineState = {
  // State
  routines: Routine[]
  currentRoutine: Routine | null
  loading: boolean
  error: string | null
  
  // Actions
  fetchRoutines: () => Promise<void>
  fetchRoutineById: (id: string) => Promise<Routine | null>
  createRoutine: (routine: Omit<Routine, 'uuid'>) => Promise<Routine>
  updateRoutine: (id: string, updates: Partial<Omit<Routine, 'uuid'>>) => Promise<Routine | null>
  deleteRoutine: (id: string) => Promise<void>
  addExerciseToRoutine: (routineId: string, exercise: Exercise) => Promise<void>
  removeExerciseFromRoutine: (routineId: string, exerciseId: string) => Promise<void>
  clearError: () => void
  setCurrentRoutine: (routine: Routine | null) => void
  clearCurrentRoutine: () => void
  hasData: () => boolean
  initializeData: () => Promise<void>
}

export const useRoutineStore = create<RoutineState>()(
  persist(
    (set, get) => ({
  // Initial state
  routines: [],
  currentRoutine: null,
  loading: false,
  error: null,

  // Actions
  fetchRoutines: async () => {
    set({ loading: true, error: null })
    try {
      const data = await routineService.getAllRoutines()
      set({ routines: data, loading: false })
    } catch (error) {
      set({ error: 'Failed to fetch routines', loading: false })
    }
  },

  fetchRoutineById: async (id: string) => {
    set({ loading: true, error: null })
    try {
      const routine = await routineService.getRoutineById(id)
      set({ currentRoutine: routine, loading: false })
      return routine
    } catch (error) {
      set({ error: 'Failed to fetch routine', loading: false })
      return null
    }
  },

  createRoutine: async (routineData) => {
    set({ error: null })
    try {
      const { exercises, ...routineWithoutExercises } = routineData
      
      // Create the routine first
      const createdRoutine = await routineService.createRoutine(routineWithoutExercises)
      
      // Add exercises if provided
      if (exercises && exercises.length > 0) {
        for (const exercise of exercises) {
          await routineService.addExerciseToRoutine(createdRoutine.uuid, exercise.uuid)
        }
      }
      
      const completeRoutine = { ...createdRoutine, exercises: exercises || [] }
      set(state => ({ routines: [...state.routines, completeRoutine] }))
      return completeRoutine
    } catch (error) {
      set({ error: 'Failed to create routine' })
      throw error
    }
  },

  updateRoutine: async (id, updates) => {
    set({ loading: true, error: null })
    try {
      const updatedRoutine = await routineService.updateRoutine(id, updates)
      set(state => ({
        routines: state.routines.map(routine => 
          routine.uuid === id ? { ...routine, ...updatedRoutine } : routine
        ),
        currentRoutine: state.currentRoutine?.uuid === id ? 
          { ...state.currentRoutine, ...updatedRoutine } : state.currentRoutine,
        loading: false
      }))
      return updatedRoutine
    } catch (error) {
      set({ error: 'Failed to update routine', loading: false })
      throw error
    }
  },

  deleteRoutine: async (id) => {
    set({ error: null })
    try {
      await routineService.deleteRoutine(id)
      set(state => ({
        routines: state.routines.filter(routine => routine.uuid !== id),
        currentRoutine: state.currentRoutine?.uuid === id ? null : state.currentRoutine
      }))
    } catch (error) {
      set({ error: 'Failed to delete routine' })
      throw error
    }
  },

  addExerciseToRoutine: async (routineId, exercise) => {
    set({ error: null })
    try {
      await routineService.addExerciseToRoutine(routineId, exercise.uuid)
      set(state => ({
        routines: state.routines.map(routine => 
          routine.uuid === routineId 
            ? { ...routine, exercises: [...routine.exercises, exercise] }
            : routine
        ),
        currentRoutine: state.currentRoutine?.uuid === routineId 
          ? { ...state.currentRoutine, exercises: [...state.currentRoutine.exercises, exercise] }
          : state.currentRoutine
      }))
    } catch (error) {
      set({ error: 'Failed to add exercise to routine' })
      throw error
    }
  },

  removeExerciseFromRoutine: async (routineId, exerciseId) => {
    set({ error: null })
    try {
      await routineService.removeExerciseFromRoutine(routineId, exerciseId)
      set(state => ({
        routines: state.routines.map(routine => 
          routine.uuid === routineId 
            ? { ...routine, exercises: routine.exercises.filter(ex => ex.uuid !== exerciseId) }
            : routine
        ),
        currentRoutine: state.currentRoutine?.uuid === routineId 
          ? { ...state.currentRoutine, exercises: state.currentRoutine.exercises.filter(ex => ex.uuid !== exerciseId) }
          : state.currentRoutine
      }))
    } catch (error) {
      set({ error: 'Failed to remove exercise from routine' })
      throw error
    }
  },

  clearError: () => set({ error: null }),
  setCurrentRoutine: (routine) => set({ currentRoutine: routine }),
  clearCurrentRoutine: () => set({ currentRoutine: null }),
  
  hasData: () => {
    const state = get()
    return state.routines.length > 0
  },
  
  initializeData: async () => {
    const state = get()
    if (state.routines.length === 0) {
      await state.fetchRoutines()
    }
  }
    }),
    {
      name: 'routine-storage',
      partialize: (state) => ({
        routines: state.routines
        // Don't persist currentRoutine, loading, or error states
      })
    }
  )
)
