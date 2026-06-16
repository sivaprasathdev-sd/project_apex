#!/usr/bin/env node

/**
 * Headless CLI Test Runner for Project Apex
 * Run as: node cli/cli-runner.js --collection=<collection-uuid> --trigger=github_actions
 */

import { createClient } from '@supabase/supabase-js'
import axios from 'axios'
import lodash from 'lodash'
import fs from 'fs'
import path from 'path'

// Load environment variables (useful for local debugging)
function loadEnv() {
  try {
    const envPath = path.resolve(process.cwd(), '.env')
    if (fs.existsSync(envPath)) {
      const envContent = fs.readFileSync(envPath, 'utf-8')
      envContent.split(/\r?\n/).forEach(line => {
        const trimmed = line.trim()
        if (trimmed && !trimmed.startsWith('#')) {
          const equalsIdx = trimmed.indexOf('=')
          if (equalsIdx > 0) {
            const key = trimmed.substring(0, equalsIdx).trim()
            let val = trimmed.substring(equalsIdx + 1).trim()
            if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
              val = val.substring(1, val.length - 1)
            }
            process.env[key] = val
          }
        }
      })
    }
  } catch (e) {
    // ignore
  }
}
loadEnv()

// 1. Parse Command Line Arguments
const args = {}
process.argv.slice(2).forEach(val => {
  const parts = val.split('=')
  if (parts.length === 2 && parts[0].startsWith('--')) {
    args[parts[0].slice(2)] = parts[1]
  }
})

const collectionId = args.collection || process.env.COLLECTION_ID
const trigger = args.trigger || 'manual'

// Get credentials from env
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error('\x1b[31mError: Missing Supabase URL or Key env variables.\x1b[0m')
  console.error('Please configure SUPABASE_URL and SUPABASE_KEY in your environment.')
  process.exit(1)
}

