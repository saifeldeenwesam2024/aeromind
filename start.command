#!/bin/bash
# Double-click: serves AeroMind locally (needed for the VR experience offline).
cd "$(dirname "$0")" && (sleep 1; open "http://localhost:8137") & cd "$(dirname "$0")" && python3 -m http.server 8137
