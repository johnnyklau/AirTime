import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { exerciseService } from '../services/exerciseService'
import { Exercise } from '../types/dataTypes'

type ExerciseState = {
  exercises: Exercise[]
  routineExercises: Exercise[] 
  currentExercise: Exercise | null
  loading: boolean
  error: string | null
  
  fetchExercises: () => Promise<void>
  fetchExerciseById: (id: string) => Promise<Exercise | null>
  createExercise: (exercise: Omit<Exercise, 'uuid'>) => Promise<Exercise>
  updateExercise: (id: string, updates: Partial<Omit<Exercise, 'uuid'>>) => Promise<Exercise | null>
  updateExerciseByColumn: (id: string, column: string, value: string) => Promise<Exercise | null>
  deleteExercise: (id: string) => Promise<void>
  fetchMultipleExercises: (exerciseList: Exercise[]) => Promise<Exercise[] | null>
  clearError: () => void
  setCurrentExercise: (exercise: Exercise | null) => void
  clearRoutineExercises: () => void
  hasData: () => boolean
  initializeData: () => Promise<void>
}

export const useExerciseStore = create<ExerciseState>()(
  persist(
    (set, get) => ({
  // Initial state
  exercises: [],
  routineExercises: [],
  currentExercise: null,
  loading: false,
  error: null,

  // Actions
  fetchExercises: async () => {
    set({ loading: true, error: null })
    try {
      const data = await exerciseService.getAllExercises()
      set({ exercises: data, loading: false })
    } catch (error) {
      set({ error: 'Failed to fetch exercises', loading: false })
      console.error('Error fetching exercises:', error)
    }
  },

  fetchExerciseById: async (id: string) => {
    set({ loading: true, error: null })
    try {
      const exercise = await exerciseService.getExerciseById(id)
      set({ currentExercise: exercise, loading: false })
      return exercise
    } catch (error) {
      set({ error: 'Failed to fetch exercise', loading: false })
      console.error('Error fetching exercise:', error)
      return null
    }
  },

  createExercise: async (exerciseData) => {
    set({ error: null })
    try {
      const newExercise = await exerciseService.createExercise(exerciseData)
      set(state => ({ exercises: [...state.exercises, newExercise] }))
      return newExercise
    } catch (error) {
      set({ error: 'Failed to create exercise' })
      throw error
    }
  },

  updateExercise: async (id, updates) => {
    set({ loading: true, error: null })
    try {
      const updatedExercise = await exerciseService.updateExercise(id, updates)
      set(state => ({
        exercises: state.exercises.map(ex => 
          ex.uuid === id ? updatedExercise || ex : ex
        ),
        currentExercise: state.currentExercise?.uuid === id ? updatedExercise : state.currentExercise,
        loading: false
      }))
      return updatedExercise
    } catch (error) {
      set({ error: 'Failed to update exercise', loading: false })
      throw error
    }
  },

  updateExerciseByColumn: async (id, column, value) => {
    set({ error: null })
    try {
      const updatedExercise = await exerciseService.updateExerciseByColumn(id, column, value)
      set(state => ({
        exercises: state.exercises.map(ex => 
          ex.uuid === id ? updatedExercise || ex : ex
        ),
        currentExercise: state.currentExercise?.uuid === id ? updatedExercise : state.currentExercise
      }))
      return updatedExercise
    } catch (error) {
      set({ error: 'Failed to update exercise' })
      throw error
    }
  },

  deleteExercise: async (id) => {
    set({ error: null })
    try {
      await exerciseService.deleteExercise(id)
      set(state => ({
        exercises: state.exercises.filter(ex => ex.uuid !== id),
        currentExercise: state.currentExercise?.uuid === id ? null : state.currentExercise
      }))
    } catch (error) {
      set({ error: 'Failed to delete exercise' })
      throw error
    }
  },

  fetchMultipleExercises: async (exerciseList) => {
    set({ loading: true, error: null })
    try {
      const exercisePromises = exerciseList.map(ex => exerciseService.getExerciseById(ex.uuid))
      const results = await Promise.all(exercisePromises)
      const validExercises = results.filter(exercise => exercise !== null && exercise !== undefined)
      set({ routineExercises: validExercises, loading: false })
      return validExercises
    } catch (error) {
      set({ error: 'Failed to fetch exercises', loading: false })
      console.error('Error fetching multiple exercises:', error)
      return null
    }
  },

  clearError: () => set({ error: null }),
  setCurrentExercise: (exercise) => set({ currentExercise: exercise }),
  clearRoutineExercises: () => set({ routineExercises: [] }),
  
  hasData: () => {
    const state = get()
    return state.exercises.length > 0
  },
  
  initializeData: async () => {
    const state = get()
    if (state.exercises.length === 0) {
      await state.fetchExercises()
    }
  }
    }),
    {
      name: 'exercise-storage',
      partialize: (state) => ({
        exercises: state.exercises,
        currentExercise: state.currentExercise
        // Don't persist routineExercises, loading, or error states
      })
    }
  )
)
