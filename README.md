# 芝しごと・クレームサバイバル

芝（ピッチ）のコンディションと、選手・上司の機嫌の板挟みになる**芝管理ミニゲーム**です。  
Vite + React（`App.jsx` 中心）のフロントエンドのみで動作します。

## 必要環境

- **Node.js** 18 以上（20 推奨）
- **npm**（同梱の `package-lock.json` でバージョンを揃えられます）

## ローカルで動かす

```bash
npm install
npm run dev
```

ブラウザで表示された URL（通常 `http://localhost:5173`）を開きます。

## 本番ビルド

```bash
npm run build
```

成果物は **`dist/`** に出力されます。  
ローカルで本番相当の表示を確認する場合:

```bash
npm run preview
```

---

## Render.com にデプロイする

このリポジトリは **静的サイト** として公開する想定です。

### 手動で設定（ダッシュボード）

1. [Render](https://dashboard.render.com/) にログインし、**New → Static Site** を選択する  
2. Git リポジトリを接続する  
3. 次のように設定する  

| 項目 | 値 |
|------|-----|
| **Build Command** | `npm install && npm run build` |
| **Publish directory** | `dist` |

4. **Create Static Site** でデプロイする  

ビルドが成功すると、割り当てられた `*.onrender.com` の URL でアクセスできます。

### Blueprint（`render.yaml`）を使う場合

リポジトリ直下の `render.yaml` をコミットしておくと、同じ設定を再利用しやすくなります。  
ダッシュボードから **Blueprint** としてインポートするか、既存サービスに合わせて調整してください。

---

## プロジェクト構成（抜粋）

```
claim_suvival/
├── index.html
├── package.json
├── vite.config.js
├── src/
│   ├── main.jsx
│   └── App.jsx      # メインのゲームロジック・UI
├── dist/            # npm run build の出力（git 管理外推奨）
└── README.md
```

## ライセンス

リポジトリの方針に従ってください（未設定の場合はリポジトリ所有者に確認してください）。
