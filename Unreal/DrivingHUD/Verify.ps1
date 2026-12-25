param([switch]$Capture, [switch]$LiveAudio, [switch]$FullHD, [switch]$TrackSurvey, [switch]$TrackTour,
    [switch]$BodySurvey, [switch]$BodyTour, [switch]$Bumper, [switch]$GaugeSurvey, [switch]$GaugeTour, [switch]$MfdTour)
$ErrorActionPreference = 'Stop'
$pass = @('Capture','LiveAudio','TrackSurvey','TrackTour','BodySurvey','BodyTour','GaugeSurvey','GaugeTour','MfdTour') | Where-Object { $PSBoundParameters[$_] }
if (@($pass).Count -gt 1 -and $pass) {
    throw 'Choose one capture or verification mode at a time.'
}
$study = $TrackSurvey -or $TrackTour -or $BodySurvey -or $BodyTour
$root = if ($env:UE58_ROOT) { $env:UE58_ROOT } else { "$env:ProgramFiles\Epic Games\UE_5.8" }
$project = Join-Path $PSScriptRoot 'DrivingHUD.uproject'
$saved = Join-Path $PSScriptRoot 'Saved'
& "$root\Engine\Build\BatchFiles\Build.bat" DrivingHUDEditor Win64 Development "-Project=$project" -WaitMutex -NoHotReloadFromIDE -MaxParallelActions=2 -NoUBA
if ($LASTEXITCODE) { throw "UE build failed ($LASTEXITCODE)" }
$log = 'Test-' + [Guid]::NewGuid().ToString('N') + '.log'
$flags = @('"' + $project + '"') + @('-game','-RenderOffscreen','-windowed','-ResX=1280','-ResY=720',
    '-unattended','-NoSplash','-NoLiveCoding','-NoHMD','-NoScreenMessages','-nocefaccelpaint',"-Log=$log")
