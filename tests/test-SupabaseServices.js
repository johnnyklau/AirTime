require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');
const { serviceRoleKey } = require('../test-config');
const assert = require('assert');

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;

const admin = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

const testExerciseService = {
  getAllExercises: async () => {
    const { data, error } = await admin.from('exercises').select('*');
    if (error) throw error;
    return data;
  },

  getExerciseById: async (id) => {
    const { data, error } = await admin.from('exercises').select('*').eq('uuid', id).single();
    if (error) throw error;
    return data;
  },

  createExercise: async (exercise) => {
    const { data, error } = await admin.from('exercises').insert(exercise).select().single();
    if (error) throw error;
    return data;
  },

  updateExercise: async (id, updates) => {
    const { data, error } = await admin
      .from('exercises')
      .update(updates)
      .eq('uuid', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  deleteExercise: async (id) => {
    const { error } = await admin
      .from('exercises')
      .delete()
      .eq('uuid', id);
    if (error) throw error;
  }
};

const testRoutineService = {
  getRoutineById: async (id) => {
    const { data, error } = await admin
      .from('routines')
      .select(`
          *,
          routine_exercises (
            exercises (*)
          )
        `)
      .eq('uuid', id)
      .single();

    if (error) throw error;

    if (data) {
      const exercises = data.routine_exercises?.map((re) => re.exercises) || [];
      return {
        uuid: data.uuid,
        name: data.name,
        exercises
      };
    }
    return null;
  },

  getAllRoutines: async () => {
    const { data, error } = await admin
      .from('routines')
      .select(`
          *,
          routine_exercises (
            exercises (*)
          )
        `);

    if (error) throw error;

    return data?.map(routine => ({
      uuid: routine.uuid,
      name: routine.name,
      exercises: routine.routine_exercises?.map((re) => re.exercises) || []
    })) || [];
  },

  createRoutine: async (routine) => {
    const { data, error } = await admin
      .from('routines')
      .insert(routine)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  updateRoutine: async (id, updates) => {
    const { data, error } = await admin
      .from('routines')
      .update(updates)
      .eq('uuid', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  addExerciseToRoutine: async (routineId, exerciseId) => {
    const { error } = await admin
      .from('routine_exercises')
      .insert({
        routine_id: routineId,
        exercise_id: exerciseId
      });

    if (error) throw error;
  },

  removeExerciseFromRoutine: async (routineId, exerciseId) => {
    const { error } = await admin
      .from('routine_exercises')
      .delete()
      .eq('routine_id', routineId)
      .eq('exercise_id', exerciseId);

    if (error) throw error;
  },

  deleteRoutine: async (id) => {
    const { error } = await admin
      .from('routines')
      .delete()
      .eq('uuid', id);
    if (error) throw error;
  }

};


async function testRoutineOperations() {
  console.log('Running Database Tests');
  let createdRoutineId = null;
  let createdExerciseId = null;

  try {
    // Create
    const newExercise = await testExerciseService.createExercise({
      name: 'Push ups', description: 'Hit them pushups bruv',
    });
    assert(newExercise, 'New exercise should be returned');
    assert(newExercise.name === 'Push ups');
    createdExerciseId = newExercise.uuid;

    const newRoutine = await testRoutineService.createRoutine({
      name: 'Big Chest Day'
    });
    assert(newRoutine, 'New Routine should be returned');
    assert(newRoutine.name === 'Big Chest Day');
    createdRoutineId = newRoutine.uuid;

    // Get by ID
    const sampleExercise = await testExerciseService.getExerciseById(createdExerciseId);
    assert(sampleExercise, 'Exercise should exist');
    assert(sampleExercise.uuid === createdExerciseId, 'Exercise ID should match');

    const sampleRoutine = await testRoutineService.getRoutineById(createdRoutineId);
    assert(sampleRoutine, 'Routine should exist');
    assert(sampleRoutine.name === newRoutine.name);

    // Update Basic Fields
    let updatedExercise = await testExerciseService.updateExercise(createdExerciseId,
      {
        name: 'Sit ups', description: 'Hit the situps instead willy'
      }
    );
    assert(updatedExercise, 'Updated exercise should be returned');
    assert(updatedExercise.uuid === newExercise.uuid);
    assert(updatedExercise.name != newExercise.name);
    assert(updatedExercise.description != newExercise.description);

    let updatedRoutine = await testRoutineService.updateRoutine(createdRoutineId,
      {
        name: 'Big Leg Day'
      }
    );
    assert(updatedRoutine, 'Updated Routine should be returned');
    assert(updatedRoutine.uuid === newRoutine.uuid);
    assert(updatedRoutine.name != newRoutine.name);

    // Relational Test
    await testRoutineService.addExerciseToRoutine(createdRoutineId, createdExerciseId);
    updatedRoutine = await testRoutineService.getRoutineById(createdRoutineId);
    assert(updatedRoutine.exercises.length == 1);

    // Cascade Test - Simple removal
    await testRoutineService.removeExerciseFromRoutine(createdRoutineId, createdExerciseId);
    updatedRoutine = await testRoutineService.getRoutineById(createdRoutineId);
    updatedExercise = await testExerciseService.getExerciseById(createdExerciseId);
    assert(updatedExercise, 'Updated Exercise should exist');
    assert(updatedRoutine, 'Updated Routine should exist')
    assert(updatedRoutine.exercises.length == 0);

    // Cascade Test - Routine Deletion
    await testRoutineService.addExerciseToRoutine(createdRoutineId, createdExerciseId);
    updatedRoutine = await testRoutineService.getRoutineById(createdRoutineId);
    assert(updatedRoutine.exercises.length == 1);
    await testRoutineService.deleteRoutine(createdRoutineId);
    updatedExercise = await testExerciseService.getExerciseById(createdExerciseId);
    assert(updatedExercise, 'Updated Exercise should be untouched');

    // Cascade Test - Exercise Deletion
    updatedRoutine = await testRoutineService.createRoutine({
      name: 'Sit ups'
    })
    assert(updatedRoutine, 'Updated Routine should exist')
    createdRoutineId = updatedRoutine.uuid;
    await testRoutineService.addExerciseToRoutine(createdRoutineId, createdExerciseId);
    updatedRoutine = await testRoutineService.getRoutineById(createdRoutineId);
    assert(updatedRoutine.exercises.length == 1);
    await testExerciseService.deleteExercise(createdExerciseId);
    updatedRoutine = await testRoutineService.getRoutineById(createdRoutineId);
    assert(updatedRoutine.exercises.length == 0);

    await testRoutineService.deleteRoutine(createdRoutineId);
    console.log('All Tests passed. \n \n')

  } catch (error) {
    console.error('Test failed:', error.message);
    process.exit(1);
  }
}

testRoutineOperations();
