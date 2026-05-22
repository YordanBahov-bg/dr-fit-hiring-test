# Run AFTER you fork the repo on GitHub (SladkieSestry account):
# https://github.com/YordanBahov-bg/dr-fit-hiring-test → Fork button
# Creates: https://github.com/SladkieSestry/dr-fit-hiring-test

$ErrorActionPreference = "Stop"
$repoRoot = Split-Path $PSScriptRoot -Parent
Set-Location $repoRoot

$forkUrl = "https://github.com/SladkieSestry/dr-fit-hiring-test.git"
$upstream = "YordanBahov-bg/dr-fit-hiring-test"
$branch = "hiring-test-fixes"

Write-Host "Setting origin to your fork..."
git remote set-url origin $forkUrl
git remote -v

Write-Host "Pushing branch $branch..."
git push -u origin $branch

Write-Host ""
Write-Host "Done. Open PR in browser:"
Write-Host "https://github.com/$upstream/compare/main...SladkieSestry:${branch}?expand=1"
Write-Host ""
Write-Host "Paste PR body from: PR_DESCRIPTION.md"
Write-Host "Recording: https://drive.google.com/file/d/1-QFnvc-tcAKtVGk4NwDB8cg9BpsqWXvX/view?usp=sharing"