if ($LiveAudio) { $flags += '-DriveSmoke' }
elseif ($study) {
    & node "$PSScriptRoot\..\..\tools\track-tour.cjs"
    if ($LASTEXITCODE) { throw 'Could not prepare the track camera.' }
    $flags += '-NoSound'
    $flags += "-$pass"
}
else { $flags += @('-DriveVerify','-NoSound') }
if ($MfdTour) {
    $Bumper=$true
    $Capture=$true
    $flags += '-MfdTour'
    & node "$PSScriptRoot\..\..\tools\mfd-drive.cjs"
    if ($LASTEXITCODE) { throw 'Could not prepare MFD inputs.' }
}
if ($Capture) { $flags += '-DriveCapture' }
if ($GaugeSurvey) { $flags += '-GaugeSurvey' }
if ($GaugeTour) { $flags += '-GaugeTour' }
if ($Bumper) {
    if ($study -or $GaugeSurvey -or $GaugeTour) { throw 'Bumper is a driving view. Choose a live or drive capture pass.' }
    $flags += '-Bumper'
}
$flags += '-ForceRes'
if ($FullHD) { $flags = $flags -replace 'ResX=1280','ResX=1920' -replace 'ResY=720','ResY=1080' }
$start = Get-Date
$proc = Start-Process -FilePath "$root\Engine\Binaries\Win64\UnrealEditor-Cmd.exe" -ArgumentList $flags -WindowStyle Hidden -PassThru
if (!$proc.WaitForExit(480000)) {
    $proc.Kill()
    throw "Timed out. Check Saved\Logs\$log"
}
$text = Get-Content "$saved\Logs\$log" -Raw
if ($proc.ExitCode -or $text -match "DrivingHUD JS .*?(Error|tick|UE init)|Failed to compile Material|Failed to find object .*/Game/Body/") { throw "Check Saved\Logs\$log" }
foreach ($mesh in 'HoodWingsAndCowl','TrimAndHousings','LeftGlass','RightGlass') {
    $found = $text -match "Circuit $mesh [1-9][0-9]* triangles"
    if ($found -ne (-not ($TrackTour -or $TrackSurvey))) { throw "Unexpected mesh state for $mesh in $log" }
}
if (($Bumper -or $LiveAudio) -and !$text.Contains("DrivingHUD view bumper mirror 1")) { throw "Missing rear camera in $log" }
if ($GaugeTour) {
    $views = Get-ChildItem "$saved\dial-????.png" | Where-Object LastWriteTime -ge $start
    if ($views.Count -ne 1920 -or !$text.Contains("Gauge tour complete") -or $text.Contains("Gauge fail")) { throw "Incomplete gauge tour in $log" }
    foreach ($clip in 'laguna','gardens','dial') {
        & node "$PSScriptRoot\..\..\tools\render-sound.cjs" $clip "$saved\$clip.wav"
        if ($LASTEXITCODE) { throw "Could not render $clip audio." }
    }
    & ffmpeg -hide_banner -loglevel error -y -framerate 60000/1001 -i "$saved\dial-%04d.png" -i "$saved\laguna.wav" -i "$saved\gardens.wav" -i "$saved\dial.wav" -filter_complex "[1:a][2:a][3:a]concat=n=3:v=0:a=1[a]" -map 0:v -map "[a]" -c:v libx264 -pix_fmt yuv420p -crf 15 -movflags +faststart -c:a aac -b:a 192k "$saved\gauges.mp4"
    if ($LASTEXITCODE) { throw 'Instrument tour encode failed.' }
    return
}
if ($GaugeSurvey) {
    $views = Get-ChildItem "$saved\gauges-?.png" | Where-Object LastWriteTime -ge $start
    if ($views.Count -ne 6 -or !$text.Contains("Gauge views complete") -or $text.Contains("Gauge fail") -or
        ([regex]::Matches($text,"Gauge rendered [0-5]")).Count -ne 6) { throw "Incomplete instrument capture in $log" }
    Write-Output "Verified three sample clips, combined view and both individual gauges."
    return
}
if ($LiveAudio) {
    $text.Split([char]10) | Select-String 'DriveCheck '
    $switches=([regex]::Matches($text,"DrivingHUD view (bumper|bonnet) mirror [01]") | ForEach-Object { $_.Groups[1].Value }) -join ','
    $expected=if ($Bumper) { 'bumper,bonnet,bumper' } else { 'bumper,bonnet' }
    if ($switches -ne $expected) { throw "Unexpected view sequence $switches in $log" }
    if (!$Bumper) {
        foreach ($state in 'page3 bias1','page3 bias2','page2 bias2','page0 bias1','page1 bias1','page2 bias1') {
            if (!$text.Contains($state)) { throw "Missing MFD state $state in $log" }
        }
    }
    if ($text -notmatch 'DriveCheck 15\.0 [^\r\n]*page0 bias0') { throw "MFD did not reset in $log" }
    if ($text -match 'DriveCheck [^\r\n]*empty[1-9]') { throw "Empty audio queue during drive in $log" }
    foreach ($state in 'audio1','G2 AT0','brake1.00','radar1','sound11','paused1','G0','DriveCheck 15.0') {
        if (!$text.Contains($state)) { throw "Missing state $state" }
    }
    return
}
if ($study) {
    $count = if ($TrackTour -or $BodyTour) { 1800 } elseif ($BodySurvey) { 19 } else { 12 }
    $pattern = if ($TrackTour) { 'tour-????.png' } elseif ($BodyTour) { 'body-tour-????.png' } elseif ($BodySurvey) { 'body-????.png' } else { 'track-??.png' }
    $views = Get-ChildItem "$saved\$pattern" | Where-Object LastWriteTime -ge $start
    if ($views.Count -ne $count -or !$text.Contains("Circuit captured $count views")) { throw "Incomplete track capture in $log" }
    if ($TrackTour -or $BodyTour) {
        $frames = $pattern.Replace('????','%04d')
        $result = if ($BodyTour) { 'body-tour.mp4' } else { 'track-tour.mp4' }
        & ffmpeg -hide_banner -loglevel error -y -framerate 30 -i "$saved\$frames" -i "$saved\tour.wav" -t 60 -c:v libx264 -preset fast -pix_fmt yuv420p -crf 20 -maxrate 5M -bufsize 10M -movflags +faststart -c:a aac -b:a 160k "$saved\$result"
        if ($LASTEXITCODE) { throw "Track tour encode failed ($LASTEXITCODE)" }
    }
    Write-Output "Verified $count native circuit views."
    return
}
$seconds=if ($MfdTour) {26} else {14}
if (!$text.Contains("DrivingHUD completed $($seconds*60) frames")) { throw "No completed drive in $log" }
if ($MfdTour) {
    & node "$PSScriptRoot\..\..\tools\mfd-drive.cjs" "$saved\Logs\$log"
    if ($LASTEXITCODE) { throw 'MFD parity check failed.' }
}
if ($Capture) {
    $files = Get-ChildItem "$saved\drive-????.png" | Where-Object LastWriteTime -ge $start
    if ($files.Count -ne 30*$seconds -or (Get-Item "$saved\stereo.pcm").Length -ne 128000*$seconds) { throw 'Capture incomplete' }
    $result=if ($MfdTour) {'mfd-drive.mp4'} else {'driving-hud.mp4'}
    $quality=if ($MfdTour) {20} else {17}
    & ffmpeg -hide_banner -loglevel error -y -framerate 30 -i "$saved\drive-%04d.png" -f s16le -ar 32000 -ac 2 -i "$saved\stereo.pcm" -t $seconds -c:v libx264 -pix_fmt yuv420p -crf $quality -movflags +faststart -c:a aac -b:a 160k "$saved\$result"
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
