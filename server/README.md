# 資料登録API

> このAPIはv3用です。v4は依頼に基づく静的な確認用デモで、APIを呼び出さず、完了画面・メールのプレビュー・公開PDFへの導線を表示します。v4の確認用PDFは例外として `lp/v4/pdfs/` で直接公開しています。

LPの商品紹介・料金は静的に表示し、資料PDFはこのAPIから登録後に配信します。
PDFと登録情報は `lp/` の外へ置き、GitHub Pagesには含めません。

## ローカル確認

1. 修正済みPDFを `output/pdf/company-promotion.pdf` と `output/pdf/company-checkup.pdf` に配置します。
2. リポジトリ直下で `python server/materials_server.py --port 8766` を実行します。
3. `http://localhost:8766/` を開きます。

登録情報は `.local/materials/registrations.sqlite3` に保存します。
会社名・氏名・メールアドレス・資料種別・同意バージョン・登録時刻を記録し、15分有効の資料リンクを発行します。
個人情報と配布用トークンはアクセスログへ出力しません。
確認に使ったダミー登録は検証後に削除します。

## 公開用の接続

GitHub Pages単体ではAPIを実行できません。公開用サーバーでこのAPIを起動し、HTTPSのリバースプロキシを通して `/api/` を公開してください。
Pythonの組み込みHTTPサーバー自体をインターネットに直接公開しないでください。

- `ADVIOLA_MATERIALS_DIR`: PDFの保管先（公開ディレクトリ外）
- `ADVIOLA_DATA_DIR`: SQLiteの保存先（バックアップと保管期間を運用側で設定）
- `ADVIOLA_ALLOWED_ORIGINS`: 許可するOriginのカンマ区切りリスト。公開LPは `https://yomogit-kamase.github.io`
- LPの `<meta name="materials-api" content="">` に、公開APIのHTTPS URL（例 `https://登録サーバー/api`）を設定

API未設定の公開LPは登録成功と表示せず、受付準備中の案内を表示します。入力情報を外部へ送信しません。
ローカルでは同一Originの `/api` を自動使用します。

## エンドポイント

- `GET /api/health`: PDF配置の確認
- `POST /api/material-registrations`: JSONで `company`, `name`, `email`, `material` (`video` / `management`), `consent: true` を送信
- `GET /api/downloads/{token}`: 有効な登録トークンでPDFを取得

PDFの公開リポジトリへの再配置は避けてください。以前公開済みの旧PDFはGit履歴や外部キャッシュに残る可能性があります。
価格画像化は単純なHTML抽出を抑える対策であり、画像OCRによる取得は防ぎません。

## 未接続

公開用APIのサーバー・URLは未指定です。既存の問い合わせフォームの送信処理も従来どおり未接続です。
資料の登録・保存・期限付き配布は、ローカルプレビューで実装・動作確認できます。
