export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="vi">
  <head>
    <meta charset="utf-8" />
    <title>Không thể tải trang — Mê Truyện Các</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      body { font: 15px/1.6 system-ui, -apple-system, sans-serif; background: #151821; color: #f3efe6; display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 1.5rem; }
      .card { max-width: 28rem; width: 100%; text-align: center; padding: 2rem; border: 1px solid #2b3142; border-radius: 1rem; background: #1c202c; }
      h1 { font-size: 1.25rem; margin: 0 0 0.5rem; }
      p { color: #9ca3af; margin: 0 0 1.5rem; }
      .actions { display: flex; gap: 0.5rem; justify-content: center; flex-wrap: wrap; }
      a, button { padding: 0.55rem 1.1rem; border-radius: 999px; font: inherit; font-weight: 600; cursor: pointer; text-decoration: none; border: 1px solid transparent; }
      .primary { background: #e5a93c; color: #16181f; }
      .secondary { background: transparent; color: #f3efe6; border-color: #374151; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>Trang tạm thời gián đoạn</h1>
      <p>Đã có sự cố nhỏ khi tải nội dung. Bạn hãy thử tải lại hoặc quay về trang chủ nhé.</p>
      <div class="actions">
        <button class="primary" onclick="location.reload()">Tải lại trang</button>
        <a class="secondary" href="/">Về Trang Chủ</a>
      </div>
    </div>
  </body>
</html>`;
}
