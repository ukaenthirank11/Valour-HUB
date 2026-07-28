$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Python = Join-Path $Root ".venv\Scripts\python.exe"

if (-not (Test-Path $Python)) {
    Write-Host "Preparing Valour HUB for the first run..."
    $Launcher = Get-Command py -ErrorAction SilentlyContinue
    if ($Launcher) {
        & $Launcher.Source -3 -m venv (Join-Path $Root ".venv")
    } else {
        $Launcher = Get-Command python -ErrorAction SilentlyContinue
        if (-not $Launcher) {
            throw "Python 3 is required. Install Python, then run this file again."
        }
        & $Launcher.Source -m venv (Join-Path $Root ".venv")
    }
    & $Python -m pip install --disable-pip-version-check -r (Join-Path $Root "requirements.txt")
}

Write-Host ""
Write-Host "Valour HUB is ready at http://127.0.0.1:8000"
Write-Host "Keep this window open while using the app."
Write-Host ""
& $Python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000
