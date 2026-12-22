@echo off
setlocal
if not defined UE58_ROOT set "UE58_ROOT=%ProgramFiles%\Epic Games\UE_5.8"
set "UE=%UE58_ROOT%\Engine"
set "PROJECT=%~dp0DrivingHUD.uproject"
if not exist "%~dp0..\..\index.html" (
  echo Open this project inside the full grand-turismo-ui repository.
  pause
  exit /b 1
)
if not exist "%UE%\Binaries\Win64\UnrealEditor.exe" (
  echo Set UE58_ROOT to the UE_5.8 directory.
  pause
  exit /b 1
)
call "%UE%\Build\BatchFiles\Build.bat" DrivingHUDEditor Win64 Development -Project="%PROJECT%" -WaitMutex -NoHotReloadFromIDE -MaxParallelActions=2 -NoUBA
if errorlevel 1 (
  pause
  exit /b 1
)
start "" "%UE%\Binaries\Win64\UnrealEditor.exe" "%PROJECT%" -game -windowed -ResX=1600 -ResY=900 -NoSplash -NoLiveCoding -NoScreenMessages -nocefaccelpaint
