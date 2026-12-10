@echo off
chcp 65001 >nul
title CAP NHAT GAME LEN SERVER FREE - PC & MOBILE
set "GIT=C:\Program Files\Git\cmd\git.exe"

echo ========================================================
echo   DRAGON BALL: TWO-SIDE DEFENDER - CAP NHAT 1 CLICK
echo ========================================================
echo.

cd /d "%~dp0"

"%GIT%" remote get-url origin >nul 2>&1
if errorlevel 1 goto :NO_REMOTE
goto :DO_PUSH

:NO_REMOTE
echo [Lan dau tien] Chua ket noi link GitHub repo!
echo Hay dan link repo cua ban vao day:
set /p REPO_URL=Nhap link GitHub Repo: 
if "%REPO_URL%"=="" (
    echo Ban chua nhap link. Huy thao tac!
    pause
    exit /b 1
)
"%GIT%" remote add origin "%REPO_URL%"

:DO_PUSH
echo [1/3] Dang kiem tra va dong goi thay doi moi...
"%GIT%" add -A

echo [2/3] Dang tao ban cap nhat...
"%GIT%" diff --cached --quiet
if errorlevel 1 (
    "%GIT%" commit -m "Cap nhat game"
) else (
    echo Khong co thay doi moi can commit, tiep tuc day ban hien tai len GitHub...
)

echo [3/3] Dang day len Server GitHub...
"%GIT%" push -u origin main

if errorlevel 1 (
    echo.
    echo [LOI] Khong day duoc len GitHub. Hay kiem tra dang nhap GitHub hoac mang internet.
) else (
    echo.
    echo ========================================================
    echo   THANH CONG! Cho khoang 20-30 giay, dien thoai va ban be
    echo   chi can tai lai trang la co ngay ban cap nhat moi nhat!
    echo   Link game: https://chihaivshieu-cmd.github.io/dragon-ball-defender/
    echo ========================================================
)
echo.
pause
