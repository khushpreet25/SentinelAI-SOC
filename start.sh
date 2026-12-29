#!/usr/bin/env bash
# Starts ML service, backend and frontend (after the one-time installs from README). MongoDB must already be running.
(cd ml-service && python3 -m uvicorn app.main:app --port 8000) &
(cd backend && npm start) &
(cd frontend && npm run dev) &
wait
