param([string]$Goal, [string]$Only)
Set-StrictMode -Version Latest
$script:repoGateEntryName = 'Invoke-RepoGate.ps1'
$script:noGateLibraryMessage = 'GATE: FAILED (GATE_LIBRARY names no gate library script; README.md, section Gate, says how to plug one in or run the steps without one)'

if (-not $env:GATE_LIBRARY -or -not (Test-Path -LiteralPath $env:GATE_LIBRARY -PathType Leaf)) {
    Write-Host $script:noGateLibraryMessage
    exit 1
}
& (Join-Path (Split-Path -Parent $env:GATE_LIBRARY) $script:repoGateEntryName) -RepoPath $PSScriptRoot -Only $Only
exit $LASTEXITCODE
