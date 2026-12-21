#====================================================================================================
# START - Testing Protocol - DO NOT EDIT OR REMOVE THIS SECTION
#====================================================================================================

# THIS SECTION CONTAINS CRITICAL TESTING INSTRUCTIONS FOR BOTH AGENTS
# BOTH MAIN_AGENT AND TESTING_AGENT MUST PRESERVE THIS ENTIRE BLOCK

# Communication Protocol:
# If the `testing_agent` is available, main agent should delegate all testing tasks to it.
#
# You have access to a file called `test_result.md`. This file contains the complete testing state
# and history, and is the primary means of communication between main and the testing agent.
#
# Main and testing agents must follow this exact format to maintain testing data. 
# The testing data must be entered in yaml format Below is the data structure:
# 
## user_problem_statement: {problem_statement}
## backend:
##   - task: "Task name"
##     implemented: true
##     working: true  # or false or "NA"
##     file: "file_path.py"
##     stuck_count: 0
##     priority: "high"  # or "medium" or "low"
##     needs_retesting: false
##     status_history:
##         -working: true  # or false or "NA"
##         -agent: "main"  # or "testing" or "user"
##         -comment: "Detailed comment about status"
##
## frontend:
##   - task: "Task name"
##     implemented: true
##     working: true  # or false or "NA"
##     file: "file_path.js"
##     stuck_count: 0
##     priority: "high"  # or "medium" or "low"
##     needs_retesting: false
##     status_history:
##         -working: true  # or false or "NA"
##         -agent: "main"  # or "testing" or "user"
##         -comment: "Detailed comment about status"
##
## metadata:
##   created_by: "main_agent"
##   version: "1.0"
##   test_sequence: 0
##   run_ui: false
##
## test_plan:
##   current_focus:
##     - "Task name 1"
##     - "Task name 2"
##   stuck_tasks:
##     - "Task name with persistent issues"
##   test_all: false
##   test_priority: "high_first"  # or "sequential" or "stuck_first"
##
## agent_communication:
##     -agent: "main"  # or "testing" or "user"
##     -message: "Communication message between agents"

# Protocol Guidelines for Main agent
#
# 1. Update Test Result File Before Testing:
#    - Main agent must always update the `test_result.md` file before calling the testing agent
#    - Add implementation details to the status_history
#    - Set `needs_retesting` to true for tasks that need testing
#    - Update the `test_plan` section to guide testing priorities
#    - Add a message to `agent_communication` explaining what you've done
#
# 2. Incorporate User Feedback:
#    - When a user provides feedback that something is or isn't working, add this information to the relevant task's status_history
#    - Update the working status based on user feedback
#    - If a user reports an issue with a task that was marked as working, increment the stuck_count
#    - Whenever user reports issue in the app, if we have testing agent and task_result.md file so find the appropriate task for that and append in status_history of that task to contain the user concern and problem as well 
#
# 3. Track Stuck Tasks:
#    - Monitor which tasks have high stuck_count values or where you are fixing same issue again and again, analyze that when you read task_result.md
#    - For persistent issues, use websearch tool to find solutions
#    - Pay special attention to tasks in the stuck_tasks list
#    - When you fix an issue with a stuck task, don't reset the stuck_count until the testing agent confirms it's working
#
# 4. Provide Context to Testing Agent:
#    - When calling the testing agent, provide clear instructions about:
#      - Which tasks need testing (reference the test_plan)
#      - Any authentication details or configuration needed
#      - Specific test scenarios to focus on
#      - Any known issues or edge cases to verify
#
# 5. Call the testing agent with specific instructions referring to test_result.md
#
# IMPORTANT: Main agent must ALWAYS update test_result.md BEFORE calling the testing agent, as it relies on this file to understand what to test next.

#====================================================================================================
# END - Testing Protocol - DO NOT EDIT OR REMOVE THIS SECTION
#====================================================================================================



#====================================================================================================
# Testing Data - Main Agent and testing sub agent both should log testing data below this section
#====================================================================================================

user_problem_statement: |
  Ramen Dealers South — сайт по макету. Russian Japanese noodle supplier: responsive landing, catalog,
  application form, managed email owner notifications, Clerk admin sign-in, private leads and statuses.
  User approved full MVP then requested «продолжим». Do not build phase2 content editor or phase3 shop/payments.
backend:
  - task: "Public catalog and lead submission validation/idempotency/rate limit/persistence"
    implemented: true
    working: "NA"
    file: "backend/server.py, backend/models.py, backend/catalog.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
      - working: "NA"
        agent: "main"
        comment: "Implemented GET products and POST leads; UUID request_id dedupe, fields + phone/consent validation, Mongo TTL rate buckets; no public PII reads"
  - task: "Real managed email owner notification"
    implemented: true
    working: "NA"
    file: "backend/emailer.py, backend/email_guard.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
      - working: "NA"
        agent: "main"
        comment: "Server-owned template and recipient OWNER_EMAIL; fixed sender brand; guard enforced; provider acceptance recorded, failure preserves lead. One real QA notification only please"
  - task: "Clerk auth, admin authorization, roles, leads filtering and status updates"
    implemented: true
    working: "NA"
    file: "backend/clerk_auth.py, backend/authorization.py, backend/server.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
      - working: "NA"
        agent: "main"
        comment: "Runtime Clerk config enabled; first verified ADMIN_EMAIL assigned role, roles in DB each request; Users page APIs and last-admin protection; no owner account/password seeded"
frontend:
  - task: "Responsive landing, catalog, lead modal, auth, admin UI"
    implemented: true
    working: "NA"
    file: "frontend/src/App.js, pages/, components/"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
      - working: "NA"
        agent: "main"
        comment: "Russian full UI and stock illustrative imagery. 1920 desktop smoke screenshot loaded; yarn build passes. Need E2E desktop/mobile/auth/lead/admin flows"
metadata:
  created_by: "main_agent"
  version: "1.0"
  test_sequence: 0
  run_ui: true
test_plan:
  current_focus:
    - "Public lead create -> persistence -> real email acceptance -> admin list -> status patch"
    - "Auth and authorization matrix, Users role management"
    - "Desktop/mobile navigation/catalog/form, signed-in admin UI"
  stuck_tasks: []
  test_all: true
  test_priority: "high_first"
agent_communication:
  - agent: "main"
    message: "All MVP implemented; no previous functional tests. Read auth_testing.md. Create DEV-only test admin/member via skill recipe and record credentials immediately. Real owner must self-sign-up; do not use owner identity. Use one real labeled QA notification; for others only mock email within unit tests clearly marked, not application integration. Add regression pytest under backend/tests. Clean only your own QA leads/rate data. Investigate and report all bugs."
