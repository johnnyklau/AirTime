import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { Routine, WorkoutSession } from '../types/dataTypes'

type WorkoutState = {
  // State
  currentSession: WorkoutSession | null
  isActive: boolean
  startTime: Date | null
  endTime: Date | null
  completedExercises: string[]
  currentExerciseIndex: number
  
  // Actions
  startWorkout: (routine: Routine) => void
  endWorkout: () => void
  completeExercise: (exerciseId: string) => void
  nextExercise: () => void
  previousExercise: () => void
  resetWorkout: () => void
  setCurrentExerciseIndex: (index: number) => void
}

export const useWorkoutStore = create<WorkoutState>()(
  persist(
    (set, get) => ({
  // Initial state
  currentSession: null,
  isActive: false,
  startTime: null,
  endTime: null,
  completedExercises: [],
  currentExerciseIndex: 0,

  // Actions
  startWorkout: (routine: Routine) => {
    const session: WorkoutSession = {
      uuid: `session_${Date.now()}`, // Temporary ID
      routine
    }
    
    set({
      currentSession: session,
      isActive: true,
      startTime: new Date(),
      endTime: null,
      completedExercises: [],
      currentExerciseIndex: 0
    })
  },

  endWorkout: () => {
    set({
      isActive: false,
      endTime: new Date()
    })
  },

  completeExercise: (exerciseId: string) => {
    set(state => ({
      completedExercises: [...state.completedExercises, exerciseId]
    }))
  },

  nextExercise: () => {
    const state = get()
    if (state.currentSession && state.currentExerciseIndex < state.currentSession.routine.exercises.length - 1) {
      set({ currentExerciseIndex: state.currentExerciseIndex + 1 })
    }
  },

  previousExercise: () => {
    const state = get()
    if (state.currentExerciseIndex > 0) {
      set({ currentExerciseIndex: state.currentExerciseIndex - 1 })
    }
  },

  resetWorkout: () => {
    set({
      currentSession: null,
      isActive: false,
      startTime: null,
      endTime: null,
      completedExercises: [],
      currentExerciseIndex: 0
    })
  },

  setCurrentExerciseIndex: (index: number) => {
    set({ currentExerciseIndex: index })
  }
    }),
    {
      name: 'workout-storage',
      partialize: (state) => ({
        currentSession: state.currentSession,
        isActive: state.isActive,
        startTime: state.startTime,
        endTime: state.endTime,
        completedExercises: state.completedExercises,
        currentExerciseIndex: state.currentExerciseIndex
      })
    }
  )
)
