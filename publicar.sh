#!/data/data/com.termux/files/usr/bin/bash
set -e
cd ~/space-impact-apk
git add -A
git commit -m "${1:-update space impact pro}" || true
git push origin main
sleep 5
gh run watch
RUN_ID=$(gh run list -L 1 --json databaseId --jq '.[0].databaseId')
rm -f /sdcard/Download/space-impact-debug.apk
gh run download "$RUN_ID" -n space-impact-apk -D /sdcard/Download
ls -lh /sdcard/Download/space-impact-debug.apk
