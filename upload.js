"use strict";

// "파일 넣기": 브라우저에서 Google 로그인 후 Drive ai 폴더에 직접 올린다.
// drive.file 권한만 요청하므로 이 프로젝트의 앱이 만든 파일만 다룰 수 있다.
(() => {
  const SCOPE = "https://www.googleapis.com/auth/drive.file";
  const API = "https://www.googleapis.com";
  const FIELDS = "id,name,mimeType,modifiedTime,webViewLink,permissions(type)";
  const PPT = /\.pptx?$/i;

  let tokenClient;
  let token = "";
  let expiresAt = 0;
  let pending = [];

  const status = (message, isError = false) => {
    $("status").textContent = message;
    $("status").classList.toggle("error", isError);
  };

  async function request(url, options = {}) {
    const response = await fetch(url, {
      ...options,
      headers: { Authorization: `Bearer ${token}`, ...options.headers },
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      throw new Error(body.error?.message || `HTTP ${response.status}`);
    }
    return response;
  }

  const toEntry = (f) => ({
    id: f.id,
    name: f.name,
    mimeType: f.mimeType,
    modifiedTime: f.modifiedTime,
    webViewLink: (f.webViewLink || "").split("?")[0],
    public: (f.permissions || []).some((p) => p.type === "anyone"),
  });

  async function refresh() {
    const query = new URLSearchParams({
      q: `'${data.folderId}' in parents and trashed=false`,
      fields: `files(${FIELDS})`,
      pageSize: "200",
    });
    const { files } = await (await request(`${API}/drive/v3/files?${query}`)).json();
    const merged = new Map(data.files.map((f) => [f.id, f]));
    for (const f of files) merged.set(f.id, toEntry(f));
    data.files = [...merged.values()].sort(
      (a, b) => b.modifiedTime.localeCompare(a.modifiedTime));
    renderAll();
  }

  async function uploadOne(file) {
    const metadata = { name: file.name, parents: [data.folderId] };
    if (PPT.test(file.name) && $("convert").checked) {
      metadata.name = file.name.replace(PPT, "");
      metadata.mimeType = SLIDES;
    }
    const type = file.type || "application/octet-stream";
    const start = await request(
      `${API}/upload/drive/v3/files?uploadType=resumable&fields=id`, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Type": type },
        body: JSON.stringify(metadata),
      });
    await request(start.headers.get("Location"), {
      method: "PUT",
      headers: { "Content-Type": type },
      body: file,
    });
  }

  async function uploadAll() {
    const files = pending;
    pending = [];
    $("addButton").disabled = true;
    let done = 0;
    try {
      for (const file of files) {
        status(`올리는 중 (${done + 1}/${files.length}): ${file.name}`);
        await uploadOne(file);
        done += 1;
      }
      await refresh();
      status(`${done}개 파일을 Drive ai 폴더에 넣었습니다.`);
    } catch (error) {
      status(`실패 (${done}/${files.length} 완료): ${error.message}`, true);
    } finally {
      $("addButton").disabled = false;
    }
  }

  function signInAndUpload() {
    if (token && Date.now() < expiresAt) return uploadAll();
    if (!window.google?.accounts?.oauth2) {
      return status("Google 로그인 모듈을 불러오지 못했습니다. 새로고침해 주세요.", true);
    }
    tokenClient ||= google.accounts.oauth2.initTokenClient({
      client_id: window.APP_CONFIG.clientId,
      scope: SCOPE,
      callback: (response) => {
        if (response.error) return status(`로그인 실패: ${response.error}`, true);
        token = response.access_token;
        expiresAt = Date.now() + (Number(response.expires_in) - 60) * 1000;
        uploadAll();
      },
      error_callback: () => status("로그인 창이 닫혔거나 차단됐습니다. 다시 눌러 주세요.", true),
    });
    tokenClient.requestAccessToken();
    return undefined;
  }

  $("addButton").addEventListener("click", () => $("fileInput").click());
  $("fileInput").addEventListener("change", () => {
    pending = [...$("fileInput").files];
    $("fileInput").value = "";
    if (!pending.length) return;
    // 파일 선택 직후의 팝업은 브라우저가 막을 수 있어, 로그인 전에는 버튼을 한 번 더 누르게 한다
    if (token && Date.now() < expiresAt) {
      uploadAll();
    } else {
      $("startButton").hidden = false;
      status(`${pending.length}개 파일 선택됨. "로그인하고 올리기"를 눌러 주세요.`);
    }
  });
  $("startButton").addEventListener("click", () => {
    $("startButton").hidden = true;
    signInAndUpload();
  });
})();
