param([switch]$Capture, [switch]$LiveAudio, [switch]$FullHD, [switch]$TrackSurvey, [switch]$TrackTour)
$ErrorActionPreference = 'Stop'
if (@(@($Capture,$LiveAudio,$TrackSurvey,$TrackTour) | Where-Object { $_ }).Count -gt 1) {
    throw 'Run Capture, LiveAudio, TrackSurvey and TrackTour separately.'
}
$root = if ($env:UE58_ROOT) { $env:UE58_ROOT } else { "$env:ProgramFiles\Epic Games\UE_5.8" }
$project = Join-Path $PSScriptRoot 'DrivingHUD.uproject'
$saved = Join-Path $PSScriptRoot 'Saved'
& "$root\Engine\Build\BatchFiles\Build.bat" DrivingHUDEditor Win64 Development "-Project=$project" -WaitMutex -NoHotReloadFromIDE -MaxParallelActions=2 -NoUBA
if ($LASTEXITCODE) { throw "UE build failed ($LASTEXITCODE)" }
$log = 'Test-' + [Guid]::NewGuid().ToString('N') + '.log'
$flags = @('"' + $project + '"') + @('-game','-RenderOffscreen','-windowed','-ResX=1280','-ResY=720',
    '-unattended','-NoSplash','-NoLiveCoding','-NoHMD','-NoScreenMessages','-nocefaccelpaint',"-Log=$log")
if ($LiveAudio) { $flags += '-DriveSmoke' }
elseif ($TrackSurvey -or $TrackTour) {
    & node "$PSScriptRoot\..\..\tools\track-tour.cjs"
    if ($LASTEXITCODE) { throw 'Could not prepare the track camera.' }
    $flags += '-NoSound'
    if ($TrackTour) { $flags += '-TrackTour' } else { $flags += '-TrackSurvey' }
}
else { $flags += @('-DriveVerify','-NoSound') }
if ($Capture) { $flags += '-DriveCapture' }
$flags += '-ForceRes'
if ($FullHD) { $flags = $flags -replace 'ResX=1280','ResX=1920' -replace 'ResY=720','ResY=1080' }
$start = Get-Date
$proc = Start-Process -FilePath "$root\Engine\Binaries\Win64\UnrealEditor-Cmd.exe" -ArgumentList $flags -WindowStyle Hidden -PassThru
if (!$proc.WaitForExit(480000)) {
    $proc.Kill()
    throw "Timed out. Check Saved\Logs\$log"
}
$text = Get-Content "$saved\Logs\$log" -Raw
if ($proc.ExitCode -or $text -match "DrivingHUD JS .*?(Error|tick|UE init)") { throw "Check Saved\Logs\$log" }
if ($LiveAudio) {
    $text.Split([char]10) | Select-String 'DriveCheck '
    foreach ($state in 'audio1','G2 AT0','brake1.00','radar1','sound11','paused1','G0','DriveCheck 15.0') {
        if (!$text.Contains($state)) { throw "Missing state $state" }
    }
    return
}
if ($TrackSurvey -or $TrackTour) {
    $count = if ($TrackTour) { 1800 } else { 12 }
    $pattern = if ($TrackTour) { 'tour-????.png' } else { 'track-??.png' }
    $views = Get-ChildItem "$saved\$pattern" | Where-Object LastWriteTime -ge $start
    if ($views.Count -ne $count -or !$text.Contains("Circuit captured $count views")) { throw "Incomplete track capture in $log" }
    if ($TrackTour) {
        & ffmpeg -hide_banner -loglevel error -y -framerate 30 -i "$saved\tour-%04d.png" -i "$saved\tour.wav" -t 60 -c:v libx264 -preset fast -pix_fmt yuv420p -crf 20 -maxrate 5M -bufsize 10M -movflags +faststart -c:a aac -b:a 160k "$saved\track-tour.mp4"
        if ($LASTEXITCODE) { throw "Track tour encode failed ($LASTEXITCODE)" }
    }
    Write-Output "Verified $count native circuit views."
    return
}
if (!$text.Contains('DrivingHUD completed 840 frames')) { throw "No completed drive in $log" }
if ($Capture) {
    $files = Get-ChildItem "$saved\drive-????.png" | Where-Object LastWriteTime -ge $start
    if ($files.Count -ne 420 -or (Get-Item "$saved\stereo.pcm").Length -ne 1792000) { throw 'Capture incomplete' }
    & ffmpeg -hide_banner -loglevel error -y -framerate 30 -i "$saved\drive-%04d.png" -f s16le -ar 32000 -ac 2 -i "$saved\stereo.pcm" -t 14 -c:v libx264 -pix_fmt yuv420p -crf 17 -movflags +faststart -c:a aac -b:a 160k "$saved\driving-hud.mp4"
    if ($LASTEXITCODE) { throw "Encode failed ($LASTEXITCODE)" }
    return
}
foreach ($file in 'audit.json','reference.png','embedded.png') {
    if ((Get-Item "$saved\$file").LastWriteTime -lt $start) { throw "Stale capture $file" }
}
$report = Get-Content "$saved\audit.json" -Raw | ConvertFrom-Json
$size = if ($FullHD) { '1920x1080' } else { '1280x720' }
if (($report.size -join 'x') -ne $size) { throw "Unexpected viewport. Expected $size" }
$parts = @($report.parts.psobject.Properties)
$parts | ForEach-Object { "$($_.Name) $($_.Value.matched)/$($_.Value.checked)" }
if ($report.error -or $report.differences.Count -or $parts.Count -ne 57 -or $report.fonts -contains $false -or
    ($parts | Where-Object { !$_.Value.visible -or $_.Value.matched -ne $_.Value.checked })) { throw 'HUD mismatch' }
if ((Get-FileHash "$saved\reference.png").Hash -ne (Get-FileHash "$saved\embedded.png").Hash) { throw 'PNG mismatch' }
Write-Output 'Verified component states, fonts, and F1800 capture.'
