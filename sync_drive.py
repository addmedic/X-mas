# -*- coding: utf-8 -*-
"""Drive 'ai' 폴더의 파일 목록을 data.js로 저장한다. (gws CLI 로그인 필요)

    python sync_drive.py         # 링크 공개 파일만 (기본값)
    python sync_drive.py --all   # 비공개 파일 이름까지 포함 (공개 저장소에는 올리지 않는다)
"""
import json
import os
import shutil
import subprocess
import sys
from datetime import datetime
from pathlib import Path

FOLDER_ID = "1CPtfEn4fogMi5U4TbM1pRltsd6fTKDB3"
OUT = Path(__file__).resolve().parent / "data.js"


def find_gws():
    """Windows의 npm 래퍼(.cmd)는 JSON 인자를 깨뜨리므로 실행 파일을 직접 찾는다."""
    found = shutil.which("gws")
    if not found:
        sys.exit("gws를 찾을 수 없습니다. npm install -g @googleworkspace/cli")
    exe = Path(found).parent / "node_modules/@googleworkspace/cli/bin/gws.exe"
    return str(exe) if exe.exists() else found


def main():
    env = dict(os.environ)
    env.setdefault("GOOGLE_WORKSPACE_PROJECT_ID", "gws-workspace-261226-141614")
    params = {
        "q": f"'{FOLDER_ID}' in parents and trashed=false",
        "fields": "nextPageToken,files(id,name,mimeType,modifiedTime,webViewLink,permissions(type))",
        "orderBy": "modifiedTime desc",
        "pageSize": 200,
    }
    run = subprocess.run(
        [find_gws(), "drive", "files", "list", "--params", json.dumps(params)],
        capture_output=True, encoding="utf-8", env=env)
    if run.returncode != 0:
        sys.exit(f"Drive 조회 실패 (종료 코드 {run.returncode})\n{run.stdout}\n{run.stderr}")

    result = json.loads(run.stdout)
    if result.get("nextPageToken"):
        print("주의: 파일이 200개를 넘어 일부만 저장합니다.")

    files = []
    for f in result.get("files", []):
        public = any(p.get("type") == "anyone" for p in f.pop("permissions", []))
        if public or "--all" in sys.argv:
            # 링크의 쿼리에는 계정 식별자(ouid)가 들어갈 수 있어 제거한다
            link = f.get("webViewLink", "").split("?")[0]
            files.append({**f, "webViewLink": link, "public": public})

    data = {
        "folderId": FOLDER_ID,
        "syncedAt": datetime.now().astimezone().isoformat(timespec="minutes"),
        "files": files,
    }
    OUT.write_text(
        "window.DRIVE_DATA = " + json.dumps(data, ensure_ascii=False, indent=2) + ";\n",
        encoding="utf-8")
    print(f"저장 완료: {OUT.name} (파일 {len(files)}개)")


if __name__ == "__main__":
    main()
