// Independent rule-based review. Only paths, line numbers and rule IDs are reported.
import {ESLint} from 'eslint'
import sonar from 'eslint-plugin-sonarjs'
import {relative,resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
const root=resolve(process.argv[2]||'.')
const rules=['no-identical-expressions','no-identical-conditions','no-duplicated-branches','no-ignored-return',
  'no-all-duplicated-branches','no-duplicate-in-composite','no-async-constructor','no-redundant-assignments',
  'no-use-of-empty-return-value','operation-returning-nan','no-invariant-returns','array-callback-without-return',
  'no-duplicate-test-title','for-loop-increment-sign','misplaced-loop-counter','no-undefined-assignment']
const checks=Object.fromEntries(rules.map(name=>['sonarjs/'+name,'error']))
const lint=new ESLint({cwd:root,overrideConfigFile:true,overrideConfig:[{ignores:['catalog.js','knowledge.js','exercise-frames.js']},{
  files:['**/*.{js,mjs,cjs}'],
  plugins:{sonarjs:sonar},rules:{...checks,'sonarjs/cognitive-complexity':['warn',30]}
}]})
const results=await lint.lintFiles(['*.js','*.cjs','*.mjs','tools/*.mjs'])
const findings=results.flatMap(r=>r.messages.map(({line,ruleId,severity})=>({file:relative(root,r.filePath),line,ruleId,severity})))
const commit=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim()
console.log(JSON.stringify({commit,files:results.length,rules,findings},null,2))
if(findings.some(r=>r.severity===2))process.exitCode=1
