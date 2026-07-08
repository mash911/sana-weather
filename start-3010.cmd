@echo off
cd /d "%~dp0"
"C:\Users\digimedia-11\AppData\Local\OpenAI\Codex\bin\node.exe" node_modules\next\dist\bin\next dev -p 3010 > "%~dp0next-3010.log" 2>&1
