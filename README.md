# AI 자료실

Google Drive `ai` 폴더의 파일과 Google Slides를 보여주는 정적 웹페이지입니다. 빌드 과정이 없습니다.

## 로컬에서 보기

```bash
python -m http.server 8000 --bind 127.0.0.1
# http://127.0.0.1:8000
```

## Drive 목록 갱신

```bash
python sync_drive.py         # 링크 공개 파일만 (기본값)
python sync_drive.py --all   # 비공개 파일 이름까지 포함
```

- 슬라이드 **내용**을 고치면 페이지에 바로 반영됩니다(임베드 뷰어).
- 폴더에 파일을 **추가, 삭제, 이름 변경**하면 위 명령을 다시 실행해야 목록에 반영됩니다.

## 공개 저장소에 올리기 전

- `data.js`에는 파일 이름, ID, 링크가 들어갑니다. 공개 저장소에 `--all` 결과를 커밋하지 마세요.
- OAuth Client Secret은 이 저장소에 넣지 않습니다.

## 파일 넣기 버튼

- Google 로그인 후 `ai` 폴더에 업로드합니다. 권한은 `drive.file`입니다.
- OAuth 앱이 테스트 모드라 테스트 사용자로 등록한 계정만 로그인할 수 있습니다.
- 승인된 원본: `http://localhost:8000`, `http://127.0.0.1:8000`. 배포하면 Cloud Console의
  `ai-library-web` 클라이언트에 배포 주소(예: `https://<사용자>.github.io`)를 추가해야 합니다.
- 올린 파일을 다음 접속 때도 목록에 보이려면 `sync_drive.py`를 실행합니다.
