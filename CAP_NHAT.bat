@echo off
chcp 65001 >nul
title CAP NHAT GAME LEN SERVER FREE (PC + MOBILE)
set GIT="C:\Program Files\Git\cmd\git.exe"

echo ========================================================
echo   DRAGON BALL: TWO-SIDE DEFENDER - CAP NHAT 1 CLICK
echo ========================================================
echo.

cd /d "%~dp0"

%GIT% remote get-url origin >nul 2>&1
if errorlevel 1 (
    echo [Lan dau tien] Chua ket noi link GitHub repo!
    echo Hay tao 1 repo trong tren https://github.com/new
    echo Sau do dan link repo vao day (vi du: https://github.com/tenban/dragon-ball-defender.git):
    echo.
    set /p REPO_URL=Nhap link GitHub Repo: 
    if "%REPO_URL%"=="" (
        echo Ban chua nhap link. Huy thao tac!
        pause
        exit /b 1
    )
    %GIT% remote add origin "%REPO_URL%"
)

echo [1/3] Dang dong goi thay doi moi...
%GIT% add -A

echo [2/3] Dang tao ban cap nhat...
for /f "tokens=1-3 delims=/ " %%a in ('date /t') do set TODAY=%%a-%%b-%%c
%GIT% commit -m "Cap nhat game (%TODAY% %TIME:~0,5%)"

echo [3/3] Dang day len Server (GitHub Pages / Cloudflare Pages)...
%GIT% push -u origin main

if errorlevel 1 (
    echo.
    echo [LOI] Khong day duoc len GitHub. Hay kiem tra dang nhap GitHub hoac mang internet.
) else (
    echo.
    echo ========================================================
    echo   THANH CONG! Cho khoang 20-30 giay, dien thoai va ban be
    echo   chi can tai lai trang la co ngay ban cap nhat moi nhat!
    echo ========================================================
)
echo.
pause
