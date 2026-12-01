@echo off
cd /d "%~dp0"
git add -A
git commit -m "Atualizacao Ponto Cego"
git push
pause
