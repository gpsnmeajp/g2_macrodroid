# G2 MacroDroid HTTP Poller

> [English README is here](README.md)

Even Realities G2スマートグラス向けのEven Hubアプリのデモです。  
MacroDroidのHTTPサーバーに定期的にアクセスし、JSONレスポンスをパースしてG2のディスプレイに表示します。  
タップなどの操作をMacroDroidのHTTPサーバーへのアクセスに変換し、G2アプリからのAndroid端末の操作を実現します。

理論上は、even hubアプリストアに登録しても動作します。プライベートテスト状態では動作することを確認しています。

![alt text](image.png)

## なぜこれが必要なのか？

even hubアプリは、外部通信が厳密に制限されているため、ドメイン完全一致で定義されたHTTPSサーバーを用意するか、localhostの通信でコンパニオンアプリを作成する必要があるが、かなり手間である。  
また、even hub SDKからはスマートフォン内の情報の取得にも制限があり、GPSなどが正常に取れない、通知が取れない、その他いろいろあります。

でも、Androidの定番カスタマイズアプリであるMacroDroidは、Androidスマートフォン上のほぼ全てと言っていい情報が、プログラミング無しで取得・制御できます。
しかもMacroDroidにはHTTPサーバー機能があり、スマートフォン内からlocalhostでアクセスできるのです。

つまり、組み合わせればeven hubアプリからAndroidの取得・制御ができてしまうことになります。夢が広がりますね。

iOSでは、MacroDroidの代わりに、Pythonista + iOSショートカットである程度似たようなことができるかもしれませんが、未検証です。


## MacroDroidのセットアップ

事前に、MacrodDroidのセットアップが必要でず。

### データ応答

MacroDroid側で、HTTP Server Request Triggerを使ってg2に応答する例は以下のようになります。
HTTP Server Responseでは、`Access-Control-Allow-Origin` ヘッダを定義し、`*`を返す必要があります。 

![alt text](image-1.png)

![alt text](image-2.png)

![alt text](image-3.png)

![alt text](image-4.png)

![alt text](image-5.png)

### 操作トリガ動作

g2側の操作(タップやスワイプ)を、MacroDroid側でHTTP Server Request Triggerで受け取り、音楽操作に変換する例は以下のようになります。
HTTP Server Request Triggerでは、`Access-Control-Allow-Origin` ヘッダを定義し、`*`を返す必要があります。 

![alt text](image-6.png)

![alt text](image-7.png)

![alt text](image-8.png)

![alt text](image-9.png)

## 概要

- Even Hub アプリ内の Flutter WebView でホストされる Vite + TypeScript アプリ
- EvenAppBridge SDK 経由でG2グラスと通信
- ポーリング設定（ポート・パス・インターバル）はSDK ストレージに永続化
- ポーリング先: `http://127.0.0.1:{port}/{path}`（Even Hubアプリのローカルホスト）

## 機能

- 設定したURLへ定期ポーリング（デフォルト: 毎秒）
- JSONレスポンスをパースし、文字列ならそのまま・オブジェクトなら `JSON.stringify` してグラスに表示
- ポート・パス・インターバルをWebUI（Even Hubアプリの設定画面）から変更可能
- 設定はSDKの `setLocalStorage` / `getLocalStorage` で永続化（アプリ再起動後も復元）
- コンソールログをWebUI上に表示（デバッグ用）

## デフォルト設定

| 設定項目 | デフォルト値 |
|---|---|
| ポート | `8080` |
| パス | `g2/` |
| インターバル | `1000` ms |

## セットアップ

### 前提条件

- Node.js 18以上
- Even Hub アプリ（開発者アカウント登録済み）
- MacroDroid の HTTPサーバーマクロ（Android側で設定済み）

### インストール

```bash
npm install
```

### 開発サーバー起動

```bash
npm run dev
```

ブラウザで `http://localhost:5173` を開き、設定UIを確認できます（グラスへの送信はEven Hub上でのみ動作します）。

## ビルド & デプロイ

### 1. ビルド

```bash
npm run build
```

`dist/` ディレクトリに成果物が生成されます。

### 2. パッケージング

```bash
evenhub pack app.json .\dist\
```

`out.ehpk` ファイルが生成されます。

### 3. Even Hub へアップロード

[Even Hub 開発者ポータル](https://hub.evenrealities.com) にログインし、`out.ehpk` をアップロードして登録してください。

登録後、Even Hubアプリの **My Plugins** からインストールできます。

## MacroDroid 側の設定例

MacroDroid で「HTTP Server」アクションを使い、以下のようなJSONを返すマクロを作成します。

```
GET http://127.0.0.1:8080/g2/
```

レスポンス例:

```json
{"text": "現在の気温: 25°C"}
```

または単純な文字列:

```json
"Hello from MacroDroid!"
```

## プロジェクト構成

```
├── src/
│   └── main.ts          # G2グラスへの表示ロジック（HTTPポーリング）
├── index.html           # WebUI（設定画面 + コンソール）
├── app.json             # Even Hub アプリマニフェスト
├── package.json
└── tsconfig.json
```

## 依存パッケージ

| パッケージ | 用途 |
|---|---|
| `@evenrealities/even_hub_sdk` | G2グラスとの通信（EvenAppBridge） |
| `@evenrealities/evenhub-cli` | `.ehpk` パッケージング（`evenhub pack`） |
| `@evenrealities/evenhub-simulator` | 開発時のシミュレーター |
| `vite` | ビルドツール |
| `typescript` | 型チェック |
