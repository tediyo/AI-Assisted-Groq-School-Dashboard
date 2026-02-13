# Script to rename pages directories
Write-Host "Renaming pages directories..." -ForegroundColor Yellow

# Rename src/pages
if (Test-Path "src\pages") {
    Write-Host "Found src\pages, renaming to src\legacy-pages..." -ForegroundColor Cyan
    if (Test-Path "src\legacy-pages") {
        Write-Host "Removing existing src\legacy-pages..." -ForegroundColor Yellow
        Remove-Item "src\legacy-pages" -Recurse -Force
    }
    try {
        Rename-Item -Path "src\pages" -NewName "legacy-pages" -Force
        Write-Host "✓ Successfully renamed src\pages to src\legacy-pages" -ForegroundColor Green
    } catch {
        Write-Host "✗ ERROR: Could not rename src\pages" -ForegroundColor Red
        Write-Host "  Error: $_" -ForegroundColor Red
        Write-Host "  Make sure all files are closed and try again." -ForegroundColor Yellow
        exit 1
    }
} else {
    Write-Host "✓ src\pages does not exist (already renamed)" -ForegroundColor Green
}

# Rename _src_legacy/pages
if (Test-Path "_src_legacy\pages") {
    Write-Host "Found _src_legacy\pages, renaming to _src_legacy\legacy-pages..." -ForegroundColor Cyan
    if (Test-Path "_src_legacy\legacy-pages") {
        Write-Host "Removing existing _src_legacy\legacy-pages..." -ForegroundColor Yellow
        Remove-Item "_src_legacy\legacy-pages" -Recurse -Force
    }
    try {
        Rename-Item -Path "_src_legacy\pages" -NewName "legacy-pages" -Force
        Write-Host "✓ Successfully renamed _src_legacy\pages to _src_legacy\legacy-pages" -ForegroundColor Green
    } catch {
        Write-Host "✗ ERROR: Could not rename _src_legacy\pages" -ForegroundColor Red
        Write-Host "  Error: $_" -ForegroundColor Red
    }
} else {
    Write-Host "✓ _src_legacy\pages does not exist (already renamed)" -ForegroundColor Green
}

# Clear .next cache
if (Test-Path ".next") {
    Write-Host "Clearing .next cache..." -ForegroundColor Cyan
    Remove-Item ".next" -Recurse -Force -ErrorAction SilentlyContinue
    Write-Host "✓ Cleared .next cache" -ForegroundColor Green
}

Write-Host ""
Write-Host "Done! You can now run: npm run dev" -ForegroundColor Green


