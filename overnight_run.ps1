# Overnight Orchestration Script for Dissertation Experiments
# Table 2 (parallel by alpha) -> Table 3 (parallel by domain)
#
# Usage:
#   .\overnight_run.ps1
#
# If Table 2 is already done and you only want Table 3:
#   .\overnight_run.ps1 -SkipTable2
#
# To limit turns (e.g. for a quick test):
#   .\overnight_run.ps1 -MaxTurns 1

param(
    [switch]$SkipTable2,
    [int]$MaxTurns = 6,
    [string]$OutputDir = "experiments/results"
)

$ErrorActionPreference = "Stop"

# ---------------------------------------------------------------------------
# 1. Resolve Python from venv (fail fast if missing)
# ---------------------------------------------------------------------------
$venvPaths = @(
    ".venv\Scripts\python.exe",
    "venv\Scripts\python.exe",
    "..\.venv\Scripts\python.exe"
)
$Python = $null
foreach ($p in $venvPaths) {
    if (Test-Path $p) {
        $Python = (Resolve-Path $p).Path
        break
    }
}
if (-not $Python) {
    Write-Host "ERROR: Could not find venv python.exe. Please run .venv\Scripts\Activate.ps1 first." -ForegroundColor Red
    exit 1
}
Write-Host "[Setup] Using Python: $Python" -ForegroundColor Green

# ---------------------------------------------------------------------------
# 2. Logging setup
# ---------------------------------------------------------------------------
$logDir = "experiments/overnight_logs"
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$ts = Get-Date -Format "yyyyMMdd_HHmmss"
$transcript = "$logDir\overnight_$ts.log"
Start-Transcript -Path $transcript -Force | Out-Null
Write-Host "[Setup] Transcript logging to: $transcript" -ForegroundColor Green

# ---------------------------------------------------------------------------
# 3. GPU warning (CUDA embeddings load twice = 2x VRAM)
# ---------------------------------------------------------------------------
$nvidia = Get-WmiObject Win32_VideoController | Where-Object { $_.Name -match "NVIDIA" }
if ($nvidia) {
    Write-Host "[Warning] NVIDIA GPU detected. Two parallel processes will each load embeddings." -ForegroundColor Yellow
    Write-Host "          If you have < 8GB VRAM, consider running a single instance instead." -ForegroundColor Yellow
}

# ---------------------------------------------------------------------------
# 4. Helper functions
# ---------------------------------------------------------------------------
function Start-ExperimentJob {
    param(
        [string]$Name,
        [string]$Arguments
    )
    $logOut = "$logDir\${Name}_stdout.log"
    $logErr = "$logDir\${Name}_stderr.log"

    Write-Host "`n[Launcher] Starting $Name at $(Get-Date -Format 'HH:mm:ss')" -ForegroundColor Cyan
    Write-Host "  Command: $Python run_experiments.py $Arguments --resume"
    Write-Host "  StdOut : $logOut"
    Write-Host "  StdErr : $logErr"

    $proc = Start-Process -FilePath $Python `
        -ArgumentList "run_experiments.py $Arguments --resume" `
        -RedirectStandardOutput $logOut `
        -RedirectStandardError $logErr `
        -PassThru `
        -WorkingDirectory (Get-Location)

    return [PSCustomObject]@{
        Name = $Name
        Process = $proc
        StdOut = $logOut
        StdErr = $logErr
    }
}

function Wait-ForJobs {
    param([array]$Jobs)
    Write-Host "`n[Wait] Waiting for $($Jobs.Count) job(s) to finish..." -ForegroundColor Yellow
    foreach ($job in $Jobs) {
        Write-Host "  -> $($job.Name) (PID: $($job.Process.Id))"
    }
    $Jobs | ForEach-Object { $_.Process | Wait-Process }
    Write-Host "[Wait] All jobs finished at $(Get-Date -Format 'HH:mm:ss')." -ForegroundColor Green
}

function Show-JobSummary {
    param([array]$Jobs)
    foreach ($job in $Jobs) {
        Write-Host "`n========================================" -ForegroundColor Cyan
        Write-Host "  $($job.Name)" -ForegroundColor Cyan
        Write-Host "========================================" -ForegroundColor Cyan
        if (Test-Path $job.StdOut) {
            $tail = Get-Content $job.StdOut -Tail 25
            $tail | ForEach-Object { Write-Host $_ }
        }
        if (Test-Path $job.StdErr) {
            $errSize = (Get-Item $job.StdErr).Length
            if ($errSize -gt 0) {
                Write-Host "`n--- STDERR ($errSize bytes) ---" -ForegroundColor Red
                Get-Content $job.StdErr -Tail 10 | ForEach-Object { Write-Host $_ -ForegroundColor Red }
            }
        }
    }
}

# ---------------------------------------------------------------------------
# 5. PHASE 1: Table 2 — Parallel by alpha
# ---------------------------------------------------------------------------
if (-not $SkipTable2) {
    Write-Host "`n========================================" -ForegroundColor Green
    Write-Host " PHASE 1: Table 2 (Conformal Accuracy) " -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "  Split: alpha=0.10 (20 sessions) + alpha=0.15 (20 sessions)" -ForegroundColor Gray

    $t2_jobs = @()
    $t2_jobs += Start-ExperimentJob -Name "T2_alpha010" -Arguments "--table 2 --alpha 0.10 --max-turns $MaxTurns"
    $t2_jobs += Start-ExperimentJob -Name "T2_alpha015" -Arguments "--table 2 --alpha 0.15 --max-turns $MaxTurns"

    Wait-ForJobs -Jobs $t2_jobs
    Show-JobSummary -Jobs $t2_jobs
} else {
    Write-Host "[Skip] Table 2 skipped (-SkipTable2)." -ForegroundColor Yellow
}

# ---------------------------------------------------------------------------
# 6. PHASE 2: Table 3 — Parallel by domain pairs
# ---------------------------------------------------------------------------
Write-Host "`n========================================" -ForegroundColor Green
Write-Host " PHASE 2: Table 3 (Analyzer Ablation)  " -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host "  Split: ophthalmology+cardiology (25 sessions) + oncology+nephrology (25 sessions)" -ForegroundColor Gray

$t3_jobs = @()
$t3_jobs += Start-ExperimentJob -Name "T3_oc" -Arguments "--table 3 --domain ophthalmology,cardiology --max-turns $MaxTurns"
$t3_jobs += Start-ExperimentJob -Name "T3_on" -Arguments "--table 3 --domain oncology,nephrology --max-turns $MaxTurns"

Wait-ForJobs -Jobs $t3_jobs
Show-JobSummary -Jobs $t3_jobs

# ---------------------------------------------------------------------------
# 7. PHASE 3: Generate tables
# ---------------------------------------------------------------------------
Write-Host "`n========================================" -ForegroundColor Green
Write-Host " PHASE 3: Generating analysis tables   " -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green

& $Python -m experiments.analyze --input-dir $OutputDir --output-dir experiments/tables

Stop-Transcript | Out-Null

Write-Host "`n========================================" -ForegroundColor Green
Write-Host " OVERNIGHT RUN COMPLETE                " -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host "Logs saved to: $logDir" -ForegroundColor Gray