if (!collectionId) {
  console.error('\x1b[31mError: Missing Collection ID.\x1b[0m')
  console.error('Provide it via --collection=<uuid> command argument or COLLECTION_ID env variable.')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

async function runSuite() {
  console.log(`\x1b[35m[Project Apex CLI] Initializing suite execution...\x1b[0m`)
  console.log(`Collection ID: ${collectionId}`)
  console.log(`Trigger source: ${trigger}`)

  try {
    // 2. Fetch Requests from DB
    const { data: requests, error: reqError } = await supabase
      .from('requests')
      .select('*')
      .eq('collection_id', collectionId)
      .order('sort_order', { ascending: true })

    if (reqError) throw new Error(`Failed to fetch requests: ${reqError.message}`)
    if (!requests || requests.length === 0) {
      console.log('\x1b[33mWarning: No requests found in this collection. Exiting.\x1b[0m')
      process.exit(0)
    }

    console.log(`Found ${requests.length} requests. Creating test run...`)

    // 3. Create Test Run in DB
    const { data: testRun, error: runError } = await supabase
      .from('test_runs')
      .insert({
        collection_id: collectionId,
        triggered_by: trigger,
        status: 'running',
        duration_ms: 0,
        success_rate: 0
      })
      .select()
      .single()

    if (runError) throw new Error(`Failed to create test run record: ${runError.message}`)

    const startTime = Date.now()
    let suiteFailed = false
    let passedCount = 0
    const resultsToInsert = []

    // 4. Run Requests in Sequence
    for (let index = 0; index < requests.length; index++) {
      const req = requests[index]
      console.log(`\n\x1b[36m[${index + 1}/${requests.length}] Executing request: ${req.name} (${req.method} ${req.url})\x1b[0m`)

      const reqStartTime = Date.now()
      let response
      let requestStatus = 'passed'
      const assertionResults = []

      try {
        const config = {
          method: req.method,
          url: req.url,
          headers: typeof req.headers === 'string' ? JSON.parse(req.headers) : req.headers,
          data: req.body && req.method !== 'GET' ? JSON.parse(req.body) : null,
          timeout: 10000,
          validateStatus: () => true
        }

        response = await axios(config)
      } catch (err) {
        requestStatus = 'failed'
        suiteFailed = true
        assertionResults.push({
          assertion: { type: 'connection' },
          passed: false,
          message: `Connection failed: ${err.message}`
        })

        resultsToInsert.push({
          test_run_id: testRun.id,
          request_id: req.id,
          status: 'failed',
          status_code: null,
          response_time_ms: Date.now() - reqStartTime,
          assertion_results: assertionResults
        })

        console.log(`\x1b[31m✖ Request Failed: Connection error: ${err.message}\x1b[0m`)
        continue
      }

      const responseTimeMs = Date.now() - reqStartTime
      const responseData = response.data

      // Evaluate assertions
      const assertions = req.assertions || []
      console.log(`Evaluating ${assertions.length} assertions...`)
      
      for (const assertion of assertions) {
        let passed = false
        let message = ''

        if (assertion.type === 'status_code') {
          passed = response.status === parseInt(assertion.expected)
          message = `Expected status ${assertion.expected}, got ${response.status}`
        }
        else if (assertion.type === 'json_contains') {
          const actualValue = lodash.get(responseData, assertion.target)
          const expectedVal = isNaN(assertion.expected) ? assertion.expected : Number(assertion.expected)
          passed = lodash.isEqual(actualValue, expectedVal) || String(actualValue) === String(assertion.expected)
          message = `Expected path '${assertion.target}' to equal '${assertion.expected}', got '${actualValue}'`
        }
        else if (assertion.type === 'max_response_time') {
          passed = responseTimeMs <= parseInt(assertion.expected)
          message = `Expected response time <= ${assertion.expected}ms, got ${responseTimeMs}ms`
        }

        if (!passed) requestStatus = 'failed'
        assertionResults.push({
          assertion,
          passed,
          message
        })

        if (passed) {
          console.log(`  \x1b[32m✔ Assert Passed: ${message}\x1b[0m`)
        } else {
          console.log(`  \x1b[31m✖ Assert Failed: ${message}\x1b[0m`)
        }
      }

      if (requestStatus === 'passed') {
        passedCount++
        console.log(`\x1b[32m✔ Request Passed in ${responseTimeMs}ms\x1b[0m`)
      } else {
        suiteFailed = true
        console.log(`\x1b[31m✖ Request Failed in ${responseTimeMs}ms\x1b[0m`)
      }

      resultsToInsert.push({
        test_run_id: testRun.id,
        request_id: req.id,
        status: requestStatus,
        status_code: response.status,
        response_time_ms: responseTimeMs,
        assertion_results: assertionResults
      })
    }

    const totalDuration = Date.now() - startTime
    const successRate = (passedCount / requests.length) * 100
    const finalStatus = suiteFailed ? 'failed' : 'passed'

    console.log(`\n\x1b[35m[Project Apex CLI] Suite Execution Complete!\x1b[0m`)
    console.log(`Success Rate: ${successRate.toFixed(1)}%`)
    console.log(`Total Duration: ${totalDuration}ms`)
    console.log(`Updating test run and pushing results to Supabase...`)

    // 5. Update Test Run Final Status
    const { error: updateError } = await supabase
      .from('test_runs')
      .update({
        status: finalStatus,
        duration_ms: totalDuration,
        success_rate: successRate
      })
      .eq('id', testRun.id)

    if (updateError) throw new Error(`Failed to update test run status: ${updateError.message}`)

    // 6. Bulk Insert Results
    const { error: resultsError } = await supabase
      .from('test_results')
      .insert(resultsToInsert)

    if (resultsError) throw new Error(`Failed to insert test results: ${resultsError.message}`)

    console.log(`\x1b[32m✔ Run record updated successfully! Run ID: ${testRun.id}\x1b[0m`)
    
    // Exit with appropriate code (1 if suite failed, 0 if passed)
    if (suiteFailed) {
      console.log('\x1b[31m✖ Some assertions failed. Suite FAILED.\x1b[0m')
      process.exit(1)
    } else {
      console.log('\x1b[32m✔ All assertions passed. Suite PASSED.\x1b[0m')
      process.exit(0)
    }

  } catch (err) {
    console.error(`\x1b[31mFatal Error during test execution: ${err.message}\x1b[0m`)
    process.exit(1)
  }
}

runSuite()
