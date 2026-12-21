# Amazing Interest

経営・ブランディング・ITの専門家が、提案から実行まで支援するチームのランディングページです。

デザイン改訂では、[GMOマーケティングコネクト](https://www.gmo-c.jp/lp/marketing-connect/)の成果を先に示すファーストビュー、課題から解決へ進む構成、図解、反復CTA、ターコイズを基調としたトーンを参考にしています。コード・画像・文章・商標・実績値は転用していません。

公開URL: https://yomogit-kamase.github.io/Amazing-interest/

## v4 確認用デモ

- LP: https://yomogit-kamase.github.io/Amazing-interest/v4/
- 画面・PDFの確認用一覧: https://yomogit-kamase.github.io/Amazing-interest/v4/test-pages.html
- 総合案内PDF v1（共通デザイン・LPで使用）: https://yomogit-kamase.github.io/Amazing-interest/v4/pdfs/adviola-services-v1.pdf
- 総合案内PDF v2（相良さん・小澤さんの元資料ページを反映した別案）: https://yomogit-kamase.github.io/Amazing-interest/v4/pdfs/adviola-services-v2.pdf
- 総合案内PDF v3（v2をベースに文字のフォントをNoto Sans JPにそろえた別案）: https://yomogit-kamase.github.io/Amazing-interest/v4/pdfs/adviola-services-v3.pdf

`lp/v4/` は静的な確認用サイトです。問い合わせ／資料請求の入力から完了画面、HTMLメールのプレビュー、PDF閲覧まで確認できます。実際の問い合わせ受付・メール送信・API呼び出しは行いません。入力値は同じタブの `sessionStorage` に保持し、画面遷移のURLには個人情報を含めません。1時間経過した値は画面で利用せず、タブを閉じるとブラウザにより破棄されます。直接URLを開くと架空のサンプル情報を表示します。

紹介資料は総合案内1ファイル（`lp/v4/pdfs/adviola-services-v1.pdf`）を全商品で共通に使い、登録不要の直接URLでも公開しています。商品ごとの個別PDFは公開しません（v3の登録APIによる配布とは別のデモです）。PDFにはお問い合わせ窓口・URL・QRコードを載せていません（資料請求後に届く資料のため）。`noindex` はアクセス制限ではありません。

ローカル確認: `python -m http.server 8767 --directory lp` を起動し、`http://localhost:8767/v4/` を開きます。

## 構成

- `lp/index.html`: ページの内容
- `lp/styles.css`: レイアウトとスマートフォン対応
- `lp/script.js`: メニュー、フォーム入力確認
- `lp/assets/`: オリジナルのイラスト画像（人物は架空）
- `.github/workflows/pages.yml`: GitHub Pagesへの自動デプロイ

ビルドや外部ライブラリは不要です。`lp/index.html`をブラウザで開くか、`lp`を静的サーバーで配信してください。

## 更新・公開

`main`へプッシュするとGitHub Actionsが`lp`のみをGitHub Pagesへ公開します。Actionsから手動実行も可能です。
CSS・JavaScriptを変更した場合は、`index.html`にある各ファイルURLの`?v=`を更新してください。

## フォームの状態

フォームは入力確認用で、申し込みを送信しません。入力内容の送信・保存処理はありません。
現在は検索エンジンのインデックス対象外（`noindex`）ですが、ページとリポジトリは誰でも閲覧できます。
実際の受付開始には、運営情報・個人情報の取り扱いの掲載、受信処理とスパム対策の実装・検証が必要です。

営業リスト・調査資料・ローカル作業ファイルは、このリポジトリの公開対象に含めません。
