Pod::Spec.new do |s|
  s.name           = 'WorkoutPositionModule'
  s.version        = '1.0.0'
  s.summary        = 'Reads the shared Workout state, runs Next and Previous, saves the most recent Routine, and keeps the Live Activity and the widget in line, through the WorkoutPosition Swift package.'
  s.author         = 'AirTime'
  s.homepage       = 'https://github.com/johnnyklau/AirTime'
  s.license        = 'UNLICENSED'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  spm_dependency(s,
    url: File.expand_path('../WorkoutPosition', __dir__),
    requirement: {},
    products: ['WorkoutPosition', 'WorkoutLiveActivity']
  )

  s.source_files = '*.swift'
end
