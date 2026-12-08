# Automatic Restoration Script for Quantum Veda
$ErrorActionPreference = "Stop"
$LogFile = "C:\Users\divya\Downloads\quantum-veda\scripts\restoration-execution.log"

function Log($msg) {
    $time = Get-Date -Format "yyyy-MM-dd HH:mm:ss K"
    $line = "[$time] $msg"
    Write-Output $line
    Add-Content -Path $LogFile -Value $line -Force
}

try {
    Log "=========================================="
    Log "INITIATING AUTOMATIC PRODUCTION RESTORATION"
    Log "Target: The Quantum Veda (https://quantumveda.in)"
    
    Set-Location "C:\Users\divya\Downloads\quantum-veda"
    Log "Switching git branch to master..."
    git checkout -f master
    
    Set-Location "C:\Users\divya\Downloads\quantum-veda\webapp"
    Log "Running clean production build..."
    npm run build
    
    Log "Deploying master build to Firebase Hosting (project: quantumveda)..."
    npx --yes firebase-tools deploy --only hosting --project quantumveda
    
    Log "SUCCESS: Quantum Veda has been 100% restored to normal on production!"
    Log "=========================================="
} catch {
    Log "ERROR DURING RESTORATION: $_"
    exit 1
}
