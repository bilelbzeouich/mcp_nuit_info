# Install / refresh Ponytail Cursor hooks for this project.
# Requires: git, node on PATH.
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

if (-not (Test-Path "ponytail\.git")) {
  git clone --depth 1 https://github.com/DietrichGebert/ponytail.git ponytail
} else {
  git -C ponytail pull --ff-only
}

node ponytail/scripts/cursor-hooks.js install --project

$skills = @(
  "ponytail",
  "ponytail-review",
  "ponytail-audit",
  "ponytail-debt",
  "ponytail-gain",
  "ponytail-help"
)
New-Item -ItemType Directory -Force -Path ".cursor\skills" | Out-Null
foreach ($name in $skills) {
  $src = Join-Path "ponytail\skills" $name
  $dst = Join-Path ".cursor\skills" $name
  if (Test-Path $src) {
    if (Test-Path $dst) { Remove-Item -Recurse -Force $dst }
    Copy-Item -Recurse -Force $src $dst
  }
}

Write-Host "Ponytail ready. Open a NEW Cursor chat, then try: /ponytail"
Write-Host "Do not add .cursor/rules/ponytail.mdc — it disables hook level switching."
