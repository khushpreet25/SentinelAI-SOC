# GitHub workflow (4 members)

Branches: `main` (stable, integrated), `backend-integration` (Member 1), `ai-ml-detection` (Member 2), `alert-incident-management` (Member 3), `explainability-dashboard` (Member 4).

## Ownership (who may edit what)
| Member | Owns (edit freely) |
|---|---|
| **1 Team Leader** | `backend/src/{config,middleware,server.js}`, `models/{User,SecurityLog,NormalizedLog,AuditLog,Counter,index}`, `controllers/{auth,logs}.js`, `controllers/reports.js` (admin parts), `routes/index.js`, `services/{normalizer,pipeline,sampleLogs,seed,util,mlClient}.js`, `tests/`, `frontend/src/{context,services,App.jsx,components/Layout.jsx}`, pages `Login, LogIngestion, Logs, Users`, `docker-compose.yml`, `.env.example` |
| **2 AI/ML** | `ml-service/` (except `explainability/`), `services/{featureBuilder,risk,ruleEngine}.js`, `models/{DetectionResult,DetectionRule}.js`, `controllers/detection.js` (analyze, results, metrics, rules), pages `Detection, Rules`, `docs/ml-methodology.md` |
| **3 Alerts/Incidents** | `models/{Alert,Incident}.js`, `services/{correlation,mitre}.js`, `controllers/{alerts,incidents}.js` (CRUD + MITRE), pages `Alerts, Incidents, IncidentDetail, Mitre` |
| **4 XAI/Dashboard** | `ml-service/app/explainability/`, `services/{story,investigation}.js`, `controllers/detection.js` (shap, global), `controllers/incidents.js` (investigation), `controllers/reports.js` (dashboard, summary), `frontend/src/components/ui.jsx`, pages `Dashboard, Shap, Investigation, Remediation, Reports` |

**Shared files** (`routes/index.js`, `controllers/detection.js`, `controllers/incidents.js`, `controllers/reports.js`, `components/ui.jsx`): only the owner above commits to them. Others ask for a change in the Pull Request description or edit only their own function block and tell the owner. **API contract** = `docs/api-documentation.md`; changing a request/response shape needs agreement in the group chat first and a docs update in the same PR.

## Commands
```bash
# 1. Leader: create the repository on GitHub (empty, no README), then locally:
cd SentinelAI-SOC
git init
git add .
git commit -m "chore: initial project baseline"
git branch -M main
git remote add origin https://github.com/<leader>/SentinelAI-SOC.git
git push -u origin main
# create the four branches
for b in backend-integration ai-ml-detection alert-incident-management explainability-dashboard; do git branch $b; git push -u origin $b; done

# 2. Every other member: clone and switch to YOUR branch
git clone https://github.com/<leader>/SentinelAI-SOC.git
cd SentinelAI-SOC
git checkout ai-ml-detection            # Member 2   (use your own branch name)
git branch                              # confirm which branch you are on

# 3. Work, then commit small, meaningful changes
git status
git add ml-service/train.py ml-service/app/routes/predict.py
git commit -m "feat(ml): add class-weighted Random Forest and evaluation report"
git push origin ai-ml-detection

# 4. Pull request: on GitHub press "Compare & pull request" (base: main, compare: your branch).
#    Describe what changed, how you tested it, and which API endpoints are affected. Ask the leader to review.

# 5. Keep your branch up to date with main
git fetch origin
git merge origin/main                   # or: git pull origin main

# 6. Resolve a merge conflict
git status                              # lists conflicted files
#    open the file, keep the correct lines, delete the <<<<<<< ======= >>>>>>> markers
git add <file>
git commit -m "merge: resolve conflict in <file>"
git push origin <your-branch>

# 7. Leader merges approved PRs (GitHub "Merge pull request"), then tests the integrated main
git checkout main
git pull origin main
cd backend && npm install && npm test
```
Rules: no direct pushes to `main` (enable branch protection: require a PR and one approval); commit your own code from your own computer so history shows real authorship; never commit `.env`, `node_modules`, `ml-service/app/models/*.joblib`.

## Integration order for the leader
1. Merge `backend-integration`. 2. `ai-ml-detection`. 3. `alert-incident-management`. 4. `explainability-dashboard`. After each merge: start all services, run `npm test`, click the demo flow in `docs/viva-and-demo-script.md`.

## Honesty note
This repository was delivered as one integrated, working baseline. For a fair assessment each member should (a) read and be able to explain their files, (b) make and commit their own improvements on their branch (examples below), and (c) record real commits in `CONTRIBUTIONS.md`. Do not claim commits that were not made.
Suggested real improvements: M1 add pagination to logs and unit tests for the normalizer; M2 add another feature or tune thresholds and compare metrics; M3 add an incident merge/split feature or a new correlation rule; M4 add a PDF-style report layout or a new chart.
