@echo off
title DRAGON BALL: TWO-SIDE DEFENDER
echo Dang khoi dong may chu game tai http://localhost:8090 ...
start "" http://localhost:8090
python "%~dp0server.py"
