import js from '@eslint/js'
import globals from 'globals'

// Static scripts share these bindings in index.html and use CommonJS in Node tests.
const scripts='Apparatus BrowserCoach Catalog SharedCoach Dashboard Demonstrations Stride Equipment ExerciseFrames FoodText GoalManager Guidance Guides Knowledge Machines MealRotation Motion Nutrition PlateScan MealPhoto Progress IndianRecipes Routine Targets Training StrideStorage'
const bindings=Object.fromEntries(scripts.split(' ').map(key=>[key,'readonly']))
export default [
  {ignores:['catalog.js','knowledge.js','exercise-frames.js','browser-results/**','evaluation/day3/original/**','evaluation/vision/original/**']},
  js.configs.recommended,
  {files:['*.js'],languageOptions:{sourceType:'script',globals:{...globals.browser,...globals.commonjs,...bindings}}},
  {files:['dashboard.js'],languageOptions:{globals:{sessionLink:'readonly',today:'readonly',dateLabel:'readonly',dayName:'readonly',escapeText:'readonly',card:'readonly'}}},
  {files:['**/*.cjs','**/*.mjs'],languageOptions:{globals:globals.node}},
  {files:['tools/experience.mjs','tools/privacy.mjs','tools/capture-demo.mjs'],languageOptions:{globals:{...globals.browser,...globals.node,SharedCoach:'readonly',today:'readonly'}}},
  {rules:{'no-unused-vars':['error',{ignoreRestSiblings:true}]}},
  {files:['*.js'],rules:{'no-redeclare':['error',{builtinGlobals:false}]}}
]
