@REM Maven Wrapper CMD script
@echo off
setlocal

set "FOUND_MVN="

:: 1. Prefer cached apache-maven-3.9.9 under .m2\wrapper\dists (any hash folder)
for /d %%H in ("%USERPROFILE%\.m2\wrapper\dists\apache-maven-3.9.9-bin\*") do (
    if exist "%%~H\apache-maven-3.9.9\bin\mvn.cmd" (
        set "FOUND_MVN=%%~H\apache-maven-3.9.9\bin\mvn.cmd"
        goto :RUN_MVN
    )
)

:: 2. Fallback to any cached apache-maven-* under .m2\wrapper\dists
for /d %%V in ("%USERPROFILE%\.m2\wrapper\dists\apache-maven-*") do (
    for /d %%H in ("%%~V\*") do (
        for /d %%B in ("%%~H\apache-maven-*") do (
            if exist "%%~B\bin\mvn.cmd" (
                set "FOUND_MVN=%%~B\bin\mvn.cmd"
                goto :RUN_MVN
            )
        )
    )
)

:: 3. Fallback to global mvn on PATH
for /f "delims=" %%M in ('where mvn.cmd 2^>nul') do (
    set "FOUND_MVN=%%~M"
    goto :RUN_MVN
)
where mvn >nul 2>nul
if %ERRORLEVEL% equ 0 (
    mvn %*
    exit /b %ERRORLEVEL%
)

:: 4. Fallback to IntelliJ IDEA bundled Maven
for /d %%I in ("C:\Program Files\JetBrains\IntelliJ IDEA*") do (
    if exist "%%~I\plugins\maven\lib\maven3\bin\mvn.cmd" (
        set "FOUND_MVN=%%~I\plugins\maven\lib\maven3\bin\mvn.cmd"
        goto :RUN_MVN
    )
)

echo [ERROR] Khong tim thay Maven tren may.
exit /b 1

:RUN_MVN
call "%FOUND_MVN%" %*
exit /b %ERRORLEVEL%
